import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { parseAction } from "../shared/schema.ts";
import { Store } from "./store.ts";
import { SECURITY_HEADERS, corsOrigin, RateLimiter } from "./security.ts";

const MAX_BODY = 8_192;
function send(res: ServerResponse, status: number, body: unknown, origin: string | null) {
  const json = JSON.stringify(body);
  res.writeHead(status, {
    ...SECURITY_HEADERS,
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    ...(origin ? { "access-control-allow-origin": origin, "vary": "Origin" } : {}),
  });
  res.end(json);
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
export function createApp(opts: { allowedOrigins?: string[]; rateLimit?: number } = {}) {
  const store = new Store();
  const limiter = new RateLimiter(opts.rateLimit ?? 30);
  const allowed = opts.allowedOrigins ?? [];
  const server = createServer(async (req, res) => {
    const origin = corsOrigin(req.headers.origin, allowed);
    // Log sem PII: método, rota e status apenas. Nunca corpo, IP ou cabeçalhos.
    const done = (status: number, body: unknown) => { console.log(req.method, req.url?.split("?")[0], status); send(res, status, body, origin); };
    try {
      const url = new URL(req.url ?? "/", "http://localhost");
      if (req.method === "OPTIONS") {
        if (!origin) return done(403, { error: "origem não permitida" });
        res.writeHead(204, { ...SECURITY_HEADERS, "access-control-allow-origin": origin, "access-control-allow-methods": "GET, POST", "access-control-allow-headers": "content-type", "vary": "Origin" });
        return res.end();
      }
      if (url.pathname === "/api/health" && req.method === "GET") return done(200, { ok: true });
      if (url.pathname === "/api/placar" && req.method === "GET") return done(200, { placar: store.scoreboard() });
      if (url.pathname === "/api/acoes" && req.method === "GET") return done(200, { acoes: store.list() });
      if (url.pathname === "/api/acoes" && req.method === "POST") {
        if (!(req.headers["content-type"] ?? "").startsWith("application/json"))
          return done(415, { error: "content-type deve ser application/json" });
        if (!limiter.allow(req.socket.remoteAddress ?? "desconhecido"))
          return done(429, { error: "muitas requisições, tente em instantes" });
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
    } catch {
      return done(500, { error: "erro interno" });
    }
  });
  server.headersTimeout = 10_000; // anti slow-loris
  server.requestTimeout = 30_000;
  return server;
}
