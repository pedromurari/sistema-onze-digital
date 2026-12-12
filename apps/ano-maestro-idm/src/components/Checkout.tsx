"use client";

/**
 * Checkout do Mapa 2027 no IDM (refeito em 08/12/2026).
 *
 * Mesmo desenho do checkout de workshop do CRM (src/pages/WorkshopCheckout.tsx
 * do sistema): tela própria, sem o menu e o rodapé do site (a pessoa não tem
 * por onde sair no meio da compra), resumo do pedido ao lado, passos
 * numerados, Pix ou cartão e o order bump "Só nesta página". Estilo em
 * app/checkout/checkout.css, escopado em `.wck`.
 *
 * Toda a regra de dinheiro continua na função mapa2027-checkout: esta tela só
 * mostra o que a função devolve.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, ChevronDown, Copy, CreditCard, Lock, QrCode, ShieldCheck, Zap, Loader2 } from "lucide-react";
import { BUMPS, GUARANTEE_DAYS, itensCheckout, ofertaDe, TIERS, TIERS_ALL, type Tier } from "@/lib/offer";
import { BASE, brl, chamar, mensagemRecusa, useBrick, useConfig, usePolling, type Resp } from "@/lib/pay";
import { trackCheckout, trackPaymentInfo, trackPurchase } from "@/lib/track";
import { rastrear } from "@/lib/rastreio";
import { limparVolta } from "@/lib/volta";
import { guardarEmail, qsDe, salvarAcesso } from "@/lib/acesso";
import "@/app/checkout/checkout.css";

const KEY = "am27br:pedido";
// 10/12/2026: o navegador (principalmente o do Instagram) recarrega a página quando a pessoa vai
// no app do banco e volta. Guardamos o Pix gerado para a tela voltar direto nele, com o mesmo código.
const PIX_KEY = "am27br:pix";
const PIX_VALIDO_MS = 60 * 60 * 1000;
type PixSalvo = { pedido: string; pix: NonNullable<Resp["pix"]>; total: number; plano: Tier; nome: string; email: string; dia: string; mes: string; ano: string; bumps: string[]; ts: number };
const MESES = ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"];

// 10/12/2026: tela do Pix refeita. Antes o código Pix numa linha só empurrava a tela pra fora
// (valor e botão sumiam no celular). Agora: valor, botão grande de copiar, código em caixa
// que quebra linha, 3 passos curtos e o QR só para quem quiser (no celular ninguém lê QR da própria tela).
function BlocoPix({ pix, valor, onNovo }: { pix: NonNullable<Resp["pix"]>; valor: number; onNovo: () => void }) {
  const [copiado, setCopiado] = useState(false);
  const [verQr, setVerQr] = useState(false);
  // 11/12/2026: o codigo vence (PIX_VALIDADE_S na function). Sem isto a tela seguia mostrando um
  // Pix morto e a pessoa levava "QR Code invalido" no banco, sem entender nada.
  const vence = Date.parse(pix.expira_em ?? "");
  const [resta, setResta] = useState(() => (Number.isFinite(vence) ? Math.max(0, Math.round((vence - Date.now()) / 1000)) : -1));
  useEffect(() => {
    if (!Number.isFinite(vence)) return;
    const t = setInterval(() => setResta(Math.max(0, Math.round((vence - Date.now()) / 1000))), 1000);
    return () => clearInterval(t);
  }, [vence]);
  const relogio = `${Math.floor(resta / 60)}:${String(resta % 60).padStart(2, "0")}`;
  const qr = pix.qr_code_base64 ? (pix.qr_code_base64.startsWith("data:") ? pix.qr_code_base64 : `data:image/png;base64,${pix.qr_code_base64}`) : null;
  const copiar = async () => {
    try { await navigator.clipboard.writeText(pix.copia_e_cola); } catch {
      const t = document.createElement("textarea"); t.value = pix.copia_e_cola; document.body.appendChild(t); t.select();
      try { document.execCommand("copy"); } catch {} t.remove();
    }
    setCopiado(true); setTimeout(() => setCopiado(false), 3000);
  };
  if (resta === 0) return (
    <div className="wck-pix">
      <p className="wck-eyebrow">Este código Pix venceu</p>
      <p className="serif wck-pix-valor">{brl(valor)}</p>
      <p className="wck-small" style={{ margin: "10px 0 16px" }}>
        Código Pix tem prazo. Toque abaixo que eu gero um novo agora, com os seus mesmos dados.
      </p>
      <button type="button" className="wck-btn" onClick={onNovo}>Gerar um Pix novo</button>
    </div>
  );

  return (
    <div className="wck-pix">
      <p className="wck-eyebrow">Pix gerado · falta só pagar</p>
      <p className="serif wck-pix-valor">{brl(valor)}</p>
      <button type="button" className={`wck-btn ${copiado ? "ok" : ""}`} onClick={() => void copiar()}>
        {copiado ? <><Check className="h-5 w-5" /> Código copiado! Agora cole no seu banco</> : <><Copy className="h-5 w-5" /> Copiar código Pix</>}
      </button>
      <p className="wck-pix-codigo" onClick={() => void copiar()}>{pix.copia_e_cola}</p>
      <ol className="wck-passos-pix">
        <li><b>1</b>Abra o app do seu banco</li>
        <li><b>2</b>Escolha <b className="txt">Pix copia e cola</b> e cole o código</li>
        <li><b>3</b>Confirme. O acesso libera na hora</li>
      </ol>
      {qr && (
        verQr
          // eslint-disable-next-line @next/next/no-img-element
          ? <div className="wck-qr"><img src={qr} alt="QR Code do Pix" /></div>
          : <button type="button" className="wck-link" onClick={() => setVerQr(true)}><QrCode className="h-4 w-4" /> Pagar pelo QR Code</button>
      )}
      <div><span className="wck-espera"><span className="wck-pulso" /> Aguardando o pagamento. Esta tela atualiza sozinha.</span></div>
      {resta > 0 && <p className="wck-small" style={{ marginTop: 8 }}>Este código vale por mais <b style={{ color: "var(--gold)" }}>{relogio}</b>. Depois disso eu gero outro pra você aqui mesmo.</p>}
      <p className="wck-small" style={{ marginTop: 10 }}>Pagou e fechou a tela? O acesso chega no seu e-mail assim que o Pix cair.</p>
      <button type="button" className="wck-link" style={{ fontSize: 12, color: "var(--ink-3)" }} onClick={onNovo}>Voltar e mudar o pedido</button>
    </div>
  );
}

export default function Checkout() {
  const q = useSearchParams();
  const cfg = useConfig();
  const plano = (["c", "p"].includes(q.get("plano") ?? "") ? q.get("plano") : "p") as Tier; // "e" saiu de venda em 10/12/2026
  const base = TIERS_ALL.find((t) => t.key === plano)!;
  // Nome e itens da oferta que a pessoa viu no vídeo (a dor dela); preço e entrega são os do plano.
  const od = plano === "p" ? ofertaDe(q.get("dor")) : null;
  const tier = od ? { ...base, name: od.nome, items: itensCheckout(q.get("dor")) } : base;
  const [dd, mm] = (q.get("d") ?? "").split("-").map(Number);
  const yq = Number(q.get("y")) || 0;

  const [nome, setNome] = useState((q.get("n") ?? "").slice(0, 60));
  const [email, setEmail] = useState("");
  const [whats, setWhats] = useState("");
  const [dia, setDia] = useState(dd ? String(dd) : "");
  const [mes, setMes] = useState(mm ? String(mm) : "");
  const [ano, setAno] = useState(yq ? String(yq) : "");
  const [bumps, setBumps] = useState<string[]>([]);
  const [metodo, setMetodo] = useState<"pix" | "cartao">("pix");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [pedido, setPedido] = useState<string | null>(null);
  const [pix, setPix] = useState<Resp["pix"]>(null);
  // 11/12/2026 (Pedro, de manha): aberto por padrao no celular, o resumo tomava a tela inteira --
  // capa + 7 itens + total -- e empurrava o campo de e-mail pra baixo da dobra. Deu 10 pessoas no
  // checkout e nenhuma preenchendo. No desktop ele fica na coluna da direita e nao atrapalha nada,
  // entao la continua aberto (a garantia de 7 dias tambem segue visivel ao lado do botao de pagar).
  const [resumoAberto, setResumoAberto] = useState(false);
  useEffect(() => {
    if (window.matchMedia("(min-width: 960px)").matches) setResumoAberto(true);
  }, []);

  // 11/12/2026 (Pedro): quando o Pix aparece, ele tinha que rolar pra achar o botao de copiar --
  // a pessoa estava no fim da pagina quando apertou pagar e a tela nova nasce na mesma altura.
  // Fecha o resumo e sobe pro topo, pro "Copiar codigo Pix" ser a primeira coisa que ela ve.
  useEffect(() => {
    if (!pix) return;
    setResumoAberto(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [pix]);
  const [editaData, setEditaData] = useState(!(dd && mm));
  const [analise, setAnalise] = useState(false);
  const iniciado = useRef(false);

  const bumpsVisiveis = BUMPS.filter((b) => b.hideFor !== plano);
  const precoPlano = cfg?.planos[plano] ?? Math.round(tier.price * 100);
  const precoBump = (k: string) => cfg?.bumps[k] ?? Math.round((BUMPS.find((x) => x.key === k)?.price ?? 0) * 100);
  const total = precoPlano + bumps.reduce((s, b) => s + precoBump(b), 0);

  const utm = useMemo(() => {
    const o: Record<string, string> = { _site: "idm" };
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid"]) {
      const v = q.get(k);
      if (v) o[k] = v;
    }
    return o;
  }, [q]);

  // InitiateCheckout uma vez por abertura da tela, com o valor do plano.
  useEffect(() => {
    if (iniciado.current) return;
    iniciado.current = true;
    trackCheckout(precoPlano / 100);
  }, [precoPlano]);
  const [valorPix, setValorPix] = useState<number | null>(null);

  // 11/12/2026: em que campo a pessoa para. Guarda só o nome do campo e se ficou preenchido, nunca o que ela digitou.
  const campos = useRef({ tocou: new Set<string>(), ultimo: "nada", inicio: 0, saiu: "" });
  const tocou = (c: string) => {
    const k = campos.current;
    k.ultimo = c;
    if (k.tocou.has(c)) return;
    k.tocou.add(c);
    rastrear("form_start", { rotulo: `checkout:${c}`, meta: { segundo: Math.round((Date.now() - k.inicio) / 1000) } });
  };
  const estado = useRef({ nome_ok: false, email_ok: false, data_ok: false, metodo: "pix", pix: false, erro: "" });
  useEffect(() => {
    estado.current = { nome_ok: nome.trim().length > 1, email_ok: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()), data_ok: Number(dia) >= 1 && Number(mes) >= 1, metodo, pix: !!pix, erro };
  });
  useEffect(() => { if (erro) rastrear("form_start", { rotulo: "checkout:erro", meta: { msg: erro.slice(0, 120) } }); }, [erro]);
  useEffect(() => { if (pix) campos.current.ultimo = "pix_gerado"; }, [pix]);
  useEffect(() => {
    const k = campos.current;
    k.inicio = Date.now();
    const sair = () => {
      const rot = `checkout:${k.ultimo}`;
      if (k.saiu === rot) return;
      k.saiu = rot;
      rastrear("vsl_saida", { rotulo: rot, meta: { segundo: Math.round((Date.now() - k.inicio) / 1000), ...estado.current, campos: [...k.tocou] } });
    };
    const oculto = () => { if (document.visibilityState === "hidden") sair(); };
    document.addEventListener("visibilitychange", oculto);
    window.addEventListener("pagehide", sair);
    return () => { sair(); document.removeEventListener("visibilitychange", oculto); window.removeEventListener("pagehide", sair); };
  }, []);
  useEffect(() => {
    try {
      setPedido(localStorage.getItem(KEY));
      const salvo = JSON.parse(localStorage.getItem(PIX_KEY) ?? "null") as PixSalvo | null;
      // 11/12/2026: so restaura se o CODIGO ainda estiver vivo, nao so se foi guardado ha pouco.
      // O ts e a hora em que a tela salvou, e a function devolvia o Pix antigo do pedido pendente:
      // um codigo vencido ganhava carimbo novo e renascia aqui a cada abertura, dando "QR Code
      // invalido" no banco. A validade de verdade e a expira_em que a Efi mandou.
      const venceEm = Date.parse(salvo?.pix?.expira_em ?? "");
      const pixVivo = Number.isFinite(venceEm)
        ? venceEm > Date.now() + 2 * 60 * 1000
        : !!salvo && Date.now() - salvo.ts < PIX_VALIDO_MS;
      if (salvo && salvo.plano === plano && Date.now() - salvo.ts < PIX_VALIDO_MS && pixVivo) {
        setPedido(salvo.pedido); setPix(salvo.pix); setValorPix(salvo.total);
        setNome(salvo.nome); setEmail(salvo.email); setDia(salvo.dia); setMes(salvo.mes); setAno(salvo.ano); setBumps(salvo.bumps);
      } else if (salvo) localStorage.removeItem(PIX_KEY);
    } catch {}
  }, []);
  const novoPedido = () => { try { localStorage.removeItem(PIX_KEY); } catch {} setPix(null); setValorPix(null); };

  const dadosOk = nome.trim().length > 1 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && Number(dia) >= 1 && Number(mes) >= 1;

  const corpo = () => ({
    acao: "pagar", plano, bumps, nome: nome.trim(), email: email.trim(), whatsapp: whats,
    dia: Number(dia), mes: Number(mes), ano: Number(ano) || undefined, utm, pedido_id: pedido ?? undefined,
  });

  const aposPago = (r: Resp) => {
    try { localStorage.removeItem(KEY); localStorage.removeItem(PIX_KEY); } catch {}
    limparVolta();
    const id = r.pedido_id ?? pedido ?? "";
    trackPurchase((r.valor_centavos ?? total) / 100, id, "mapa");
    const p = new URLSearchParams();
    p.set("pedido", id);
    p.set("n", nome.trim().split(/\s+/)[0]);
    p.set("d", `${String(dia).padStart(2, "0")}-${String(mes).padStart(2, "0")}`);
    if (Number(ano)) p.set("y", ano);
    p.set("t", plano);
    if (bumps.length) p.set("x", bumps.join(","));
    // Deixa o painel aberto neste aparelho para depois (acesso sem link, 09/12/2026).
    guardarEmail(email);
    if (id) salvarAcesso({ pedido: id, qs: qsDe(p), nome: p.get("n") ?? undefined, plano });
    window.location.href = `${BASE}/prosperidade/?${p.toString()}`;
  };

  const guardar = (id?: string) => { if (id) { setPedido(id); try { localStorage.setItem(KEY, id); } catch {} } };

  async function pagarPix() {
    if (!dadosOk || enviando) return;
    setErro(""); setEnviando(true);
    try {
      trackPaymentInfo(total / 100, "pix");
      const r = await chamar(corpo());
      if (r.erro && !r.status) throw new Error(r.erro);
      guardar(r.pedido_id);
      if (r.status === "pago") return aposPago(r);
      setPix(r.pix ?? null);
      if (r.pix && r.pedido_id) {
        const salvo: PixSalvo = { pedido: r.pedido_id, pix: r.pix, total, plano, nome, email, dia, mes, ano, bumps, ts: Date.now() };
        try { localStorage.setItem(PIX_KEY, JSON.stringify(salvo)); } catch {}
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (e) { setErro((e as Error).message); } finally { setEnviando(false); }
  }

  useBrick({
    id: "brick-checkout", publicKey: cfg?.mp_public_key, valorCentavos: total, email,
    ativo: metodo === "cartao" && dadosOk && !pix,
    aoEnviar: async (cartao) => {
      setErro("");
      trackPaymentInfo(total / 100, "cartao");
      const r = await chamar({ ...corpo(), metodo: "cartao", cartao });
      guardar(r.pedido_id);
      if (r.status === "recusado") { const m = mensagemRecusa(r.status_detail); setErro(m); throw new Error(m); }
      if (r.erro && !r.status) { setErro(r.erro); throw new Error(r.erro); }
      if (r.status === "pago") aposPago(r);
      else { setAnalise(true); setErro("Pagamento em análise pelo banco. Esta tela segue sozinha assim que aprovar, e o acesso também chega no seu e-mail."); }
    },
  });

  usePolling(pedido, !!pix || analise, aposPago);

  const trocaPlano = (k: Tier) => {
    const p = new URLSearchParams(q.toString());
    p.set("plano", k);
    return `${BASE}/checkout/?${p.toString()}`;
  };

  const resumo = (
    <aside className="wck-resumo">
      <div className="wck-card">
        <button type="button" className="wck-resumo-barra" aria-expanded={resumoAberto} onClick={() => { tocou("resumo"); setResumoAberto((v) => !v); }}>
          <span style={{ minWidth: 0 }}>
            <span className="serif wck-resumo-titulo">{tier.name.startsWith("Mapa") ? tier.name : `Mapa 2027 · ${tier.name}`}</span>
            <span className="wck-small" style={{ display: "block" }}>Acesso imediato no seu e-mail</span>
          </span>
          <span style={{ textAlign: "right", flexShrink: 0 }}>
            <span className="serif" style={{ display: "block", color: "var(--gold)", fontSize: 20 }}>{brl(total)}</span>
            <span className="wck-small" style={{ display: "inline-flex", alignItems: "center", gap: 4, color: "var(--ink-2)" }}>
              {resumoAberto ? "Fechar" : "Ver detalhes"} <ChevronDown className="h-3.5 w-3.5" style={{ transform: resumoAberto ? "rotate(180deg)" : undefined, transition: "transform .15s" }} />
            </span>
          </span>
        </button>
        <div className={`wck-resumo-corpo ${resumoAberto ? "aberto" : ""}`}>
          <div className="wck-capa">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${BASE}/idm/capa-mapa-2027.png`} loading="lazy" alt="Mapa do Ano Pessoal 2027" style={{ objectPosition: "center 40%" }} />
            <div className="wck-capa-txt">
              <span className="wck-pill">Método NPS · Instituto Despertamente</span>
              <p className="serif" style={{ marginTop: 8 }}>{tier.name.startsWith("Mapa") ? tier.name : `Mapa 2027 · ${tier.name}`}</p>
            </div>
          </div>
          <ul className="wck-inclui">
            {tier.items.map((it) => <li key={it}><Check className="h-4 w-4" /> {it}</li>)}
          </ul>
          {TIERS.length > 1 && <div className="wck-plano-troca">
            {TIERS.map((t) => (
              <a key={t.key} href={trocaPlano(t.key)} className={t.key === plano ? "on" : ""}><b>{brl(cfg?.planos[t.key] ?? Math.round(t.price * 100))}</b>{t.name}</a>
            ))}
          </div>}
          <div className="wck-linhas">
            <div className="wck-linha"><span>{tier.name}</span><span>{brl(precoPlano)}</span></div>
            {bumps.map((b) => <div key={b} className="wck-linha"><span>{BUMPS.find((x) => x.key === b)?.name}</span><span>+ {brl(precoBump(b))}</span></div>)}
          </div>
          <div className="wck-total"><span className="wck-muted">Total</span><span className="serif">{brl(total)}</span></div>
          <div className="wck-garantia"><ShieldCheck className="h-4 w-4" /> <span><b style={{ color: "var(--ink)" }}>Garantia incondicional de {GUARANTEE_DAYS} dias.</b> Se o seu Mapa não fizer sentido pra você, devolvemos 100%.</span></div>
        </div>
      </div>
    </aside>
  );

  return (
    <div className="wck">
      <header className="wck-top">
        <div className="wck-top-in">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <span className="wck-brand"><img src={`${BASE}/idm/despertamente-simbolo-branco-120.png`} alt="" /> Instituto Despertamente</span>
          <span className="wck-safe"><Lock className="h-3.5 w-3.5" /> Pagamento seguro</span>
        </div>
      </header>
      {/* 12/12/2026 (Pedro): faixa curta de urgencia real (dias ate 2027, condicao de fim de ano). */}
      <FaixaFimDeAno dor={q.get("dor")} nome={od?.nome} />

      <div className="wck-grid">
        {resumo}

        <main className="wck-card">
          {pix ? (
            <BlocoPix pix={pix} valor={valorPix ?? total} onNovo={novoPedido} />
          ) : (
            <>
              <h1 className="serif wck-h1">Libere o seu 2027 agora</h1>

              <section className="wck-bloco">
                                <div className="wck-campos">
                  <div className="wck-campo">
                    <label htmlFor="wck-nome">Seu nome</label>
                    <input id="wck-nome" type="text" autoComplete="name" placeholder="Como você gosta de ser chamado(a)" value={nome} onFocus={() => tocou("nome")} onChange={(e) => setNome(e.target.value)} />
                  </div>
                  <div className="wck-campo">
                    <label htmlFor="wck-email">Seu melhor e-mail</label>
                    <input id="wck-email" type="email" inputMode="email" autoComplete="email" placeholder="o acesso chega aqui" value={email} onFocus={() => tocou("email")} onChange={(e) => setEmail(e.target.value)} onBlur={() => { if (estado.current.email_ok) tocou("email_ok"); else if (email.trim()) tocou("email_errado"); }} />
                  </div>
                </div>
              </section>

              {editaData ? (
              <section className="wck-bloco">
                <label className="wck-rotulo">Sua data de nascimento</label>
                <div className="wck-campo">
                  <div className="wck-data">
                    <select value={dia} onFocus={() => tocou("data")} onChange={(e) => setDia(e.target.value)} aria-label="Dia">
                      <option value="">Dia</option>
                      {Array.from({ length: 31 }, (_, i) => String(i + 1)).map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                    <select value={mes} onChange={(e) => setMes(e.target.value)} aria-label="Mês">
                      <option value="">Mês</option>
                      {MESES.map((m, i) => <option key={m} value={String(i + 1)}>{m}</option>)}
                    </select>
                    <select value={ano} onChange={(e) => setAno(e.target.value)} aria-label="Ano">
                      <option value="">Ano</option>
                      {Array.from({ length: 90 }, (_, i) => String(new Date().getFullYear() - 14 - i)).map((a) => <option key={a} value={a}>{a}</option>)}
                    </select>
                  </div>
                                  </div>
              </section>
              ) : (
                <p className="wck-data-ok">Data de nascimento: <b>{dia} de {MESES[Number(mes) - 1]}</b> <button type="button" className="wck-link" onClick={() => setEditaData(true)}>alterar</button></p>
              )}

              <section className="wck-bloco">
                <label className="wck-rotulo">Como você quer pagar?</label>

                <div className="wck-metodos">
                  <button type="button" className={`wck-metodo ${metodo === "pix" ? "on" : ""}`} onClick={() => { tocou("pix"); setMetodo("pix"); }}>
                    <QrCode className="h-5 w-5" /><span><b>Pix</b><span>Liberação na hora</span></span>
                  </button>
                  <button type="button" className={`wck-metodo ${metodo === "cartao" ? "on" : ""}`} onClick={() => { tocou("cartao"); setMetodo("cartao"); }}>
                    <CreditCard className="h-5 w-5" /><span><b>Cartão</b><span>Crédito, à vista</span></span>
                  </button>
                </div>

                {bumpsVisiveis.map((b) => {
                  const on = bumps.includes(b.key);
                  return (
                    <label key={b.key} className={`wck-bump ${on ? "on" : ""}`}>
                      <span className="wck-bump-tag">Só nesta página</span>
                      <input type="checkbox" checked={on} onChange={() => setBumps((x) => (on ? x.filter((k) => k !== b.key) : [...x, b.key]))}
                        style={{ position: "absolute", opacity: 0, width: 1, height: 1 }} />
                      <span className="wck-check">{on && <Check className="h-4 w-4" strokeWidth={3} />}</span>
                      <span style={{ flex: 1 }}>
                        <span className="wck-bump-titulo">Sim, quero {b.name} <span className="wck-bump-preco">+ {brl(precoBump(b.key))}</span></span>
                        <span className="wck-bump-txt">{b.pitch}</span>
                        <span className={`wck-bump-cta ${on ? "on" : ""}`}>{on ? "✓ Adicionado ao seu pedido" : "👆 Toque aqui para adicionar à sua compra"}</span>
                      </span>
                    </label>
                  );
                })}

                {erro && <div className="wck-erro">{erro}</div>}

                <div style={{ marginTop: 22 }}>
                  {!dadosOk ? (
                    <>
                      <button type="button" className="wck-btn" disabled>{nome.trim().length > 1 && Number(dia) >= 1 && Number(mes) >= 1 ? "Preencha o seu e-mail" : "Preencha os seus dados acima"}</button>
                    </>
                  ) : metodo === "pix" ? (
                    <button type="button" className="wck-btn" onClick={() => void pagarPix()} disabled={enviando}>
                      {enviando ? <Loader2 className="h-5 w-5 animate-spin" /> : <><QrCode className="h-5 w-5" /> Gerar Pix de {brl(total)}</>}
                    </button>
                  ) : (
                    <>
                      {!cfg?.mp_public_key && <p className="wck-small">Carregando o pagamento...</p>}
                      <div id="brick-checkout" />
                    </>
                  )}
                </div>

                <div className="wck-selos">
                  <span><Lock className="h-3.5 w-3.5" /> Dados protegidos</span>
                  <span><ShieldCheck className="h-3.5 w-3.5" /> Garantia de {GUARANTEE_DAYS} dias</span>
                  <span><Zap className="h-3.5 w-3.5" /> Acesso imediato</span>
                </div>
              </section>
            </>
          )}
        </main>
      </div>

      <footer className="wck-rodape">
        <p>Instituto Despertamente · Grupo Despertamente · Pagamento único, sem assinatura</p>
        <p style={{ marginTop: 6 }}>Pix processado pela Efí · Cartão processado pelo Mercado Pago</p>
        <p style={{ marginTop: 6 }}><a href={`${BASE}/privacidade/`}>Política de Privacidade</a></p>
      </footer>
    </div>
  );
}

