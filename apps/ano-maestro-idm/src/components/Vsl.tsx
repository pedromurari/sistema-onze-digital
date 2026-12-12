"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MONTHS } from "@/lib/copy";
import { isValidBirth, personalMonths, personalYear, yearCycle, type Cycle } from "@/lib/numerology";
import { OFERTAS, TIERS, type Dor, type Tier } from "@/lib/offer";
import { rastrear } from "@/lib/rastreio";
import { lerVolta } from "@/lib/volta";
import { beatsFor, PERGUNTAS, SCRIPT, type Tema, timeline, VOICE_READY, type SegId, type Timeline } from "@/lib/vsl-script";
import PanelDemo from "@/components/PanelDemo";
import { CenaAnimada, CENAS_GANCHO } from "@/components/VslCenas";
import type { Teaser } from "@/components/Funnel";

/*
 * VSL interativa (estilo "vídeo que conversa com você"): a cena é desenhada na própria página,
 * não é um mp4. Cada trecho do roteiro toca com legenda palavra a palavra (e a voz do Rodrygo
 * quando VOICE_READY), e entre os trechos a pessoa responde nome e data por cima da cena.
 * A conta do Ano Pessoal é feita aqui na hora (regra NPS: dia + mês + ano, reduz a 1-9).
 */

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const M = MONTHS.pt;

type Step = "cover" | "saudacao" | "quiz" | "askName" | "data" | "askDate" | "conta" | "rev" | "interesse" | "q2" | "q3" | "carta" | "ponte" | "historia" | "painel" | "oferta" | "fim";
// 10/12/2026: história (32s) e painel/entrega (35s) saíram do caminho. No dia 09 a oferta só aparecia
// aos 3min30 e 17 de 31 pessoas saíram nesses dois trechos; agora a oferta vem logo depois dos meses.
// 10/12 (noite): versão resposta direta (copy do Pedro, literal): gancho → nome/data → conta → número →
// texto pós-revelação (ponte) → o Rodrygo explica os planos (oferta) → cartões.
const ORDER: Step[] = ["cover", "saudacao", "quiz", "askName", "data", "askDate", "conta", "rev", "interesse", "q2", "q3", "carta", "oferta", "fim"];

export type VslResult = { name: string; day: number; month: number; year?: number };


const digits = (n: number) => String(n).split("").map(Number);
const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);

function track(step: string) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { dataLayer?: unknown[] };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ event: "vsl_step", vsl_step: step });
  // Funil do vídeo no CRM (site_eventos): cada cena alcançada, na ordem do roteiro.
  const ordem = (ORDER as string[]).indexOf(step);
  if (ordem >= 0) rastrear("vsl_cena", { rotulo: step, meta: { ordem } });
}

/** Toca um trecho: devolve a linha de legenda atual e o índice da palavra falada. */
// ?mudo=1: imita a regra do navegador de celular/anônimo (som recusado até o primeiro toque), pra testar.
if (typeof window !== "undefined" && new URLSearchParams(location.search).has("mudo")) {
  const orig = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
    if (!this.muted && !navigator.userActivation?.hasBeenActive) return Promise.reject(new DOMException("bloqueado (simulação)", "NotAllowedError"));
    return orig.call(this);
  };
}

// iPhone no silencioso: o navegador interno do Instagram toca o áudio "mudo" (sessão ambiente) e
// reporta que está tocando. Com a sessão "playback" o som sai mesmo com a chave do silencioso.
function sessaoPlayback() {
  try { const a = (navigator as Navigator & { audioSession?: { type: string } }).audioSession; if (a) a.type = "playback"; } catch { /* navegador sem suporte */ }
}
if (typeof window !== "undefined") sessaoPlayback();

// No iPhone, mexer em currentTime antes do áudio carregar dá erro (InvalidStateError) e
// interrompe o código antes do play(): a voz ficava parada no segundo 0 no navegador do Instagram.
function doComeco(v: HTMLAudioElement) {
  if (v.readyState < 1) return; // ainda não carregou: já começa do 0
  try { v.currentTime = 0; } catch { /* iOS antes do metadata */ }
}
// Diagnóstico: por que a voz não tocou (vai para site_eventos como vsl_som com rotulo erro:...).
function erroAudio(onde: string, v: HTMLAudioElement | null, e?: unknown) {
  const err = e as { name?: string; message?: string } | undefined;
  rastrear("vsl_som", { rotulo: `erro:${onde}`, meta: { como: "erro",
    nome: err?.name, msg: err?.message?.slice(0, 120), media: v?.error?.code, ready: v?.readyState, rede: v?.networkState,
    ua: typeof navigator !== "undefined" ? navigator.userAgent.slice(0, 200) : "",
  } });
}

function useSegment(id: SegId | null, onEnd: () => void, voiceRef: React.RefObject<HTMLAudioElement | null>) {
  const [st, setSt] = useState<{ id: SegId | null; tl: Timeline | null; wi: number }>({ id: null, tl: null, wi: -1 });
  const endRef = useRef(onEnd);
  useEffect(() => { endRef.current = onEnd; }, [onEnd]);

  useEffect(() => {
    if (!id) return;
    const voice = VOICE_READY ? voiceRef.current : null;
    let done = false;
    let last = -1;
    const ouvido = new Set<string>();
    let local = timeline(SCRIPT[id]);
    const t0 = performance.now();
    let vigia: ReturnType<typeof setTimeout> | undefined;
    if (voice) {
      voice.setAttribute("src", `${BASE}/vsl/audio/${id}.mp3`);
      // Tempos reais de cada palavra (medidos no áudio): sem eles, a legenda adiantava nas pausas (Pedro, 10/12/2026).
      let real: number[] | undefined;
      const refaz = () => { local = timeline(SCRIPT[id], voice.duration || undefined, real); last = -1; };
      fetch(`${BASE}/vsl/audio/${id}.json`).then((r) => (r.ok ? r.json() : null)).then((j) => { if (!done && j?.t) { real = j.t; refaz(); } }).catch(() => {});
      voice.addEventListener("loadedmetadata", refaz, { once: true });
      // Navegador barrou o som (ex.: navegador interno do Instagram): segue mudo com legenda
      // e avisa o player para liberar o som no primeiro toque em qualquer lugar da tela.
      const barrado = () => {
        if (done || (!voice.paused && !voice.muted)) return;
        voice.muted = true;
        voice.play().catch(() => {});
        window.dispatchEvent(new Event("vsl-som-barrado"));
      };
      voice.play().catch((e: DOMException) => { if (e?.name === "NotAllowedError") barrado(); else erroAudio(`play:${id}`, voice, e); });
      // Alguns navegadores internos nem recusam nem tocam: confere depois de um tempo.
      vigia = setTimeout(() => { if (voice.paused && voice.currentTime === 0) barrado(); }, 1800);
    }
    const tick = () => {
      const el = voice ? voice.currentTime : (performance.now() - t0) / 1000;
      let i = 0;
      while (i + 1 < local.words.length && local.words[i + 1].t <= el) i++;
      if (i !== last) { last = i; setSt({ id, tl: local, wi: i }); }
      // Quanto de cada fala foi ouvido (e os 3 primeiros segundos do gancho, na saudação).
      if (local.dur > 0) {
        const marcas: [number, string][] = [[0.25, "25"], [0.5, "50"], [0.75, "75"], [0.97, "100"]];
        if (id === "saudacao") marcas.unshift([3 / local.dur, "3s"]);
        for (const [f, nome] of marcas) {
          if (el >= f * local.dur && !ouvido.has(nome)) {
            ouvido.add(nome);
            rastrear("vsl_progresso", { rotulo: `${id}:${nome}`, meta: { trecho: id, marca: nome, mudo: !!voice?.muted } });
          }
        }
      }
      const ended = voice ? voice.ended || el >= local.dur : el >= local.dur;
      if (ended && !done) { done = true; clearInterval(timer); endRef.current(); }
    };
    // Intervalo (e não requestAnimationFrame): a legenda segue o áudio mesmo se a aba perder o foco.
    const timer = setInterval(tick, 60);
    tick();
    return () => { clearInterval(timer); if (vigia) clearTimeout(vigia); voice?.pause(); };
  }, [id, voiceRef]);

  const tl = st.id === id ? st.tl : null;
  const wi = st.id === id ? st.wi : -1;
  const line = useMemo(() => (tl && wi >= 0 ? tl.lines.find((l) => l.includes(wi)) ?? null : null), [tl, wi]);
  return { tl, wi, line };
}

