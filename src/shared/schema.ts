export type ActionKind = "plantar" | "limpar" | "doar_sementes" | "emprestar" | "mutirao";
export const POINTS: Record<ActionKind, number> = {
  plantar: 50, limpar: 40, doar_sementes: 20, emprestar: 15, mutirao: 100,
};
export interface ActionInput { kind: ActionKind; bairro: string; titulo: string; }
export type Result<T> = { ok: true; value: T } | { ok: false; error: string };

const KINDS = new Set<string>(Object.keys(POINTS));
// Texto livre: sem caracteres de controle, sem marcação HTML, tamanho limitado.
function cleanText(v: unknown, max: number): string | null {
  if (typeof v !== "string") return null;
  const s = v.normalize("NFC").trim();
  if (s.length === 0 || s.length > max) return null;
  if (/[\u0000-\u001f\u007f<>]/.test(s)) return null;
  return s;
}
export function parseAction(input: unknown): Result<ActionInput> {
  if (typeof input !== "object" || input === null || Array.isArray(input))
    return { ok: false, error: "corpo inválido" };
  const o = input as Record<string, unknown>;
  const keys = Object.keys(o);
  if (keys.some((k) => !["kind", "bairro", "titulo"].includes(k)))
    return { ok: false, error: "campo não permitido" };
  if (typeof o.kind !== "string" || !KINDS.has(o.kind))
    return { ok: false, error: "kind inválido" };
  const bairro = cleanText(o.bairro, 60);
  const titulo = cleanText(o.titulo, 120);
  if (!bairro) return { ok: false, error: "bairro inválido" };
  if (!titulo) return { ok: false, error: "titulo inválido" };
  return { ok: true, value: { kind: o.kind as ActionKind, bairro, titulo } };
}

export function normalizeBairro(v: string): string {
  return v.normalize("NFC").trim().replace(/\s+/g, " ");
}

export function bairroKey(v: string): string {
  return normalizeBairro(v).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase("pt-BR");
}