/** Faixa do topo do checkout: dias que faltam para 2027 (hora de Brasília) e a condição de fim de ano. */
const FAIXA_DOR: Record<string, string> = {
  dinheiro: "Descubra antes da virada em quais meses o seu dinheiro vai render.",
  amor: "Descubra antes da virada como o seu ano conversa com o de quem você ama.",
  casa: "Descubra antes da virada o que você precisa parar de carregar sozinha.",
  trabalho: "Descubra antes da virada quando o seu talento vai ser reconhecido.",
};
function FaixaFimDeAno({ dor, nome }: { dor: string | null; nome?: string }) {
  const [dias, setDias] = useState<number | null>(null);
  useEffect(() => {
    const calc = () => {
      const agoraBR = Date.now() - 3 * 3600_000; // America/Sao_Paulo (sem horário de verão)
      const virada = Date.UTC(2027, 0, 1);
      setDias(Math.max(0, Math.ceil((virada - agoraBR) / 86_400_000)));
    };
    calc();
    const t = setInterval(calc, 60_000);
    return () => clearInterval(t);
  }, []);
  if (dias === null || dias === 0) return null;
  return (
    <div style={{ background: "linear-gradient(90deg,#2a1d05,#3b2a08,#2a1d05)", borderBottom: "1px solid rgba(212,175,55,.35)", padding: "9px 14px", textAlign: "center", lineHeight: 1.35 }}>
      <p style={{ margin: 0, fontSize: 13, color: "#f5e6b8" }}>
        ⏳ Faltam <b style={{ color: "#ffd56a", fontSize: 15 }}>{dias} {dias === 1 ? "dia" : "dias"}</b> para 2027. {FAIXA_DOR[dor ?? ""] ?? "Descubra o seu ano antes que ele comece."}
      </p>
      <p style={{ margin: "2px 0 0", fontSize: 11.5, color: "rgba(245,230,184,.75)" }}>
        {nome ? `${nome}: condição de fim de ano, ` : "Condição de fim de ano: "}<s>R$ 100</s> por <b style={{ color: "#ffd56a" }}>R$ 44</b> · só até 31/12
      </p>
    </div>
  );
}