export default function Vsl({ teaser, onResult, onBuy, onSkip, onOferta, onReveal, onFim, onVolta, onAnswers }: {
  teaser: Teaser;
  onResult: (r: VslResult) => void;
  onBuy: (t: Tier, dor?: string) => void;
  onSkip: () => void;
  /** O vídeo chegou na oferta: a página por baixo destrava. */
  onOferta?: (dor: string) => void;
  /** O número foi revelado: a página por baixo começa a abrir (texto pós-revelação + planos). */
  onReveal?: () => void;
  /** 11/12/2026: dispara quando o video acaba, para a pagina abrir embaixo so para quem chegou ate o fim. */
  onFim?: () => void;
  /** 11/12/2026: voltou do checkout; a página recebe de novo nome e data, sem contar outra conta no Meta. */
  onVolta?: (r: VslResult) => void;
  /** Respostas do quiz, para a página guardar quando a pessoa vai pro checkout. */
  onAnswers?: (r: Record<string, string>) => void;
}) {
  const [step, setStep] = useState<Step>("cover");
  const [name, setName] = useState("");
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [resp, setResp] = useState<Record<string, string>>({});
  const dor = resp.dor ?? "dinheiro"; // 1ª pergunta: escolhe a fala da oferta
  const tema = (resp.quer ?? "Recomeco") as Tema;
  const [reacao, setReacao] = useState<string | null>(null);
  const [ultima, setUltima] = useState<string | null>(null);
  const perg = PERGUNTAS.find((p) => !resp[p.k]);
  const [muted, setMuted] = useState(false);
  // Autoplay: navegador só deixa começar sem som. Começa mudo e pede um toque para ligar o som.
  const [needsTap, setNeedsTap] = useState(false);
  const vozBarrada = useRef(false);
  // "Prefiro só a conta": sem fala, só as perguntas, a conta e a revelação com legenda.
  const semFala = useRef(false);
  const naoSei = useRef(false); // tocou "Ainda não sei" na 1ª pergunta depois do número
  const stage = useRef<HTMLDivElement>(null);
  const music = useRef<HTMLAudioElement | null>(null);
  const voice = useRef<HTMLAudioElement | null>(null);

  const firstName = name.trim().split(/\s+/)[0] || "";
  const birth = { day: Number(day), month: Number(month), year: year.length === 4 ? Number(year) : undefined };
  const dateOk = day !== "" && month !== "" && isValidBirth(birth) && (year === "" || year.length === 4);
  // Regra NPS (confirmada pelo Pedro): o ano pessoal de HOJE usa o ano do último aniversário.
  const cycle = dateOk ? yearCycle(birth) : null;
  const py = cycle?.now ?? 0;

  useEffect(() => {
    const m = new Audio(`${BASE}/vsl/trilha.mp3`);
    m.preload = "auto";
    m.loop = true;
    m.volume = VOICE_READY ? 0.18 : 0.32;
    music.current = m;
    if (VOICE_READY) {
      const v = new Audio();
      v.preload = "auto";
      v.setAttribute("playsinline", "");
      v.addEventListener("error", () => erroAudio("media", v));
      voice.current = v;
    }
    return () => { m.pause(); };
  }, []);

  useEffect(() => {
    if (music.current) music.current.muted = muted;
    if (voice.current) voice.current.muted = muted;
  }, [muted]);

  const go = useCallback((s: Step) => { setStep(s); track(s); }, []);

  // 10/12 (noite): o gancho fala primeiro (texto grande na tela, legível sem som) e só no fim pede o nome.
  const askEarly = step === "saudacao" || step === "quiz" || step === "askName";
  const respRef = useRef(resp);
  const onAnswersRef = useRef(onAnswers);
  useEffect(() => { onAnswersRef.current = onAnswers; }, [onAnswers]);
  useEffect(() => { respRef.current = resp; onAnswersRef.current?.(resp); }, [resp]);
  const onOfertaRef = useRef(onOferta);
  useEffect(() => { onOfertaRef.current = onOferta; }, [onOferta]);
  const onRevealRef = useRef(onReveal);
  useEffect(() => { onRevealRef.current = onReveal; }, [onReveal]);
  const onFimRef = useRef(onFim);
  useEffect(() => { onFimRef.current = onFim; }, [onFim]);
  useEffect(() => {
    if (step === "rev") onRevealRef.current?.();
    if (step === "oferta" || step === "fim") onOfertaRef.current?.(respRef.current.dor ?? "dinheiro");
    if (step === "fim") onFimRef.current?.();
    // pulou o vídeo: sem a fala da data (vai direto para a pergunta)
    if (step === "data" && semFala.current) go("askDate");
  }, [step, go]);
  // No navegador do Instagram o vídeo passava ~185px do fim da tela: respostas e botões ficavam cortados e
  // 16 de 50 pessoas saíam na 1ª pergunta (10/12/2026). Enquadra o vídeo nas cenas com botão, só se ele já está à vista.
  useEffect(() => {
    if (!["quiz", "askName", "interesse", "q2", "q3", "ponte", "oferta", "fim"].includes(step)) return;
    const el = stage.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const foco = document.activeElement?.tagName;
    if (foco === "INPUT" || foco === "SELECT") return;
    const visivel = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
    if (visivel > 120 && r.bottom > window.innerHeight + 4) el.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [step]);
  const next = useCallback(() => go(ORDER[ORDER.indexOf(step) + 1] ?? "fim"), [step, go]);

  const segId: SegId | null =
    step === "saudacao" || step === "data" || step === "conta" || step === "historia" || step === "painel" || step === "interesse" || step === "q3" || step === "carta" ? step
      : step === "q2" ? (`q2${dor.charAt(0).toUpperCase()}${dor.slice(1)}` as SegId)
      : step === "oferta" ? (`dor${dor.charAt(0).toUpperCase()}${dor.slice(1)}` as SegId)
      : step === "rev" && py ? (`ano${py}` as SegId)
      : step === "askName" ? "nome"
      : step === "quiz" && perg && !reacao ? (`perg${PERGUNTAS.indexOf(perg) + 1}` as SegId)
      : step === "ponte" && py ? (`ponte${tema}` as SegId) : null;

  // A conta tem animação própria: só avança quando a fala E a animação terminarem.
  const conta = useRef({ calc: false, spoken: false });
  const onSegEnd = useCallback(() => {
    if (step === "quiz" || step === "askName" || step === "interesse" || step === "q2" || step === "q3") return; // espera a resposta dela
    if (step !== "conta") return next();
    conta.current.spoken = true;
    if (conta.current.calc) next();
  }, [step, next]);
  const onCalcDone = useCallback(() => {
    conta.current.calc = true;
    if (conta.current.spoken) next();
  }, [next]);

  const seg = useSegment(segId, onSegEnd, voice);
  // A caixa do nome só aparece quando o Rodrygo pede ("Escreve aqui embaixo o seu nome completo").
  const escreveAt = step === "saudacao" && seg.tl ? seg.tl.words.findIndex((w) => w.w.startsWith("Escreve")) : -1;
  const pedeNome = step === "askName" || (escreveAt >= 0 && seg.wi >= escreveAt);
  // Oferta: enquanto o painel está na tela (antes do "Se não fizer sentido", quando entra o cartão do preço).
  const tudoAt = step === "oferta" && seg.tl ? seg.tl.words.findIndex((w) => w.w.startsWith("fizer")) : -1;
  const emPainel = step === "oferta" && !!seg.tl && (tudoAt < 0 || seg.wi < tudoAt);

  const unlockVoice = () => {
    // Desbloqueia o áudio da voz no mesmo toque (exigência do iOS/Android).
    // Sem pausar depois: a pausa chegava atrasada e travava a fala que já tinha começado.
    const v = voice.current;
    if (v) { v.muted = false; v.src = `${BASE}/vsl/audio/saudacao.mp3`; v.play().catch(() => {}); }
  };
  const start = () => {
    music.current?.play().catch(() => {});
    unlockVoice();
    go("saudacao");
  };
  // Toque em "ativar som": liga o som e recomeça a saudação para a pessoa ouvir desde o "oi".
  const unmute = () => {
    rastrear("vsl_som", { rotulo: step, meta: { como: "toque" } });
    vozBarrada.current = false;
    setNeedsTap(false);
    setMuted(false);
    if (music.current) { music.current.muted = false; music.current.play().catch(() => {}); }
    // Liga o som da fala que já está rodando (no mesmo toque, o que destrava o áudio no celular).
    // Na saudação, volta pro começo pra pessoa ouvir desde o "oi"; nas outras cenas, só tira o mudo.
    const v = voice.current;
    if (step === "cover") { unlockVoice(); go("saudacao"); return; }
    if (v) {
      v.muted = false;
      if (step === "saudacao") doComeco(v);
      if (v.getAttribute("src")) v.play().then(() => { destravado.current = true; }).catch((e) => erroAudio("ativar_som", v, e));
    }
  };

  // Voltou do checkout (11/12/2026): em vez de recomeçar o vídeo, cai no cartão da oferta dela.
  const voltou = useRef(false);
  const onVoltaRef = useRef(onVolta);
  useEffect(() => { onVoltaRef.current = onVolta; }, [onVolta]);
  useEffect(() => {
    const restaurar = () => {
      const v = lerVolta();
      if (!v) return;
      voltou.current = true;
      voice.current?.pause();
      music.current?.pause();
      respRef.current = v.resp; // o efeito da oferta lê daqui
      setResp(v.resp);
      setName(v.name); setDay(v.day); setMonth(v.month); setYear(v.year);
      setNeedsTap(false);
      if (v.day && v.month) onVoltaRef.current?.({ name: v.name, day: Number(v.day), month: Number(v.month), year: v.year ? Number(v.year) : undefined });
      setStep("fim");
      rastrear("vsl_cena", { rotulo: "volta_checkout" });
    };
    restaurar();
    // Alguns navegadores devolvem a página congelada no meio da oferta, com a voz parada.
    const f = (e: PageTransitionEvent) => { if (e.persisted) restaurar(); };
    window.addEventListener("pageshow", f);
    return () => window.removeEventListener("pageshow", f);
  }, []);

  // Começa sozinho, mudo, assim que o vídeo aparece na tela.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let started = false;
    const begin = () => {
      if (started || voltou.current) return;
      started = true;
      io.disconnect();
      const m = music.current;
      // Tenta já com som (o navegador deixa em quem costuma interagir com o site); se bloquear, segue mudo com legenda.
      const mute = () => {
        if (m) { m.muted = true; m.play().catch(() => {}); }
        // a voz pode ter tentado tocar com som e sido barrada: retoma muda, com a legenda correndo
        const v = voice.current;
        if (v) { v.muted = true; if (v.src && v.paused) v.play().catch(() => {}); }
        setMuted(true); setNeedsTap(true);
      };
      // ?mudo=1 simula o navegador bloqueando o som (pra testar o caminho do celular)
      const forcaMudo = new URLSearchParams(location.search).has("mudo");
      if (m && !forcaMudo) { m.muted = false; m.play().then(() => { if (vozBarrada.current) return; setMuted(false); setNeedsTap(false); rastrear("vsl_som", { rotulo: "saudacao", meta: { como: "autoplay" } }); }).catch(mute); } else mute();
      setStep((s) => { if (s === "cover") { track("saudacao"); return "saudacao"; } return s; });
    };
    const io = new IntersectionObserver((entries) => { if (entries[0]?.isIntersecting) begin(); }, { threshold: 0.25 });
    io.observe(el);
    // Já está na tela ao abrir (caso do celular, onde o vídeo é a primeira coisa): começa direto.
    const r = el.getBoundingClientRect();
    const t = setTimeout(() => { if (r.top < window.innerHeight * 0.8) begin(); }, 400);
    return () => { clearTimeout(t); io.disconnect(); };
  }, []);

  useEffect(() => {
    const f = () => { vozBarrada.current = true; setMuted(true); setNeedsTap(true); };
    window.addEventListener("vsl-som-barrado", f);
    return () => window.removeEventListener("vsl-som-barrado", f);
  }, []);

  // Toque em qualquer lugar da página liga o som. O ouvinte fica ativo até o som SAIR de verdade:
  // no Android (navegador do Instagram) rolar a tela também gera "touchend", mas não conta como
  // gesto e o play() é recusado; nesse caso segue escutando o próximo toque (09/12/2026).
  const destravado = useRef(false);
  const stepRef = useRef(step);
  useEffect(() => { stepRef.current = step; }, [step]);
  useEffect(() => {
    const f = () => { destravado.current = false; };
    window.addEventListener("vsl-som-barrado", f);
    return () => window.removeEventListener("vsl-som-barrado", f);
  }, []);
  useEffect(() => {
    // Sem "touchend": no navegador do Instagram (Android) ele nunca vale como gesto e, por chegar
    // primeiro, ocupava a tentativa e o pointerup/click (que valem) eram ignorados. Testado 09/12.
    const evs = ["pointerup", "click", "keydown"] as const;
    const onToque = (e: Event) => {
      if (destravado.current || semFala.current) return;
      if ((e.target as HTMLElement | null)?.closest?.("[data-unmute]")) return; // o botão chama unmute()
      const v = voice.current;
      if (!v) return;
      sessaoPlayback();
      const st = stepRef.current;
      const doInicio = st === "cover" || st === "saudacao";
      if (doInicio && !v.getAttribute("src")?.includes("saudacao")) v.src = `${BASE}/vsl/audio/saudacao.mp3`;
      // No quiz a pergunta já acabou quando ela toca: o toque também vale para ligar o som da próxima fala.
      const noQuiz = st === "quiz" && v.ended;
      if (!doInicio && (!v.getAttribute("src") || (v.ended && !noQuiz))) return;
      v.muted = false;
      v.play().then(() => {
        destravado.current = true;
        if (noQuiz) v.pause(); // só destravou; a próxima fala entra sozinha
        if (doInicio) doComeco(v); // som liberado: a fala recomeça do início
        vozBarrada.current = false;
        setMuted(false); setNeedsTap(false);
        const m = music.current;
        if (m) { m.muted = false; m.play().catch(() => {}); }
        if (st === "cover") go("saudacao");
        rastrear("vsl_som", { rotulo: st, meta: { como: "toque_ok", evento: e.type } });
      }).catch((err) => {
        erroAudio(`toque:${e.type}`, v, err);
        // não valeu como gesto: volta a tocar mudo com legenda e espera o próximo toque
        v.muted = true;
        v.play().catch(() => {});
      });
    };
    evs.forEach((n) => document.addEventListener(n, onToque, { capture: true }));
    return () => evs.forEach((n) => document.removeEventListener(n, onToque, { capture: true }));
  }, [go]);

  const submitName = () => {
    if (!firstName) return;
    // Nome guardado no CRM (site_eventos.meta.nome) e, com hash, no Meta (melhora o casamento do público).
    rastrear("vsl_nome", { pessoa: { nome: name.trim() }, meta: { nome: name.trim() }, metaEvento: "VslNome" });
    try { localStorage.setItem("mapa2027_nome", name.trim()); } catch { /* modo privado */ }
    go("data");
  };

  // Pré-carrega as falas seguintes: a voz entra no toque, sem esperar baixar.
  useEffect(() => {
    if (step !== "saudacao" && step !== "quiz") return;
    const t = setTimeout(() => {
      for (const f of ["perg1", "perg2", "perg3", "perg4", "nome", "data", "conta"]) fetch(`${BASE}/vsl/audio/${f}.mp3`).catch(() => {});
    }, 1500);
    return () => clearTimeout(t);
  }, [step]);

  const responder = (k: string, v: string) => {
    if (resp[k] || reacao) return;
    const r = { ...resp, [k]: v };
    rastrear("vsl_progresso", { rotulo: `quiz:${k}:${v}`, meta: { trecho: "quiz", pergunta: k, resposta: v, n: Object.keys(r).length } });
    setReacao(v);
    setUltima(PERGUNTAS.find((p) => p.k === k)?.ops.find((o) => o.k === v)?.r ?? null);
    setTimeout(() => {
      setReacao(null);
      setResp(r);
      if (PERGUNTAS.every((p) => r[p.k])) go("askName");
    }, 450); // cartão acende e já vem a próxima (2,6s cansava, Pedro 10/12); a frase da resposta fica na tela seguinte
  };

  // Saída: em que cena (e em que segundo da fala) a pessoa fechou ou trocou de aba.
  const onde = useRef({ step, t: 0 });
  useEffect(() => { onde.current.step = step; }, [step]);
  useEffect(() => {
    let ultima = "";
    const sair = () => {
      const { step: st } = onde.current;
      if (st === "cover" || st === ultima) return;
      ultima = st;
      rastrear("vsl_saida", { rotulo: st, meta: { segundo: Math.round(voice.current?.currentTime ?? 0), mudo: !!voice.current?.muted } });
    };
    const oculto = () => { if (document.visibilityState === "hidden") sair(); };
    document.addEventListener("visibilitychange", oculto);
    window.addEventListener("pagehide", sair);
    return () => { document.removeEventListener("visibilitychange", oculto); window.removeEventListener("pagehide", sair); };
  }, []);
  const submitDate = () => {
    if (!dateOk) return;
    onResult({ name: name.trim(), day: birth.day, month: birth.month, year: birth.year });
    conta.current = { calc: false, spoken: semFala.current };
    go("conta");
  };

  const pular = () => {
    rastrear("vsl_pulou", { rotulo: step });
    semFala.current = true;
    setMuted(true);
    onSkip();
    go("askName");
  };

  const progress = Math.max(0, ORDER.indexOf(step)) / (ORDER.length - 1);
  const yearInfo = py ? teaser.years[String(py)] : null;

  return (
    <div ref={stage} className="vsl-stage relative mx-auto aspect-[9/16] w-full max-w-[420px] overflow-hidden [overflow:clip] rounded-2xl border border-gold/40 bg-[#05070f] shadow-[0_30px_80px_-30px_rgba(255,184,0,.45)] md:max-h-[78vh]">
      <StageBackdrop step={step} py={py} />

      {/* topo: marca + nome da pessoa */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between p-4">
        <span className="whitespace-nowrap text-[0.6rem] uppercase tracking-[0.16em] text-gold/80">Seu Ano Pessoal 2027</span>
        {step !== "cover" && (
          step === "fim" ? (
            <button type="button" onClick={() => { setResp({}); setUltima(null); go("saudacao"); }} className="whitespace-nowrap rounded-full border border-white/15 bg-black/40 px-3 py-1 text-xs text-white/80">↺ Rever</button>
          ) : needsTap ? (
            <button type="button" data-unmute onClick={unmute} className="vsl-play shrink-0 whitespace-nowrap rounded-full bg-gold px-3 py-1 text-xs font-bold text-night">🔊 Ativar som</button>
          ) : (
            <button type="button" onClick={() => setMuted((m) => !m)} className="rounded-full border border-white/15 bg-black/40 px-2.5 py-1 text-xs text-white/80" aria-label={muted ? "Ativar som" : "Tirar o som"}>
              {muted ? "🔇" : "🔊"}
            </button>
          )
        )}
      </div>

      {needsTap && step === "saudacao" && (
        <button type="button" data-unmute onClick={unmute} aria-label="Assistir com som" className="absolute inset-0 z-30 grid place-items-center bg-black/35">
          <span className="vsl-play grid size-24 place-items-center rounded-full bg-gold text-night shadow-2xl">
            <svg viewBox="0 0 24 24" className="ml-1 size-10" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
          </span>
        </button>
      )}
      {needsTap && step === "saudacao" && (
        <button type="button" data-unmute onClick={unmute} className="vsl-play absolute bottom-14 left-1/2 z-40 flex whitespace-nowrap -translate-x-1/2 items-center gap-2 rounded-full bg-gold px-5 py-3 text-sm font-bold text-night shadow-2xl">
          <span className="text-lg">🔊</span> Toque para ouvir o Rodrygo
        </button>
      )}

      {/* barrinhas de música: sempre passando enquanto o vídeo roda */}
      {step === "conta" && <Equalizer />}

      {/* centro da cena */}
      <div className="absolute inset-0 z-10 grid place-items-center px-6">
        {step === "cover" && (
          <div className="text-center">
            <p className="display text-[2rem] leading-[1.1]">O seu ano novo<br /><span className="text-gold">não vira no Réveillon.</span></p>
            <button type="button" onClick={start} className="vsl-play mx-auto mt-8 grid size-24 place-items-center rounded-full bg-gold text-night" aria-label="Assistir">
              <svg viewBox="0 0 24 24" className="ml-1 size-10" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
            </button>
            <p className="mt-5 text-sm text-white/70">Toque para começar · ative o som</p>
            <p className="mt-1 text-xs text-white/45">1 minuto e meio · o vídeo calcula o seu número</p>
          </div>
        )}
        {step === "saudacao" && !pedeNome && <div className="-mt-20 w-full"><CenaAnimada lista={CENAS_GANCHO} tl={seg.tl} wi={seg.wi} /></div>}
        {step === "quiz" && perg && <QuizScene key={perg.k} n={PERGUNTAS.indexOf(perg)} reacao={reacao} frase={ultima} onPick={(v) => responder(perg.k, v)} />}
        {step === "askName" && !!resp.quer && (
          <div className="rise -mt-64 text-center">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.28em] text-gold">Respostas prontas ✓</p>
            <p className="mx-auto mt-2 max-w-[14ch] display text-[1.7rem] leading-[1.1]">Agora falta descobrir <span className="text-gold">o seu número</span></p>
          </div>
        )}
        {(step === "data" || step === "askDate") && (
          <div className="rise -mt-72 text-center">
            <p className="text-[0.62rem] font-bold uppercase tracking-[0.28em] text-gold">Prazer</p>
            <p className="mt-1 display text-[2.2rem] leading-tight">{firstName}</p>
          </div>
        )}
        {step === "conta" && dateOk && <CalcScene birth={birth} refYear={cycle!.refYear} onDone={onCalcDone} />}
        {(step === "rev" || step === "ponte") && py > 0 && yearInfo && (
          step === "rev"
            ? <Reveal py={py} name={yearInfo.name} seg={segId} tl={seg.tl} wi={seg.wi} />
            : <MonthsLocked tl={seg.tl} wi={seg.wi} birth={birth} resp={resp} />
        )}
        {step === "interesse" && (
          <PerguntaScene key="interesse" n={1} eyebrow={firstName ? `${firstName}, me responde` : "Me responde"}
            titulo={<>Você quer conhecer o seu <span className="text-gold">mapa completo</span>?</>}
            sub="Os seus 12 meses de 2027 e o seu Mapa das 7 Esferas."
            ops={[{ k: "sim", icon: "✨", t: "Sim, quero ver" }, { k: "nao_sei", icon: "🤔", t: "Ainda não sei" }]}
            onPick={(k) => { naoSei.current = k === "nao_sei"; rastrear("cta_click", { rotulo: `interesse_${k}` }); go("q2"); }} />
        )}
        {step === "q2" && (
          <PerguntaScene key="q2" n={2} eyebrow={naoSei.current ? "Tudo bem. Responda mais duas e decida" : "Pergunta 2 de 3"}
            titulo={Q2[dor as Dor]?.t ?? Q2.dinheiro.t} sub={Q2[dor as Dor]?.s ?? Q2.dinheiro.s}
            ops={[{ k: "muito", icon: "🙌", t: "Quero muito" }, { k: "sim", icon: "🙂", t: "Quero, sim" }]}
            onPick={(k) => { rastrear("cta_click", { rotulo: `q2_${k}` }); go("q3"); }} />
        )}
        {step === "q3" && (
          <PerguntaScene key="q3" n={3} eyebrow="Pergunta 3 de 3"
            titulo={<>Quantas vezes você prometeu que o ano ia ser <span className="text-gold">diferente</span>?</>}
            sub="E chegou em dezembro do mesmo jeito."
            ops={[{ k: "muitas", icon: "😔", t: "Muitas vezes" }, { k: "algumas", icon: "🤏", t: "Algumas vezes" }]}
            onPick={(k) => { rastrear("cta_click", { rotulo: `q3_${k}` }); go("carta"); }} />
        )}
        {step === "carta" && <CartaScene tl={seg.tl} wi={seg.wi} artigo={OFERTAS[dor as Dor].artigo} onBuy={() => { track("buy_p"); rastrear("cta_click", { rotulo: "carta_comprar" }); onBuy("p", dor); }} />}
        {step === "historia" && <HistoriaScene tl={seg.tl} wi={seg.wi} />}
        {step === "painel" && <PanelScene teaser={teaser} birth={birth} name={firstName} />}
        {(step === "oferta" || step === "fim") && <OfertaScene tl={step === "fim" ? null : seg.tl} wi={seg.wi} py={py} dor={dor as Dor} onBuy={(t) => { track(`buy_${t}`); onBuy(t, dor); }} />}
      </div>

      {step === "ponte" && (
        <div className="absolute inset-x-4 bottom-7 z-30">
          <button type="button" onClick={() => { rastrear("cta_click", { rotulo: "vsl_ponte", meta: { segundo: Math.round(voice.current?.currentTime ?? 0) } }); go("oferta"); }}
            className="btn btn-pulse rise w-full whitespace-nowrap !px-2 !py-3 text-[0.95rem]">
            🔓 Destrancar os meus meses
          </button>
        </div>
      )}
      {step === "oferta" && emPainel && (
        <div className="absolute inset-x-4 bottom-7 z-30">
          <button type="button" onClick={() => { track("buy_p"); onBuy("p", dor); }}
            className="btn btn-pulse rise w-full !px-2 !py-3 text-base">
            🔓 Abrir {OFERTAS[dor as Dor].artigo}
          </button>
        </div>
      )}

      {/* batidas: cartões que entram conforme a fala */}

      {/* legenda */}
      {seg.tl && seg.line && (step !== "oferta" || emPainel) && !pedeNome && step !== "quiz" && step !== "data" && step !== "interesse" && step !== "q2" && step !== "q3" && (
        <div className={`absolute inset-x-0 ${step === "rev" ? "bottom-[5.5rem]" : step === "ponte" || step === "oferta" ? "bottom-[5.75rem]" : step === "saudacao" && needsTap ? "bottom-[7.5rem]" : "bottom-16"} z-20 px-5 text-center`}>
          <p className={`vsl-cap mx-auto font-extrabold leading-snug ${step === "rev" ? "max-w-[30ch] text-base" : step === "ponte" ? "max-w-[26ch] text-[1.1rem]" : "max-w-[22ch] text-[1.35rem]"}`}>
            {seg.line.map((i) => (
              i <= seg.wi && <span key={i} className={i === seg.wi ? "text-gold" : "text-white"}>{seg.tl!.words[i].w} </span>
            ))}
          </p>
        </div>
      )}

      {/* perguntas por cima da cena */}
      {pedeNome && (
        <Ask compact title="Qual é o seu nome completo?" hint="Do jeito que está na sua certidão de nascimento.">
          <input autoFocus className="field" placeholder="Ex.: Ana Maria Souza" value={name} maxLength={60}
            onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === "Enter" && submitName()} />
          <button type="button" className={`btn mt-3 w-full ${firstName ? "btn-pulse" : ""}`} disabled={!firstName} onClick={submitName}>Continuar</button>
        </Ask>
      )}
      {(step === "data" || step === "askDate") && (
        <Ask title={`${firstName}, quando você nasceu?`} hint="É com o dia e o mês que sai o número do seu ano.">
          <div className="vsl-date grid grid-cols-[1fr_1.5fr_1.1fr] gap-1.5">
            <select className="field" value={day} onChange={(e) => setDay(e.target.value)} aria-label="Dia">
              <option value="">Dia</option>
              {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
            </select>
            <select className="field" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Mês">
              <option value="">Mês</option>
              {M.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
            </select>
            <input className="field" inputMode="numeric" placeholder="Ano" value={year} maxLength={4} onChange={(e) => setYear(e.target.value.replace(/\D/g, ""))} />
          </div>
          {day && month && !isValidBirth({ day: Number(day), month: Number(month) }) && (
            <p className="mt-2 text-sm text-red-300">Essa data não existe. Confira o dia e o mês.</p>
          )}
          <button type="button" className={`btn mt-3 w-full ${dateOk ? "btn-pulse" : ""}`} disabled={!dateOk} onClick={submitDate}>Fazer a minha conta</button>
        </Ask>
      )}


      {/* rodapé: progresso + saída */}
      <div className="absolute inset-x-0 bottom-0 z-30 p-4">
        {step !== "cover" && (
          <div className="h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-gold transition-all duration-700" style={{ width: `${progress * 100}%` }} /></div>
        )}
      </div>
    </div>
  );
}

