import { POINTS, type ActionInput } from "../shared/schema.ts";
export interface StoredAction extends ActionInput { id: number; pontos: number; criadoEm: string; }
export const MAX_ACTIONS = 10_000;
export class Store {
  #actions: StoredAction[] = [];
  #next = 1;
  add(input: ActionInput): StoredAction | null {
    if (this.#actions.length >= MAX_ACTIONS) return null; // teto anti-DoS de memória
    const a: StoredAction = { ...input, id: this.#next++, pontos: POINTS[input.kind], criadoEm: new Date().toISOString() };
    this.#actions.push(a);
    return a;
  }
  list(limit = 50): StoredAction[] { return this.#actions.slice(-limit).reverse(); }
  scoreboard(): { bairro: string; pontos: number; acoes: number }[] {
    const m = new Map<string, { bairro: string; pontos: number; acoes: number }>();
    for (const a of this.#actions) {
      const e = m.get(a.bairro) ?? { bairro: a.bairro, pontos: 0, acoes: 0 };
      e.pontos += a.pontos; e.acoes += 1; m.set(a.bairro, e);
    }
    return [...m.values()].sort((x, y) => y.pontos - x.pontos || x.bairro.localeCompare(y.bairro));
  }
}
