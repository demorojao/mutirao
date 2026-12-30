import { useCallback, useEffect, useRef, useState } from "react";
import "./styles.css";

type Placar = { bairro: string; pontos: number; acoes: number };
type Msg = { tipo: "ok" | "erro"; texto: string } | null;

const ICONS: Record<string, React.ReactNode> = {
  plantar: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 20A7 7 0 0 1 4 13c0-4 3-8 8-9 2.5-.5 5 0 8 0-.5 5-1 9-4 12a7 7 0 0 1-5 4Z" />
      <path d="M4 21c4-6 8-10 12-13" />
    </svg>
  ),
  limpar: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.2 2.2M16.2 16.2l2.2 2.2M18.4 5.6l-2.2 2.2M7.8 16.2l-2.2 2.2" />
      <circle cx="12" cy="12" r="3.2" />
    </svg>
  ),
  doar_sementes: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 21v-8" />
      <path d="M12 13C12 9 9 6.5 4.5 6.5c0 4.5 2.5 6.5 7.5 6.5Z" />
      <path d="M12 10c0-3.5 2.5-5.5 7-5.5 0 4-2 5.5-7 5.5Z" />
    </svg>
  ),
  emprestar: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14.7 6.3a4.5 4.5 0 0 0-6 6L3 18l3 3 5.7-5.7a4.5 4.5 0 0 0 6-6L14 13l-3-3 3.7-3.7Z" />
    </svg>
  ),
  mutirao: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3.5 20c.6-3.2 2.7-5 5.5-5s4.9 1.8 5.5 5" />
      <circle cx="17.5" cy="9" r="2.6" />
      <path d="M16.5 15.2c2.3.2 3.8 1.8 4.2 4.3" />
    </svg>
  ),
};

