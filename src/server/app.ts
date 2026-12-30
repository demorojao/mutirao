import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parseAction } from "../shared/schema.ts";
import { Store, type ActionStore } from "./store.ts";
import { SECURITY_HEADERS, corsOrigin, RateLimiter } from "./security.ts";

const MAX_BODY = 8_192;
const MIME: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
};

function send(res: ServerResponse, status: number, body: unknown, origin: string | null, extra: Record<string, string> = {}) {
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    ...(origin ? { "access-control-allow-origin": origin, "vary": "Origin" } : {}),
    ...extra,
  });
  res.end(JSON.stringify(body));
}
async function readBody(req: IncomingMessage): Promise<string | null> {
  const chunks: Buffer[] = []; let size = 0;
  for await (const c of req) {
    size += (c as Buffer).length;
    if (size > MAX_BODY) return null;
    chunks.push(c as Buffer);
  }
  return Buffer.concat(chunks).toString("utf8");
}

export interface AppOptions {
  allowedOrigins?: string[];
  rateLimit?: number;      // POSTs por minuto por IP
  readRateLimit?: number;  // GETs da API por minuto por IP
  store?: ActionStore;     // memória (padrão), arquivo ou Postgres
  staticDir?: string;      // pasta do front buildado (dist); padrão: ../../dist
}

export function createApp(opts: AppOptions = {}) {
  const store = opts.store ?? new Store();
  const writeLimiter = new RateLimiter(opts.rateLimit ?? 30);
  const readLimiter = new RateLimiter(opts.readRateLimit ?? 300);
  const allowed = opts.allowedOrigins ?? [];
  const staticDir = resolve(opts.staticDir ?? fileURLToPath(new URL("../../dist", import.meta.url)));

  async function serveStatic(pathname: string, req: IncomingMessage, res: ServerResponse): Promise<boolean> {
    // Só GET/HEAD, só arquivos dentro de staticDir: ".." e caminho absoluto nunca escapam.
    let decoded: string;
    try { decoded = decodeURIComponent(pathname); } catch { return false; }
    const rel = decoded === "/" ? "index.html" : normalize(decoded.replace(/^\/+/, ""));
    const file = resolve(join(staticDir, rel));
    if (file !== staticDir && !file.startsWith(staticDir + sep)) return false;
    const type = MIME[extname(file).toLowerCase()];
    if (!type) return false;
    let data: Buffer;
    try { data = await readFile(file); } catch { return false; }
    const hashed = /\/assets\//.test(decoded); // assets do Vite têm hash no nome
    res.writeHead(200, {
      ...SECURITY_HEADERS,
      "content-type": type,
      "cache-control": hashed ? "public, max-age=31536000, immutable" : "no-cache",
    });
    res.end(req.method === "HEAD" ? undefined : data);
    return true;
  }

  const server = createServer(async (req, res) => {
    const origin = corsOrigin(req.headers.origin, allowed);
    const ip = req.socket.remoteAddress ?? "desconhecido";
    // Log sem PII: método, rota e status apenas. Nunca corpo, IP ou cabeçalhos.
    const done = (status: number, body: unknown, extra?: Record<string, string>) => {
      console.log(req.method, req.url?.split("?")[0], status);
      send(res, status, body, origin, extra);
    };
    const tooMany = () => done(429, { error: "muitas requisições, tente em instantes" }, { "retry-after": "60" });
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (req.method === "OPTIONS") {
        if (!origin) return done(403, { error: "origem não permitida" });
        res.writeHead(204, { ...SECURITY_HEADERS, "access-control-allow-origin": origin, "access-control-allow-methods": "GET, POST", "access-control-allow-headers": "content-type", "vary": "Origin" });
        return res.end();
      }
      if (url.pathname.startsWith("/api/")) {
        if (req.method === "GET" && !readLimiter.allow(ip)) return tooMany();
        if (url.pathname === "/api/health" && req.method === "GET") return done(200, { ok: true });
        if (url.pathname === "/api/placar" && req.method === "GET") return done(200, { placar: store.scoreboard() });
        if (url.pathname === "/api/acoes" && req.method === "GET") {
          const limit = Number(url.searchParams.get("limit") ?? 50);
          return done(200, { acoes: store.list(Number.isFinite(limit) ? limit : 50) });
        }
        if (url.pathname === "/api/acoes" && req.method === "POST") {
          if (!(req.headers["content-type"] ?? "").startsWith("application/json"))
            return done(415, { error: "content-type deve ser application/json" });
          if (!writeLimiter.allow(ip)) return tooMany();
          const raw = await readBody(req);
          if (raw === null) return done(413, { error: "corpo grande demais" });
          let parsed: unknown;
          try { parsed = JSON.parse(raw); } catch { return done(400, { error: "JSON inválido" }); }
          const result = parseAction(parsed);
          if (!result.ok) return done(400, { error: result.error });
          const saved = store.add(result.value);
          if (!saved) return done(507, { error: "limite de ações desta instância atingido" });
          return done(201, { acao: saved });
        }
        return done(404, { error: "não encontrado" });
      }
      // Front buildado servido pelo mesmo servidor: um processo só em produção.
      if ((req.method === "GET" || req.method === "HEAD") && await serveStatic(url.pathname, req, res)) {
        console.log(req.method, url.pathname, 200);
        return;
      }
      return done(404, { error: "não encontrado" });
    } catch {
      if (!res.headersSent) return done(500, { error: "erro interno" });
      res.end();
    }
  });
  server.headersTimeout = 10_000; // anti slow-loris
  server.requestTimeout = 30_000;
  return server;
}
