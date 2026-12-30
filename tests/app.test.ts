import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { createApp } from "../src/server/app.ts";
let base = ""; let server: ReturnType<typeof createApp>;
before(async () => { server = createApp({ allowedOrigins: ["https://exemplo.org"], rateLimit: 20 }); await new Promise<void>((r) => server.listen(0, r)); base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`; });
after(() => server.close());
const post = (body: unknown, ct = "application/json") => fetch(`${base}/api/acoes`, { method: "POST", headers: { "content-type": ct }, body: typeof body === "string" ? body : JSON.stringify(body) });
test("health e placar vazio", async () => {
  assert.equal((await fetch(`${base}/api/health`)).status, 200);
  const d = await (await fetch(`${base}/api/placar`)).json();
  assert.deepEqual(d.placar, []);
});
test("registra ação e pontua", async () => {
  const r = await post({ kind: "plantar", bairro: "Carianos", titulo: "Ipê" });
  assert.equal(r.status, 201);
  const d = await (await fetch(`${base}/api/placar`)).json();
  assert.equal(d.placar[0].pontos, 50);
});
test("recusa payload inválido, JSON quebrado e content-type errado", async () => {
  assert.equal((await post({ kind: "x", bairro: "A", titulo: "B" })).status, 400);
  assert.equal((await post("{quebrado")).status, 400);
  assert.equal((await post("{}", "text/plain")).status, 415);
});
test("headers de segurança e rota desconhecida", async () => {
  const r = await fetch(`${base}/api/nao-existe`);
  assert.equal(r.status, 404);
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  assert.match(r.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
});
test("corpo grande demais é recusado", async () => {
  assert.equal((await post({ kind: "plantar", bairro: "A", titulo: "x".repeat(9000) })).status, 413);
});
test("rate limit retorna 429 após o teto", async () => {
  const srv = createApp({ rateLimit: 2 });
  await new Promise<void>((r) => srv.listen(0, r));
  const b = `http://127.0.0.1:${(srv.address() as AddressInfo).port}`;
  const send = () => fetch(`${b}/api/acoes`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind: "limpar", bairro: "A", titulo: "B" }) });
  assert.equal((await send()).status, 201);
  assert.equal((await send()).status, 201);
  assert.equal((await send()).status, 429);
  srv.close();
});
test("CORS: origem fora da lista não recebe header, OPTIONS é recusado", async () => {
  const r = await fetch(`${base}/api/placar`, { headers: { origin: "https://malicioso.example" } });
  assert.equal(r.headers.get("access-control-allow-origin"), null);
  const pre = await fetch(`${base}/api/acoes`, { method: "OPTIONS", headers: { origin: "https://malicioso.example" } });
  assert.equal(pre.status, 403);
  const ok = await fetch(`${base}/api/placar`, { headers: { origin: "https://exemplo.org" } });
  assert.equal(ok.headers.get("access-control-allow-origin"), "https://exemplo.org");
});
