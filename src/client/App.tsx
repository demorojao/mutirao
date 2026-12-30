import { useCallback, useEffect, useRef, useState } from "react";
import "./styles.css";

type Placar = { bairro: string; pontos: number; acoes: number };
type Msg = { tipo: "ok" | "erro"; texto: string } | null;
const KINDS = [
  ["plantar", "Plantar árvore ou muda (50 pts)"],
  ["limpar", "Limpar praça ou praia (40 pts)"],
  ["doar_sementes", "Doar sementes (20 pts)"],
  ["emprestar", "Emprestar ferramenta (15 pts)"],
  ["mutirao", "Mutirão concluído (100 pts)"],
] as const;

export function App() {
  const [placar, setPlacar] = useState<Placar[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [kind, setKind] = useState<string>("plantar");
  const [bairro, setBairro] = useState("");
  const [titulo, setTitulo] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [enviando, setEnviando] = useState(false);
  const enviandoRef = useRef(false); // trava síncrona: clique duplo não registra duas vezes

  const load = useCallback(async () => {
    try {
      const r = await fetch("/api/placar");
      if (!r.ok) throw new Error(String(r.status));
      const d = (await r.json()) as { placar?: Placar[] };
      setPlacar(Array.isArray(d.placar) ? d.placar : []);
    } catch {
      setMsg({ tipo: "erro", texto: "Não consegui carregar o placar. Confira a conexão e recarregue a página." });
    } finally {
      setCarregando(false);
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (enviandoRef.current) return;
    enviandoRef.current = true;
    setEnviando(true);
    setMsg(null);
    try {
      const r = await fetch("/api/acoes", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ kind, bairro: bairro.trim(), titulo: titulo.trim() }),
      });
      const d = (await r.json().catch(() => ({}))) as { error?: string };
      if (!r.ok) {
        setMsg({ tipo: "erro", texto: d.error ?? "Não foi possível registrar. Tente de novo." });
        return;
      }
      setMsg({ tipo: "ok", texto: "Ação registrada. Seu bairro pontuou!" });
      setTitulo("");
      await load();
    } catch {
      // Rede caiu no envio: mantém o texto digitado para a pessoa tentar de novo.
      setMsg({ tipo: "erro", texto: "A conexão caiu no envio e nada foi registrado. Tente de novo." });
    } finally {
      enviandoRef.current = false;
      setEnviando(false);
    }
  }

  return (
    <main>
      <h1>Mutirão</h1>
      <p>O mundo tá esquentando. Seu bairro pode esfriar. A recompensa da competição amigável é o ar mais fresco.</p>
      <h2>Placar dos bairros</h2>
      {carregando ? <p>Carregando placar…</p>
        : placar.length === 0 ? <p>Nenhuma ação ainda. Seja a primeira pessoa a plantar.</p>
        : (
          <ol>
            {placar.map((p, i) => (
              <li key={p.bairro}>{p.bairro} — {p.pontos} pts ({p.acoes} {p.acoes === 1 ? "ação" : "ações"}){i === 0 ? " · selo ar mais fresco" : ""}</li>
            ))}
          </ol>
        )}
      <h2>Registrar ação</h2>
      <form onSubmit={submit}>
        <label>Ação
          <select value={kind} onChange={(e) => setKind(e.target.value)} disabled={enviando}>
            {KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </label>
        <label>Bairro
          <input value={bairro} onChange={(e) => setBairro(e.target.value)} maxLength={60} required disabled={enviando} autoComplete="off" />
        </label>
        <label>O que foi feito
          <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={120} required disabled={enviando} autoComplete="off" />
        </label>
        <button type="submit" disabled={enviando}>{enviando ? "Registrando…" : "Registrar"}</button>
      </form>
      {msg && <p role={msg.tipo === "erro" ? "alert" : "status"} className={msg.tipo === "erro" ? "msg-erro" : "msg-ok"}>{msg.texto}</p>}
    </main>
  );
}