function Ask({ title, hint, children, compact }: { title: string; hint: string; children: React.ReactNode; compact?: boolean }) {
  return (
    <div className={`rise absolute inset-x-3 bottom-12 z-30 rounded-xl border border-gold/40 bg-night/95 backdrop-blur ${compact ? "p-3.5" : "p-4"}`}>
      <p className={`display leading-tight ${compact ? "text-xl" : "text-2xl"}`}>{title}</p>
      <p className="mb-3 mt-1 text-xs text-muted">{hint}</p>
      {children}
    </div>
  );
}

function StageBackdrop({ step, py }: { step: Step; py: number }) {
  const nums = [1, 7, 3, 9, 5, 8, 2, 4, 6];
  return (
    <div aria-hidden className="absolute inset-0">
      <div className="absolute inset-0" style={{ background: "radial-gradient(120% 70% at 50% 35%, #12204a 0%, #070a17 55%, #04050b 100%)" }} />
      <div className={`absolute left-1/2 top-[38%] size-[150%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-gold/10 orbit-slow transition-opacity duration-1000 ${step === "cover" ? "opacity-100" : "opacity-60"}`} />
      <div className="absolute left-1/2 top-[38%] size-[105%] -translate-x-1/2 -translate-y-1/2 rounded-full border border-dashed border-gold/15 orbit-rev" />
      {nums.map((n, i) => (
        <span key={i} className="vsl-drift display absolute text-gold/10" style={{ left: `${8 + ((i * 37) % 84)}%`, top: `${10 + ((i * 53) % 80)}%`, fontSize: `${2 + (i % 3)}rem`, animationDelay: `${i * -1.7}s` }}>
          {py && (step === "rev" || step === "ponte") ? py : n}
        </span>
      ))}
    </div>
  );
}