const KINDS = [
  { value: "plantar", label: "Plantar", desc: "Árvore ou muda", pontos: 50, exemplo: "Ex.: plantei uma muda de ipê na praça" },
  { value: "limpar", label: "Limpar", desc: "Praça ou praia", pontos: 40, exemplo: "Ex.: recolhi o lixo da praça central" },
  { value: "doar_sementes", label: "Doar sementes", desc: "Para vizinhos plantarem", pontos: 20, exemplo: "Ex.: doei sementes de girassol" },
  { value: "emprestar", label: "Emprestar", desc: "Ferramenta para vizinho", pontos: 15, exemplo: "Ex.: emprestei a furadeira" },
  { value: "mutirao", label: "Mutirão", desc: "Ação coletiva concluída", pontos: 100, exemplo: "Ex.: mutirão de limpeza do córrego" },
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

  const selecionada = KINDS.find((k) => k.value === kind) ?? KINDS[0];
  const totalPontos = placar.reduce((s, p) => s + p.pontos, 0);
  const totalAcoes = placar.reduce((s, p) => s + p.acoes, 0);
  const lider = placar[0]?.pontos ?? 0;

  return (
    <div className="app">
      <header className="hero">
        <div className="hero-inner">
          <div className="brand">
            <span className="brand-mark">{ICONS.plantar}</span>
            <span className="brand-name">Mutirão</span>
          </div>
          <h1>O bairro mais fresco vence.</h1>
          <p className="hero-sub">
            O mundo tá esquentando. Seu bairro pode esfriar: plante, limpe, empreste
            e some pontos numa competição amigável entre bairros.
          </p>
          <dl className="stats" aria-label="Resumo do placar">
            <div><dt>Pontos somados</dt><dd>{carregando ? "—" : totalPontos}</dd></div>
            <div><dt>Ações registradas</dt><dd>{carregando ? "—" : totalAcoes}</dd></div>
            <div><dt>Bairros no jogo</dt><dd>{carregando ? "—" : placar.length}</dd></div>
          </dl>
        </div>
      </header>

      <main className="layout">
        <section className="card placar-card" aria-labelledby="placar-titulo">
          <div className="card-head">
            <h2 id="placar-titulo">Placar dos bairros</h2>
            <span className="live-pill"><span className="live-dot" aria-hidden="true" />Ao vivo</span>
          </div>

          {carregando ? (
            <div className="skeleton" aria-label="Carregando placar">
              <span /><span /><span />
            </div>
          ) : placar.length === 0 ? (
            <div className="empty">
              <span className="empty-icon">{ICONS.doar_sementes}</span>
              <p className="empty-title">Nenhuma ação ainda</p>
              <p>Seja a primeira pessoa a plantar e coloque seu bairro na frente.</p>
              <a className="empty-cta" href="#registrar">Registrar a primeira ação</a>
            </div>
          ) : (
            <ol className="ranking">
              {placar.map((p, i) => (
                <li key={p.bairro} className={i === 0 ? "rank-row is-leader" : "rank-row"}>
                  <span className={`rank-badge rank-${Math.min(i + 1, 4)}`} aria-label={`${i + 1}º lugar`}>{i + 1}</span>
                  <div className="rank-info">
                    <div className="rank-top">
                      <span className="rank-bairro">{p.bairro}</span>
                      {i === 0 && <span className="fresh-seal">Ar mais fresco</span>}
                    </div>
                    <svg className="rank-bar" viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true">
                      <rect className="rank-bar-track" x="0" y="0" width="100" height="8" rx="4" />
                      <rect className="rank-bar-fill" x="0" y="0" width={lider > 0 ? Math.max(4, Math.round((p.pontos / lider) * 100)) : 0} height="8" rx="4" />
                    </svg>
                    <span className="rank-meta">{p.acoes} {p.acoes === 1 ? "ação" : "ações"}</span>
                  </div>
                  <span className="rank-points">{p.pontos}<small>pts</small></span>
                </li>
              ))}
            </ol>
          )}

          <ol className="how" aria-label="Como funciona">
            <li><strong>1.</strong> Faça algo pelo bairro</li>
            <li><strong>2.</strong> Registre aqui</li>
            <li><strong>3.</strong> Seu bairro sobe no placar</li>
          </ol>
        </section>

        <section className="card form-card" id="registrar" aria-labelledby="registrar-titulo">
          <div className="card-head">
            <h2 id="registrar-titulo">Registrar ação</h2>
            <span className="points-pill">Vale {selecionada.pontos} pts</span>
          </div>

          <form onSubmit={submit}>
            <fieldset className="kind-fieldset">
              <legend>O que você fez?</legend>
              <div className="kind-grid">
                {KINDS.map((k) => (
                  <label key={k.value} className={kind === k.value ? "kind-card is-selected" : "kind-card"}>
                    <input
                      type="radio"
                      name="kind"
                      value={k.value}
                      checked={kind === k.value}
                      onChange={() => setKind(k.value)}
                      disabled={enviando}
                    />
                    <span className="kind-icon">{ICONS[k.value]}</span>
                    <span className="kind-label">{k.label}</span>
                    <span className="kind-desc">{k.desc}</span>
                    <span className="kind-points">{k.pontos} pts</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <label className="field">
              <span>Bairro</span>
              <input
                value={bairro}
                onChange={(e) => setBairro(e.target.value)}
                maxLength={60}
                required
                disabled={enviando}
                autoComplete="off"
                placeholder="Ex.: Carianos"
              />
            </label>

            <label className="field">
              <span>O que foi feito</span>
              <input
                value={titulo}
                onChange={(e) => setTitulo(e.target.value)}
                maxLength={120}
                required
                disabled={enviando}
                autoComplete="off"
                placeholder={selecionada.exemplo}
              />
              <small className="field-hint">{titulo.length}/120</small>
            </label>

            <button type="submit" className="submit" disabled={enviando}>
              {enviando ? <span className="spinner" aria-hidden="true" /> : null}
              {enviando ? "Registrando…" : `Registrar e somar ${selecionada.pontos} pts`}
            </button>
          </form>

          {msg && (
            <p role={msg.tipo === "erro" ? "alert" : "status"} className={msg.tipo === "erro" ? "msg msg-erro" : "msg msg-ok"}>
              {msg.texto}
            </p>
          )}
        </section>
      </main>

      <footer className="footer">
        <p>Mutirão é um MVP aberto: ainda sem login e sem foto de prova. Os pontos são simbólicos — o prêmio é o ar mais fresco.</p>
      </footer>
    </div>
  );
}
