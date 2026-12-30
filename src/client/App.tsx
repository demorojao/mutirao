import { useEffect, useState } from "react";
type Placar = { bairro: string; pontos: number; acoes: number };
const KINDS = [
  ["plantar", "Plantar árvore ou muda (50 pts)"],
  ["limpar", "Limpar praça ou praia (40 pts)"],
  ["doar_sementes", "Doar sementes (20 pts)"],
  ["emprestar", "Emprestar ferramenta (15 pts)"],
  ["mutirao", "Mutirão concluído (100 pts)"],
] as const;
export function App() {
  const [placar, setPlacar] = useState<Placar[]>([]);
  const [kind, setKind] = useState<string>("plantar");
  const [bairro, setBairro] = useState("");
  const [titulo, setTitulo] = useState("");
  const [msg, setMsg] = useState("");
  const load = () => fetch("/api/placar").then((r) => r.json()).then((d) => setPlacar(d.placar ?? [])).catch(() => setMsg("API fora do ar."));
  useEffect(() => { load(); }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const r = await fetch("/api/acoes", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ kind, bairro, titulo }) });
    const d = await r.json().catch(() => ({}));
    setMsg(r.ok ? "Ação registrada. Seu bairro pontuou!" : (d.error ?? "Não foi possível registrar."));
    if (r.ok) { setTitulo(""); load(); }
  }
  return (
    <main style={{ fontFamily: "system-ui", maxWidth: 720, margin: "2rem auto", padding: "0 1rem" }}>
      <h1>Mutirão</h1>
      <p>O mundo tá esquentando. Seu bairro pode esfriar. A recompensa da competição amigável é o ar mais fresco.</p>
      <h2>Placar dos bairros</h2>
      {placar.length === 0 ? <p>Nenhuma ação ainda. Seja a primeira pessoa a plantar.</p> : (
        <ol>{placar.map((p, i) => <li key={p.bairro}>{p.bairro} — {p.pontos} pts ({p.acoes} ações){i === 0 ? " · selo ar mais fresco" : ""}</li>)}</ol>
      )}
      <h2>Registrar ação</h2>
      <form onSubmit={submit}>
        <label>Ação <select value={kind} onChange={(e) => setKind(e.target.value)}>{KINDS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label><br />
        <label>Bairro <input value={bairro} onChange={(e) => setBairro(e.target.value)} maxLength={60} required /></label><br />
        <label>O que foi feito <input value={titulo} onChange={(e) => setTitulo(e.target.value)} maxLength={120} required /></label><br />
        <button type="submit">Registrar</button>
      </form>
      {msg && <p role="status">{msg}</p>}
    </main>
  );
}