/** Autoridade: quem é o Rodrygo e o peso do Instituto; os números acendem conforme ele fala. */
function HistoriaScene({ tl, wi }: { tl: Timeline | null; wi: number }) {
  const at = (w: string) => tl ? tl.words.findIndex((x) => x.w.replace(/[^\p{L}\d]/gu, "").toLowerCase() === w) : -1;
  const stats = [
    { trig: "2008", big: "2008", sub: "trabalhando com numerologia" },
    { trig: "cem", big: "+100", sub: "turmas presenciais" },
    { trig: "dez", big: "10", sub: "cidades do Brasil" },
  ];
  return (
    <div className="-mt-20 w-full text-center">
      <div className="relative mx-auto size-28">
        <div className="glow absolute -inset-4 rounded-full" />
        <div className="absolute inset-0 overflow-hidden rounded-full border-2 border-gold/60">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${BASE}/idm/rodrygo-seu-ano-2027.jpg`} alt="Rodrygo Murari" className="size-full object-cover" />
        </div>
      </div>
      <p className="mt-3 display text-xl">Rodrygo Murari</p>
      <p className="text-[0.65rem] uppercase tracking-[0.2em] text-muted">Criador do Método NPS<br />Instituto Despertamente</p>
      <div className="mt-5 grid grid-cols-3 gap-2">
        {stats.map((s) => {
          const on = tl ? (() => { const i = at(s.trig); return i >= 0 && i <= wi; })() : true;
          return (
            <div key={s.trig} className={`rounded-xl border px-1 py-3 transition-all duration-500 ${on ? "pop border-gold/60 bg-gold/10" : "border-white/10 bg-white/[0.03] opacity-40"}`}>
              <p className={`display text-2xl leading-none ${on ? "text-gold" : "text-white/60"}`}>{s.big}</p>
              <p className="mt-1 text-[0.6rem] leading-tight text-white/75">{s.sub}</p>
            </div>
          );
        })}
      </div>
    </div>
  );
}

/** A conta acontecendo na tela: dígitos do dia + mês + 2027, soma, redução até 1 dígito. */
function CalcScene({ birth, refYear, onDone }: { birth: { day: number; month: number }; refYear: number; onDone: () => void }) {
  const groups = [
    { label: "Dia", d: digits(birth.day) },
    { label: "Mês", d: digits(birth.month) },
    { label: "Último aniversário", d: digits(refYear) },
  ];
  const raw = sum(groups.flatMap((g) => g.d));
  const reductions: number[] = [];
  let x = raw;
  while (x > 9) { x = sum(digits(x)); reductions.push(x); }
  // 10/12/2026 (Pedro): rápido e com suspense. A última redução não mostra o resultado: gira a roleta até o Rodrygo falar.
  const total = 3 + 1 + reductions.length;
  const [n, setN] = useState(1);
  const [roda, setRoda] = useState(1);
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; }, [onDone]);
  useEffect(() => {
    const t = setInterval(() => setN((v) => {
      if (v + 1 >= total) { clearInterval(t); setTimeout(() => doneRef.current(), 1500); }
      return Math.min(v + 1, total);
    }), 560);
    return () => clearInterval(t);
  }, [total]);
  const girando = n >= total;
  useEffect(() => {
    if (!girando) return;
    const t = setInterval(() => setRoda((r) => (r % 9) + 1), 70);
    return () => clearInterval(t);
  }, [girando]);

  if (girando) return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="vsl-flash absolute inset-0" />
      <div className="-mt-16 text-center">
        <div className="relative mx-auto grid size-44 place-items-center rounded-full">
          <span className="vsl-spin absolute inset-0 rounded-full border-[6px] border-gold/20 border-t-gold" />
          <span className="display text-[6.5rem] leading-none text-gold tabular-nums">{roda}</span>
        </div>
        <p className="rise mt-5 display text-2xl">O seu número é…</p>
      </div>
    </div>
  );
  const num = n <= 3 ? null : n === 4 ? raw : reductions[n - 5];
  return (
    <div className="absolute inset-0 grid place-items-center overflow-hidden">
      {num === null ? (
        <div key={n} className="vsl-slam -mt-20 text-center">
          <p className="text-sm font-bold uppercase tracking-[0.3em] text-white/60">{groups[n - 1].label}</p>
          <p className="display text-[6.5rem] leading-none tabular-nums">{[birth.day, birth.month, refYear][n - 1]}</p>
        </div>
      ) : (
        <div key={n} className="vsl-slam -mt-20 text-center">
          <div className="vsl-flash absolute inset-0" />
          <p className="display text-2xl text-white/70 tabular-nums">{(n === 4 ? groups.flatMap((g) => g.d) : digits(n === 5 ? raw : reductions[n - 6])).join(" + ")}</p>
          <p className="display text-[8rem] leading-none text-gold tabular-nums">{num}</p>
        </div>
      )}
    </div>
  );
}

function Reveal({ py, name, seg, tl, wi }: { py: number; name: string; seg: SegId | null; tl: Timeline | null; wi: number }) {
  // O número explode na tela, sobe, e o que ela viveu entra frase a frase (10/12/2026).
  const hits = (seg ? beatsFor(seg) : [])
    .map(([trig, icon, label]) => ({ at: tl ? tl.words.findIndex((w) => w.w.startsWith(trig)) : -1, icon, label }))
    .filter((b) => b.at >= 0 && b.at <= wi);
  return (
    <div className="absolute inset-0 overflow-hidden">
      <div className="vsl-flash absolute inset-0" />
      {[0, 1, 2].map((i) => <span key={i} className="vsl-onda" style={{ animationDelay: `${i * 0.16}s` }} />)}
      {/* 12/12/2026: cabeçalho e cartões numa coluna só. Com o cartão fixo em top-[17.5rem], nome de ano
          em 2 linhas ("Sabedoria e da Paciência") empurrava o texto para baixo dos cartões. */}
      <div className="absolute inset-x-0 top-12 bottom-[8.5rem] flex flex-col">
      <div className="vsl-tremor shrink-0 text-center">
        <span className="vsl-boom display inline-block text-[6rem] leading-none text-gold">{py}</span>
        <p className="rise mt-1 text-[0.7rem] font-bold uppercase tracking-[0.25em] text-white/70" style={{ animationDelay: ".9s" }}>Você está no Ano {py}</p>
        <p className="rise display text-[1.7rem] leading-tight" style={{ animationDelay: "1s" }}>{name}</p>
        {/* 11/12/2026: a manchete promete 2027 e a revelacao entrega o ano que ela vive HOJE.
            Sem esta linha a pessoa sai achando que ja recebeu o numero de 2027 e nao compra. */}
        <p className="rise mx-auto mt-2 max-w-[28ch] px-4 text-[0.78rem] font-semibold leading-snug text-white/80" style={{ animationDelay: "1.4s" }}>
          Esse é o número que você vive <span className="text-gold">hoje</span>. Em 2027 você entra em outro — e é ele que rege o seu ano inteiro.
        </p>
      </div>
      <div className="mt-3 min-h-0 flex-1 space-y-2 overflow-hidden px-5">
        {hits.map((h, k) => (
          <div key={h.at} className={`flex ${k % 2 ? "justify-end" : ""}`}>
            <div className="pop"><p className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-[1rem] font-bold leading-tight shadow-2xl ${hits.length > 2 ? "!py-2 !text-[0.9rem]" : ""} ${h.icon === "⚠️" ? "border-[#ff5a4d] bg-[#4a1015]" : "border-white/20 bg-[#101a3d]"}`} style={{ transform: `rotate(${k % 2 ? 2.5 : -2.5}deg)` }}><span className="text-2xl">{h.icon}</span>{h.label}</p></div>
          </div>
        ))}
      </div>
      </div>
    </div>
  );
}

