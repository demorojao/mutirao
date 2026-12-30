import type { IncomingMessage, ServerResponse } from "node:http";
import { createApp } from "../src/server/app.ts";

// Adaptador serverless (Vercel): reutiliza o mesmo servidor Node do projeto.
// A instância é reaproveitada entre invocações na mesma instância da função;
// o armazenamento padrão é em memória, como no servidor local.
const server = createApp();

export default function handler(
  req: IncomingMessage,
  res: ServerResponse,
): void {
  server.emit("request", req, res);
}
