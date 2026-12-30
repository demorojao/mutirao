import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { POINTS, bairroKey, normalizeBairro, parseAction, type ActionInput } from "../shared/schema.ts";

export interface StoredAction extends ActionInput { id: number; pontos: number; criadoEm: string; }
export interface ScoreRow { bairro: string; pontos: number; acoes: number; }
export const MAX_ACTIONS = 10_000;

/**
 * Contrato de persistência. Hoje: memória ou arquivo JSON.
 * Para Postgres, implemente esta interface com as queries de docs/postgres.sql
 * (add = INSERT ... RETURNING, scoreboard = GROUP BY bairro_key) sem mudar rotas nem front.
 */
export interface ActionStore {
  add(input: ActionInput): StoredAction | null;
  list(limit?: number): StoredAction[];
  scoreboard(): ScoreRow[];
}

export class Store implements ActionStore {
  #actions: StoredAction[];
  #next: number;
  #onChange: ((actions: StoredAction[]) => void) | undefined;
  constructor(initial: StoredAction[] = [], onChange?: (actions: StoredAction[]) => void) {
    this.#actions = initial.slice(-MAX_ACTIONS);
    this.#next = this.#actions.reduce((m, a) => Math.max(m, a.id), 0) + 1;
    this.#onChange = onChange;
  }
  add(input: ActionInput): StoredAction | null {
    if (this.#actions.length >= MAX_ACTIONS) return null; // teto anti-DoS
    const a: StoredAction = {
      ...input, bairro: normalizeBairro(input.bairro),
      id: this.#next++, pontos: POINTS[input.kind], criadoEm: new Date().toISOString(),
    };
    this.#actions.push(a);
    this.#onChange?.(this.#actions);
    return a;
  }
  list(limit = 50): StoredAction[] {
    const n = Math.min(Math.max(Math.trunc(limit) || 50, 1), 200);
    return this.#actions.slice(-n).reverse();
  }
  scoreboard(): ScoreRow[] {
    const m = new Map<string, ScoreRow>();
    for (const a of this.#actions) {
      const key = bairroKey(a.bairro);
      const e = m.get(key) ?? { bairro: normalizeBairro(a.bairro), pontos: 0, acoes: 0 };
      e.pontos += a.pontos; e.acoes += 1; m.set(key, e);
    }
    return [...m.values()].sort((x, y) => y.pontos - x.pontos || x.bairro.localeCompare(y.bairro, "pt-BR"));
  }
}

/** Valida um registro lido do disco; registro inválido é descartado, nunca derruba o servidor. */
function revive(raw: unknown): StoredAction | null {
  if (typeof raw !== "object" || raw === null) return null;
  const o = raw as Record<string, unknown>;
  const parsed = parseAction({ kind: o.kind, bairro: o.bairro, titulo: o.titulo });
  if (!parsed.ok) return null;
  if (!Number.isInteger(o.id) || (o.id as number) < 1) return null;
  if (typeof o.criadoEm !== "string" || Number.isNaN(Date.parse(o.criadoEm))) return null;
  // Pontos recalculados da tabela oficial: arquivo adulterado não infla placar.
  return { ...parsed.value, id: o.id as number, pontos: POINTS[parsed.value.kind], criadoEm: o.criadoEm };
}

/**
 * Persistência em arquivo JSON com escrita atômica (tmp + rename):
 * queda no meio da escrita não corrompe o arquivo anterior.
 * Arquivo corrompido é preservado como .corrompido-<timestamp> e o app sobe vazio.
 */
export function createFileStore(path: string): ActionStore {
  let initial: StoredAction[] = [];
  if (existsSync(path)) {
    try {
      const data: unknown = JSON.parse(readFileSync(path, "utf8"));
      if (!Array.isArray(data)) throw new Error("formato inválido");
      initial = data.map(revive).filter((a): a is StoredAction => a !== null);
    } catch {
      try { renameSync(path, `${path}.corrompido-${Date.now()}`); } catch { /* segue vazio */ }
      console.error("Arquivo de dados ilegível; preservado à parte e app iniciado vazio.");
    }
  }
  return new Store(initial, (actions) => {
    mkdirSync(dirname(path), { recursive: true });
    const tmp = `${path}.tmp`;
    writeFileSync(tmp, JSON.stringify(actions));
    renameSync(tmp, path);
  });
}
