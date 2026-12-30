export const SECURITY_HEADERS: Record<string, string> = {
  "content-security-policy": "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "no-referrer",
  "cross-origin-resource-policy": "same-origin",
  "permissions-policy": "camera=(), microphone=(), geolocation=()",
};
// CORS restrito: só origens explicitamente listadas em ALLOWED_ORIGINS.
export function corsOrigin(origin: string | undefined, allowed: string[]): string | null {
  if (!origin) return null;
  return allowed.includes(origin) ? origin : null;
}
export class RateLimiter {
  #hits = new Map<string, number[]>();
  #limit: number; #windowMs: number;
  constructor(limit = 30, windowMs = 60_000) { this.#limit = limit; this.#windowMs = windowMs; }
  allow(key: string, now = Date.now()): boolean {
    const arr = (this.#hits.get(key) ?? []).filter((t) => now - t < this.#windowMs);
    if (arr.length >= this.#limit) { this.#hits.set(key, arr); return false; }
    arr.push(now); this.#hits.set(key, arr);
    // Teto de memória sem resetar todo mundo: descarta as chaves mais antigas.
    while (this.#hits.size > 10_000) {
      const oldest = this.#hits.keys().next().value;
      if (oldest === undefined || oldest === key) break;
      this.#hits.delete(oldest);
    }
    return true;
  }
}