/** Os 12 meses de 2027 com o ANO pessoal de cada um: o número troca no mês do aniversário. */
function MonthsScene({ birth, cycle }: { birth: { day: number; month: number }; cycle: Cycle }) {
  const before = personalYear(birth, 2026).number;
  const after = personalYear(birth, 2027).number;
  return (
    <div className="-mt-14 w-full">
      <p className="mb-1 text-center text-[0.65rem] uppercase tracking-[0.25em] text-muted">Seu ano pessoal em 2027, mês a mês</p>
      <p className="mb-3 text-center text-sm text-muted">Vira em <span className="text-gold">{cycle.turnDay} de {M[birth.month - 1].toLowerCase()}</span></p>
      <div className="grid grid-cols-4 gap-2">
        {M.map((name, i) => {
          const turn = i + 1 === birth.month;
          const n = i + 1 < birth.month ? before : after;
          return (
            <div key={i} className="pop rounded-lg border p-2 text-center" style={{ animationDelay: `${i * 0.15}s`, borderColor: turn ? "rgba(255,184,0,.8)" : "rgba(255,255,255,.1)", background: turn ? "rgba(255,184,0,.12)" : i + 1 > birth.month ? "rgba(255,184,0,.04)" : "rgba(255,255,255,.03)" }}>
              <p className="text-[0.6rem] uppercase text-muted">{name.slice(0, 3)}</p>
              <p className={`display text-2xl ${i + 1 >= birth.month ? "text-gold" : "text-white/70"}`}>{turn ? `${before}→${after}` : n}</p>
              {turn && <p className="text-[0.55rem] text-gold/80">dia {birth.day}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}


/** Quiz dentro do vídeo: pergunta grande, cartões que entram um a um; o toque acende o cartão e vem a resposta. */
function QuizScene({ n, reacao, frase, onPick }: { n: number; reacao: string | null; frase: string | null; onPick: (k: string) => void }) {
  const p = PERGUNTAS[n];
  const esc = p.ops.find((o) => o.k === reacao);
  const dupla = p.ops.length === 2;
  return (
    <div className="absolute inset-x-4 bottom-10 top-14 flex flex-col">
      <div className="flex items-center gap-1.5">
        {PERGUNTAS.map((x, i) => (
          <span key={x.k} className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
            <span className="block h-full rounded-full bg-gold transition-all duration-700" style={{ width: i < n || (i === n && esc) ? "100%" : i === n ? "35%" : "0%" }} />
          </span>
        ))}
      </div>
      <p className="mt-4 text-center text-[0.62rem] font-bold uppercase tracking-[0.28em] text-gold">Pergunta {n + 1} de {PERGUNTAS.length}</p>
      <h3 className="rise mx-auto mt-2 max-w-[15ch] text-center display text-[1.85rem] leading-[1.08]">{p.titulo}</h3>
      <div className={`mt-4 grid flex-1 content-center gap-2.5 ${dupla ? "grid-cols-1" : "grid-cols-2"}`}>
        {p.ops.map((o, i) => {
          const on = reacao === o.k;
          return (
            <button key={o.k} type="button" disabled={!!reacao} onClick={() => onPick(o.k)} style={{ animationDelay: `${0.15 + i * 0.12}s` }}
              className={`pop relative flex overflow-hidden rounded-2xl border text-white transition-all duration-300 active:scale-95 ${dupla ? "items-center gap-4 px-5 py-5 text-left" : "min-h-[7.4rem] max-[345px]:min-h-[5.6rem] flex-col items-center justify-center gap-2 px-2 py-2.5 text-center"} ${on ? "border-gold bg-gold/20 shadow-[0_0_34px_-4px_rgba(255,184,0,.65)]" : "border-gold/25 bg-gradient-to-b from-white/[0.1] to-white/[0.03] shadow-[0_14px_30px_-18px_rgba(0,0,0,.9)]"} ${reacao && !on ? "!opacity-25" : ""}`}>
              <span className={`grid size-14 max-[345px]:size-10 shrink-0 place-items-center rounded-full border text-[1.7rem] max-[345px]:text-xl transition-colors duration-300 ${on ? "border-gold bg-gold/30" : "border-gold/35 bg-[#0b1430]"}`}>{o.icon}</span>
              <span className={`font-bold leading-tight ${dupla ? "text-lg" : "text-[0.86rem]"}`}>{o.t}</span>
              {on && <span className="pop absolute right-2 top-2 grid size-6 place-items-center rounded-full bg-gold text-xs font-black text-night">✓</span>}
            </button>
          );
        })}
      </div>
      <div className="mt-2 grid min-h-[4.6rem] shrink-0 place-items-center">
        {frase ? (
          <p key={frase} className="pop w-full rounded-xl border border-gold/50 bg-gold/15 px-3 py-2.5 text-center text-[0.88rem] font-semibold leading-snug">{frase}</p>
        ) : (
          <p className="text-center text-xs text-white/55">Toque na que mais parece com você</p>
        )}
      </div>
    </div>
  );
}

/**
 * Ponte (10/12/2026): as dores que ela marcou, cada uma com o caminho que o mapa dá, e os 12 meses trancados.
 * Meses de avanço = mês pessoal 1, 3 ou 8 (regra dos Dias de Ouro do Rodrygo). Mostra só QUANTOS são.
 */
function MonthsLocked({ tl, wi, birth, resp }: { tl: Timeline | null; wi: number; birth: { day: number; month: number; year?: number }; resp: Record<string, string> }) {
  const avanco = personalMonths(birth, 2027).filter((n) => [1, 3, 8].includes(n)).length;
  const at = (w: string) => { const i = tl ? tl.words.findIndex((x) => x.w.startsWith(w)) : -1; return i < 0 || wi >= i; };
  const caminhos = ["dor", "padrao"].flatMap((k) => {
    const o = PERGUNTAS.find((p) => p.k === k)?.ops.find((x) => x.k === resp[k]);
    return o ? [o] : [];
  });
  const quer = PERGUNTAS.find((p) => p.k === "quer")?.ops.find((x) => x.k === resp.quer);
  return (
    <div className="absolute inset-x-4 top-12">
      {quer && <p className="rise mb-1 text-center display text-lg">{quer.icon} {quer.t}</p>}
      {at("dos") && (
        <div className="rise">
          <p className="mb-1.5 text-center text-[0.8rem] text-white/85">Só <span className="display text-xl text-gold">{avanco}</span> dos seus 12 meses são de <span className="text-gold">avanço</span>. Quais?</p>
          <div className="grid grid-cols-6 gap-1.5">
            {M.map((nm, i) => (
              <div key={nm} className="pop rounded-lg border border-white/12 bg-white/[0.04] py-1.5 text-center" style={{ animationDelay: `${i * 0.08}s` }}>
                <p className="text-[0.55rem] uppercase text-muted">{nm.slice(0, 3)}</p>
                <p className="text-sm">🔒</p>
              </div>
            ))}
          </div>
        </div>
      )}
      {at("No") && caminhos.map((o, i) => (
        <div key={o.k} className="pop mt-1.5 rounded-xl border border-gold/35 bg-gold/[0.08] px-3 py-1.5" style={{ animationDelay: `${i * 1.2}s` }}>
          <p className="text-[0.65rem] text-white/60">{o.icon} <span className="line-through">{o.t}</span></p>
          <p className="text-[0.8rem] font-semibold leading-snug text-white"><span className="text-gold">No seu mapa:</span> {o.saida}</p>
        </div>
      ))}
    </div>
  );
}

/** Fotos das turmas presenciais, todas de uma vez na tela (prova, pedido do Pedro 10/12/2026). */
const FOTOS_PROVA = ["turma-grupo", "02", "pb-01", "03", "pb-07", "turma-escada", "07", "pb-12", "10", "pb-03", "11", "pb-20", "13", "pb-16", "14", "pb-24", "17", "pb-09", "22", "pb-14", "23", "pb-05", "02", "pb-18"];

/**
 * Oferta da dor marcada na 1ª pergunta: item trancado → fotos das turmas → pacote → cartão com o preço.
 */
function OfertaScene({ tl, wi, py, dor, onBuy }: { tl: Timeline | null; wi: number; py: number; dor: Dor; onBuy: (t: Tier) => void }) {
  const o = OFERTAS[dor];
  const at = (w: string) => { const i = tl ? tl.words.findIndex((x) => x.w.startsWith(w)) : -1; return i >= 0 && wi >= i; };
  useEffect(() => { for (const f of FOTOS_PROVA) { const im = new Image(); im.src = `${BASE}/idm/turmas/${f}.jpg`; } }, []);
  if (!tl || at("fizer")) return <Offer dor={dor} onBuy={onBuy} />;
  if (at("método,") && !at("mapa")) {
    return (
      <div className="absolute inset-x-0 bottom-0 top-12 overflow-hidden">
        <div className="grid h-full auto-rows-fr grid-cols-4 gap-1 p-1">
          {FOTOS_PROVA.map((f, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={i} src={`${BASE}/idm/turmas/${f}.jpg`} alt="" className="pop size-full min-h-0 rounded object-cover" style={{ animationDelay: `${((i * 7) % FOTOS_PROVA.length) * 0.04}s` }} />
          ))}
        </div>
        <div className="absolute inset-x-0 bottom-0 h-[62%]" style={{ background: "linear-gradient(to top, #05070f 62%, rgba(5,7,15,.75) 80%, transparent)" }} />
        <div className="rise absolute inset-x-4 bottom-[12.5rem] text-center" style={{ animationDelay: ".5s" }}>
          <p className="display text-[2rem] leading-none text-gold">Centenas de pessoas</p>
          <p className="mt-1.5 text-sm font-semibold text-white">nas turmas presenciais do Instituto Despertamente</p>
        </div>
      </div>
    );
  }
  if (at("mapa")) {
    const linhas = [
      { t: o.items[0], on: true },
      { t: o.items[1], on: at("onze") },
      { t: o.items[2], on: at(o.g3) },
    ];
    return (
      <div className="pop absolute inset-x-4 top-14 rounded-2xl border border-gold/60 bg-night-2 p-4">
        <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-gold">O que você recebe</p>
        <p className="mt-1 display text-[1.55rem] leading-tight">{o.icone} {o.nome}</p>
        <div className="mt-3 space-y-2">
          {linhas.map((l, i) => (
            <p key={i} className={`flex items-start gap-2 rounded-xl border px-3 py-2 text-[0.85rem] font-semibold leading-snug transition-all duration-500 ${l.on ? "border-gold/50 bg-gold/10" : "border-white/10 opacity-30"}`}>
              <span className="text-gold">{l.on ? "✓" : "•"}</span><span>{l.t}</span>
            </p>
          ))}
        </div>
      </div>
    );
  }
  // A dor dela, cartão por cartão, torto e alternando de lado.
  if (!at(o.trava)) {
    return (
      <div className="absolute inset-x-4 top-20 space-y-4">
        {o.cartoes.map(([w, ic, t], k) => at(w) && (
          <div key={t} className={`flex ${k % 2 ? "justify-end" : ""}`}>
            <div className="pop"><p className="flex items-center gap-3 rounded-2xl border border-white/20 bg-[#101a3d] px-4 py-3.5 text-[1.02rem] font-bold shadow-2xl" style={{ transform: `rotate(${k % 2 ? 3 : -3}deg)` }}><span className="text-3xl">{ic}</span>{t}</p></div>
          </div>
        ))}
      </div>
    );
  }
  return (
    <div className="pop absolute inset-x-4 top-14 rounded-2xl border border-gold/60 bg-night-2 p-5 text-center">
      <p className="text-[0.62rem] font-bold uppercase tracking-[0.2em] text-gold">{dor === "amor" ? "Os dois anos, lado a lado" : "Calculado com os seus dados"}</p>
      <p className="mx-auto mt-2 max-w-[15ch] display text-[1.6rem] leading-tight">{o.trancado}</p>
      {dor === "amor" ? (
        <div className="mt-4 grid grid-cols-[1fr_auto_1fr] items-center gap-2">
          <div className="rounded-xl border border-gold bg-gold/15 py-3"><p className="text-[0.65rem] uppercase text-gold">Você</p><p className="display text-5xl leading-tight text-gold">{py}</p></div>
          <span className="text-2xl">❤️</span>
          <div className="rounded-xl border border-white/20 bg-white/5 py-3"><p className="text-[0.65rem] uppercase text-white/70">Quem você ama</p><p className="grid h-[3.75rem] place-items-center display text-5xl text-white/80">?</p></div>
        </div>
      ) : (
        <div className="relative mx-auto mt-4 grid size-28 place-items-center rounded-full border-2 border-gold/60">
          <div className="glow absolute -inset-5 rounded-full" />
          <span className="relative display text-7xl text-gold">?</span>
        </div>
      )}
      <p className="mx-auto mt-5 max-w-[22ch] text-[0.95rem] font-semibold leading-snug text-white/85">{o.destaque}</p>
    </div>
  );
}

function Offer({ dor, onBuy }: { dor: Dor; onBuy: (t: Tier) => void }) {
  const o = OFERTAS[dor];
  const t = TIERS[0];
  return (
    <div className="-mt-4 w-full">
      <div className="rise rounded-2xl border border-gold bg-[#0d1430] p-4 ring-1 ring-gold/60">
        <p className="text-center text-[0.62rem] font-bold uppercase tracking-[0.2em] text-gold">Feito com a sua data</p>
        <p className="mt-1 text-center display text-[1.6rem] leading-tight">{o.nome}</p>
        <div className="mt-3 space-y-2">
          {o.items.map((it) => (
            <p key={it} className="flex gap-2 text-[0.84rem] leading-snug text-white"><span className="text-gold">✓</span>{it}</p>
          ))}
        </div>
        {/* Ancoragem de preço (Pedro, 11/12/2026): a história completa vai na fala do Rodrygo; na tela, só o resumo. */}
        <p className="mt-3 text-center text-[0.72rem] leading-snug text-white/75">Plataforma do Método NPS · normalmente <span className="line-through">R$ 100</span><br />Condição de fim de ano:</p>
        <p className="text-center display text-[2.6rem] leading-none text-gold">R${t.price}</p>
        <p className="mt-1 text-center text-[0.7rem] text-white/70">pagamento único · Pix ou cartão</p>
      </div>
      <button type="button" onClick={() => onBuy(t.key)} className="btn btn-pulse rise mt-3 w-full !px-2 !py-3.5 text-base">
        🔓 Abrir {o.artigo}
      </button>
      <p className="mt-2 text-center text-[0.75rem] text-white/70">Acesso na hora · 7 dias de garantia</p>
    </div>
  );
}

/** Entregável por dentro: login com o e-mail da compra, depois o painel abre com os dados da pessoa. */
function PanelScene({ teaser, birth, name }: { teaser: Teaser; birth: { day: number; month: number }; name: string }) {
  const email = `${(name || "voce").toLowerCase().normalize("NFD").replace(/[^a-z]/g, "")}@email.com`;
  const [typed, setTyped] = useState(0);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const t = setInterval(() => setTyped((n) => {
      if (n >= email.length) { clearInterval(t); setTimeout(() => setOpen(true), 700); return n; }
      return n + 1;
    }), 70);
    return () => clearInterval(t);
  }, [email]);
  if (!open) {
    return (
      <div className="-mt-16 w-full rise">
        <div className="rounded-xl border border-white/15 bg-night-2 p-4 shadow-2xl">
          <p className="text-center text-[0.6rem] uppercase tracking-[0.25em] text-gold">📩 Acesso liberado</p>
          <p className="mt-2 text-center display text-xl">Entrar no seu Mapa 2027</p>
          <div className="field mt-4 text-left text-sm">{email.slice(0, typed)}<span className="animate-pulse text-gold">|</span></div>
          <div className={`btn mt-3 w-full ${typed >= email.length ? "btn-pulse" : "opacity-60"}`}>Entrar com o e-mail da compra</div>
        </div>
      </div>
    );
  }
  return (
    <div className="pop absolute inset-x-3 bottom-[10.5rem] top-12 overflow-hidden rounded-xl">
      <div style={{ width: "128%", transform: "scale(0.78)", transformOrigin: "top left" }}>
        <PanelDemo teaser={teaser} birth={birth} nome={name || "Você"} />
      </div>
    </div>
  );
}

function Equalizer() {
  const bars = [0.55, 0.9, 0.4, 1, 0.65, 0.8, 0.45, 0.95, 0.6, 0.75, 0.5, 0.85];
  return (
    <div className={`vsl-eq pointer-events-none absolute left-1/2 top-[3.35rem] z-20 flex h-5 -translate-x-1/2 items-end gap-[3px]`} aria-hidden>
      {bars.map((h, i) => <i key={i} style={{ animationDelay: `${(i * 0.137) % 0.9}s`, animationDuration: `${0.7 + (i % 4) * 0.18}s`, height: `${h * 100}%` }} />)}
    </div>
  );
}

/**
 * Pergunta de interesse (11/12/2026, pedido do Pedro): depois do número, antes da oferta,
 * a pessoa escolhe ver o mapa completo. Sem a opção "não": "Ainda não sei" mostra o que vem
 * no mapa e a garantia, e depois segue para a mesma oferta.
 */
const Q2: Record<Dor, { t: React.ReactNode; s: string }> = {
  dinheiro: { t: <>2027 vai ser o ano em que o seu dinheiro <span className="text-gold">sobra</span>?</>, s: "É isso que você quer para o seu ano?" },
  amor: { t: <>2027 vai ser o ano de <span className="text-gold">paz</span> no seu relacionamento?</>, s: "É isso que você quer para o seu ano?" },
  casa: { t: <>2027 vai ser o ano em que sobra <span className="text-gold">tempo pra você</span>?</>, s: "É isso que você quer para o seu ano?" },
  trabalho: { t: <>2027 vai ser o ano em que o seu trabalho é <span className="text-gold">reconhecido</span>?</>, s: "É isso que você quer para o seu ano?" },
};

/** 12/12/2026 (Pedro): perguntas curtas depois do número, nenhuma com "não". Os botões entram junto com a fala. */
function PerguntaScene({ n, eyebrow, titulo, sub, ops, onPick }: {
  n: number; eyebrow: string; titulo: React.ReactNode; sub: string;
  ops: { k: string; icon: string; t: string }[]; onPick: (k: string) => void;
}) {
  const [esc, setEsc] = useState<string | null>(null);
  const pick = (k: string) => { if (esc) return; setEsc(k); setTimeout(() => onPick(k), 380); };
  return (
    <div className="absolute inset-x-4 bottom-10 top-14 flex flex-col">
      <div className="flex items-center gap-1.5">
        {[1, 2, 3].map((i) => (
          <span key={i} className="h-1 flex-1 overflow-hidden rounded-full bg-white/15">
            <span className="block h-full rounded-full bg-gold transition-all duration-700" style={{ width: i < n || (i === n && esc) ? "100%" : i === n ? "35%" : "0%" }} />
          </span>
        ))}
      </div>
      <p className="mt-4 text-center text-[0.62rem] font-bold uppercase tracking-[0.24em] text-gold">{eyebrow}</p>
      <h3 className="rise mx-auto mt-2 max-w-[16ch] text-center display text-[1.75rem] leading-[1.1]">{titulo}</h3>
      <p className="rise mx-auto mt-3 max-w-[30ch] text-center text-[0.9rem] leading-snug text-white/80">{sub}</p>
      <div className="mt-4 grid flex-1 content-center gap-2.5">
        {ops.map((o, i) => {
          const on = esc === o.k;
          return (
            <button key={o.k} type="button" disabled={!!esc} onClick={() => pick(o.k)} style={{ animationDelay: `${0.15 + i * 0.12}s` }}
              className={`pop relative flex items-center gap-4 overflow-hidden rounded-2xl border px-5 py-5 text-left text-white transition-all duration-300 active:scale-95 ${on ? "border-gold bg-gold/20 shadow-[0_0_34px_-4px_rgba(255,184,0,.65)]" : "border-gold/25 bg-gradient-to-b from-white/[0.1] to-white/[0.03]"} ${esc && !on ? "!opacity-25" : ""}`}>
              <span className={`grid size-14 shrink-0 place-items-center rounded-full border text-[1.7rem] ${on ? "border-gold bg-gold/30" : "border-gold/35 bg-[#0b1430]"}`}>{o.icon}</span>
              <span className="text-lg font-bold leading-tight">{o.t}</span>
              {on && <span className="pop absolute right-3 top-3 grid size-6 place-items-center rounded-full bg-gold text-xs font-black text-night">✓</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Carta antes da oferta: os cartões entram na palavra em que o Rodrygo fala deles. A legenda fica embaixo. */
const FOTOS_TURMAS = ["turma-grupo", "02", "pb-03", "07", "pb-08", "10", "turma-certificados", "pb-12", "13", "pb-17", "22", "turma-escada", "pb-21", "23"];

function CartaScene({ tl, wi, artigo, onBuy }: { tl: Timeline | null; wi: number; artigo: string; onBuy: () => void }) {
  const at = (p: string) => (tl ? tl.words.findIndex((w) => w.w.toLowerCase().startsWith(p)) : -1);
  const viu = (p: string) => { const i = at(p); return i >= 0 && wi >= i; };
  const preco = viu("quarenta");
  // Carrega as fotos assim que a carta começa: a palavra "turmas" vem uns 5 s depois.
  useEffect(() => { FOTOS_TURMAS.forEach((f) => { const im = new Image(); im.src = `${BASE}/idm/turmas/${f}.jpg`; }); }, []);
  const turmas = viu("turmas");
  const fotosGrandes = turmas && !viu("normalmente");
  return (
    <div className="absolute inset-x-5 top-14 bottom-32 flex flex-col items-center justify-center gap-3 text-center">
      <p className="rise text-[0.62rem] font-bold uppercase tracking-[0.24em] text-gold">Método NPS · Instituto Despertamente</p>
      {/* 12/12/2026 (Pedro): fotos das turmas no vídeo, para autoridade. Entram quando ele fala "turmas presenciais";
          grandes até "normalmente", depois ficam numa faixa fina no topo enquanto o preço aparece. */}
      {turmas && (
        <div className={`pop -mx-5 w-[calc(100%+2.5rem)] ${fotosGrandes ? "" : "order-first"}`}>
          {fotosGrandes && <p className="mb-2 text-sm font-bold">Turmas presenciais do Instituto pelo Brasil</p>}
          <div className="marquee" style={{ ["--dur" as string]: fotosGrandes ? "38s" : "60s" }}>
            <div className="marquee-track">
              {[...FOTOS_TURMAS, ...FOTOS_TURMAS].map((f, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={i} src={`${BASE}/idm/turmas/${f}.jpg`} alt="" className={`w-auto rounded-lg border border-white/15 object-cover ${fotosGrandes ? "h-40" : "h-14"}`} />
              ))}
            </div>
          </div>
        </div>
      )}
      {viu("plataforma") && <p className={`vsl-boom display leading-tight transition-all duration-500 ${preco ? "text-[1.2rem]" : "text-[1.5rem]"}`}>O seu 2027 numa <span className="text-gold">plataforma</span> só sua</p>}
      {/* Quando o preço entra, R$ 100 e Black Friday viram uma linha só: com as fotos no topo, os dois cartões
          empurravam o botão para fora do vídeo no celular. */}
      {preco ? (
        <p className="text-xs text-white/60">Normalmente <s className="decoration-[#ff5a4d] decoration-2">R$ 100</s> · na Black Friday saiu mais barato</p>
      ) : (<>
        {viu("normalmente") && (
          <p className="pop rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2 text-base text-white/80" style={{ transform: "rotate(-2deg)" }}>
            Normalmente <s className="decoration-[#ff5a4d] decoration-2">R$ 100</s>
          </p>
        )}
        {viu("black") && (
          <p className="pop rounded-xl border border-white/15 bg-white/[0.05] px-4 py-2 text-sm text-white/70" style={{ transform: "rotate(2deg)" }}>
            Black Friday: saiu ainda mais barato
          </p>
        )}
      </>)}
      {preco && (
        <div className="vsl-boom relative rounded-2xl border border-gold bg-gold/15 px-6 py-3 shadow-[0_0_44px_-4px_rgba(255,184,0,.75)]">
          <span className="vsl-onda" />
          <p className="display text-[2.8rem] leading-none text-gold">R$ 44</p>
          <p className="mt-1 text-xs font-semibold text-white/85">⏳ só até 31/12</p>
        </div>
      )}
      {viu("condição") && (
        <button type="button" onClick={onBuy} className="btn btn-pulse pop mt-1 w-full !px-2 !py-3 text-base">🔓 Abrir {artigo}</button>
      )}
    </div>
  );
}
