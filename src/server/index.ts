import { createApp } from "./app.ts";
const port = Number(process.env.PORT ?? 3000);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT inválida");
const allowedOrigins = (process.env.ALLOWED_ORIGINS ?? "").split(",").map((s) => s.trim()).filter(Boolean);
createApp({ allowedOrigins }).listen(port, () => console.log(`Mutirão API em http://127.0.0.1:${port}`));
