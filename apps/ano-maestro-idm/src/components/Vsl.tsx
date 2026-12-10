"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MONTHS } from "@/lib/copy";
import { isValidBirth, personalMonths, personalYear, yearCycle, type Cycle } from "@/lib/numerology";
import { TIERS, type Tier } from "@/lib/offer";
import { rastrear } from "@/lib/rastreio";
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

type Step = "cover" | "saudacao" | "quiz" | "askName" | "data" | "askDate" | "conta" | "rev" | "ponte" | "historia" | "painel" | "oferta" | "fim";
// 10/12/2026: história (32s) e painel/entrega (35s) saíram do caminho. No dia 09 a oferta só aparecia
// aos 3min30 e 17 de 31 pessoas saíram nesses dois trechos; agora a oferta vem logo depois dos meses.
// 10/12 (noite): versão resposta direta (copy do Pedro, literal): gancho → nome/data → conta → número →
// texto pós-revelação (ponte) → o Rodrygo explica os planos (oferta) → cartões.
const ORDER: Step[] = ["cover", "saudacao", "quiz", "askName", "data", "askDate", "conta", "rev", "ponte", "oferta", "fim"];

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

export default function Vsl({ teaser, onResult, onBuy, onSkip, onOferta, onReveal }: {
  teaser: Teaser;
  onResult: (r: VslResult) => void;
  onBuy: (t: Tier) => void;
  onSkip: () => void;
  /** O vídeo chegou na oferta: a página por baixo destrava. */
  onOferta?: () => void;
  /** O número foi revelado: a página por baixo começa a abrir (texto pós-revelação + planos). */
  onReveal?: () => void;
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
  const onOfertaRef = useRef(onOferta);
  useEffect(() => { onOfertaRef.current = onOferta; }, [onOferta]);
  const onRevealRef = useRef(onReveal);
  useEffect(() => { onRevealRef.current = onReveal; }, [onReveal]);
  useEffect(() => {
    if (step === "rev") onRevealRef.current?.();
    if (step === "oferta" || step === "fim") onOfertaRef.current?.();
    // pulou o vídeo: sem a fala da data (vai direto para a pergunta)
    if (step === "data" && semFala.current) go("askDate");
  }, [step, go]);
  // No navegador do Instagram o vídeo passava ~185px do fim da tela: respostas e botões ficavam cortados e
  // 16 de 50 pessoas saíam na 1ª pergunta (10/12/2026). Enquadra o vídeo nas cenas com botão, só se ele já está à vista.
  useEffect(() => {
    if (!["quiz", "askName", "ponte", "oferta", "fim"].includes(step)) return;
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
    step === "saudacao" || step === "data" || step === "conta" || step === "historia" || step === "painel" ? step
      : step === "oferta" ? (`oferta${dor.charAt(0).toUpperCase()}${dor.slice(1)}` as SegId)
      : step === "rev" && py ? (`ano${py}` as SegId)
      : step === "askName" ? "nome"
      : step === "quiz" && perg && !reacao ? (`perg${PERGUNTAS.indexOf(perg) + 1}` as SegId)
      : step === "ponte" && py ? (`ponte${tema}` as SegId) : null;

  // A conta tem animação própria: só avança quando a fala E a animação terminarem.
  const conta = useRef({ calc: false, spoken: false });
  const onSegEnd = useCallback(() => {
    if (step === "quiz" || step === "askName") return; // espera a resposta dela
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
  // Oferta: enquanto o painel está na tela (antes do "Custa menos que um jantar", quando entra o cartão do preço).
  const tudoAt = step === "oferta" && seg.tl ? seg.tl.words.findIndex((w) => w.w.startsWith("Custa")) : -1;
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

  // Começa sozinho, mudo, assim que o vídeo aparece na tela.
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    let started = false;
    const begin = () => {
      if (started) return;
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
            ? <Reveal py={py} name={yearInfo.name} keyword={yearInfo.keyword} seg={segId} tl={seg.tl} wi={seg.wi} />
            : <MonthsLocked tl={seg.tl} wi={seg.wi} birth={birth} resp={resp} />
        )}
        {step === "historia" && <HistoriaScene tl={seg.tl} wi={seg.wi} />}
        {step === "painel" && <PanelScene teaser={teaser} birth={birth} name={firstName} />}
        {(step === "oferta" || step === "fim") && <OfertaScene tl={step === "fim" ? null : seg.tl} wi={seg.wi} teaser={teaser} birth={birth} dor={dor} onBuy={(t) => { track(`buy_${t}`); onBuy(t); }} />}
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
          <button type="button" onClick={() => { track("buy_p"); onBuy("p"); }}
            className="btn btn-pulse rise w-full !py-3 text-base">
            Abrir o meu 2027 · R${TIERS[0].price}
          </button>
        </div>
      )}

      {/* batidas: cartões que entram conforme a fala */}

      {/* legenda */}
      {seg.tl && seg.line && (step !== "oferta" || emPainel) && !pedeNome && step !== "quiz" && step !== "data" && (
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
  const total = 3 + 1 + reductions.length; // grupos, soma, reduções
  const [n, setN] = useState(0);
  const doneRef = useRef(onDone);
  useEffect(() => { doneRef.current = onDone; }, [onDone]);
  useEffect(() => {
    const t = setInterval(() => setN((v) => {
      if (v + 1 >= total) { clearInterval(t); setTimeout(() => doneRef.current(), 900); }
      return Math.min(v + 1, total);
    }), 800);
    return () => clearInterval(t);
  }, [total]);

  return (
    <div className="-mt-20 w-full text-center">
      <div className="flex flex-wrap items-end justify-center gap-x-2 gap-y-3">
        {groups.map((g, gi) => n > gi && (
          <div key={g.label} className="pop flex items-end gap-2">
            {gi > 0 && <span className="display pb-3 text-3xl text-white/50">+</span>}
            <div>
              <p className="text-[0.6rem] uppercase tracking-[0.2em] text-muted">{g.label}</p>
              <p className="display text-4xl tabular-nums">{g.d.join("+")}</p>
            </div>
          </div>
        ))}
      </div>
      {n > 3 && <p className="pop mt-5 display text-5xl tabular-nums">= {raw}</p>}
      {reductions.map((r, i) => n > 4 + i && (
        <p key={i} className="pop mt-2 display text-3xl tabular-nums text-white/80">{digits(i === 0 ? raw : reductions[i - 1]).join("+")} = <span className={i === reductions.length - 1 ? "text-gold" : ""}>{r}</span></p>
      ))}
    </div>
  );
}

function Reveal({ py, name, keyword, seg, tl, wi }: { py: number; name: string; keyword: string; seg: SegId | null; tl: Timeline | null; wi: number }) {
  // O espelho (10/12/2026): o que a pessoa provavelmente viveu no ano dela entra na tela frase a frase.
  const hits = (seg ? beatsFor(seg) : [])
    .map(([trig, icon, label]) => ({ at: tl ? tl.words.findIndex((w) => w.w.startsWith(trig)) : -1, icon, label }))
    .filter((b) => b.at >= 0 && b.at <= wi);
  return (
    <div className="-mt-28 text-center">
      <div className="relative mx-auto mt-2 grid size-28 place-items-center">
        <div className="glow absolute -inset-8 rounded-full" />
        <div className="absolute inset-0 rounded-full border-2 border-gold/50" />
        <span className="pop display text-[4.75rem] leading-none text-gold">{py}</span>
      </div>
      <p className="mt-3 text-[0.65rem] uppercase tracking-[0.25em] text-muted">Você está agora no Ano {py}</p>
      <p className="rise mt-1 display text-2xl leading-tight">{name}</p>
      <p className="mt-1 text-xs uppercase tracking-[0.25em] text-muted">{keyword}</p>
      <ul className="mx-auto mt-3 w-fit space-y-1.5 text-left">
        {hits.map((h) => (
          <li key={h.at} className="pop flex items-center gap-2 rounded-full border border-gold/40 bg-gold/10 px-3 py-1 text-sm font-semibold">
            <span>{h.icon}</span><span>{h.label}</span>
          </li>
        ))}
      </ul>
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

/**
 * Oferta de ~25s (10/12/2026, noite): abre janeiro da pessoa de verdade, depois mostra os outros 11 trancados
 * e, em "Custa menos que um jantar", o cartão com o preço.
 */
const BONUS: Record<string, string> = {
  dinheiro: "✨ + 11 dias de ouro já marcados",
  trabalho: "✨ + 11 dias de ouro já marcados",
  amor: "❤️ + o seu ano comparado com o de quem você ama",
  casa: "🤲 Quando avançar e quando se recolher",
};
function OfertaScene({ tl, wi, teaser, birth, dor, onBuy }: { tl: Timeline | null; wi: number; teaser: Teaser; birth: { day: number; month: number }; dor: string; onBuy: (t: Tier) => void }) {
  const at = (w: string) => { const i = tl ? tl.words.findIndex((x) => x.w.startsWith(w)) : -1; return i >= 0 && wi >= i; };
  if (!tl || at("Custa")) return <Offer onBuy={onBuy} />;
  if (at("outros")) {
    return (
      <div className="rise absolute inset-x-4 top-14">
        <p className="mb-3 text-center display text-[1.35rem] leading-tight">Os seus <span className="text-gold">12 meses</span> de 2027</p>
        <div className="grid grid-cols-4 gap-2">
          {M.map((nm, i) => (
            <div key={nm} className={`pop rounded-lg border py-3 text-center ${i === 0 ? "border-gold bg-gold/20" : "border-white/12 bg-white/[0.04]"}`} style={{ animationDelay: `${i * 0.06}s` }}>
              <p className={`text-[0.6rem] uppercase ${i === 0 ? "text-gold" : "text-muted"}`}>{nm.slice(0, 3)}</p>
              {i === 0 ? <p className="display text-xl leading-6 text-gold">{personalMonths(birth)[0]}</p> : <p className="text-base">🔒</p>}
            </div>
          ))}
        </div>
        {at("junto") || at("cada") ? <p className="pop mt-4 rounded-xl border border-gold/50 bg-gold/15 px-3 py-3 text-center text-[0.95rem] font-bold leading-snug">{BONUS[dor] ?? BONUS.dinheiro}</p> : null}
      </div>
    );
  }
  const n = personalMonths(birth)[0];
  const jan = teaser.months[String(n)];
  return (
    <div className="pop absolute inset-x-4 top-14 rounded-2xl border border-gold/60 bg-night-2 p-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-[0.62rem] font-bold uppercase tracking-[0.22em] text-gold">🔓 Janeiro de 2027</p>
          <p className="mt-1 display text-[1.5rem] leading-tight">{jan.name.split("·").pop()?.trim()}</p>
        </div>
        <span className="display text-[3rem] leading-none text-gold">{n}</span>
      </div>
      <div className={`mt-3 rounded-xl border px-3 py-2 transition-all duration-500 ${at("Aqui") ? "border-gold/50 bg-gold/10" : "border-white/10 opacity-40"}`}>
        <p className="text-[0.6rem] font-bold uppercase tracking-[0.16em] text-gold">O que esse mês pede</p>
        <p className="mt-0.5 text-[0.85rem] font-semibold leading-snug">{jan.do}</p>
      </div>
      <div className={`mt-2 rounded-xl border px-3 py-2 transition-all duration-500 ${at("melhor") ? "border-white/40 bg-white/10" : "border-white/10 opacity-40"}`}>
        <p className="text-[0.6rem] font-bold uppercase tracking-[0.16em] text-white/70">Melhor não forçar</p>
        <p className="mt-0.5 text-[0.85rem] font-semibold leading-snug">{jan.avoid}</p>
      </div>
    </div>
  );
}

function Offer({ onBuy }: { onBuy: (t: Tier) => void }) {
  // Oferta única: tudo num plano só (decisão do Pedro, 10/12/2026). Antes, 2 planos e 0 cliques.
  const o = TIERS[0];
  return (
    <div className="-mt-4 w-full space-y-2">
      <div className="rise rounded-xl border border-gold bg-gold/10 p-3 ring-1 ring-gold/60">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[0.6rem] font-bold uppercase tracking-[0.2em] text-gold">Tudo num painel só seu</p>
            <p className="display text-xl leading-tight">{o.name}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="display text-2xl leading-none text-gold">R${o.price}</p>
            <p className="text-[0.6rem] text-white/60">pagamento único</p>
          </div>
        </div>
        <div className="mt-2 space-y-0.5">
          {o.items.map((it) => (
            <p key={it} className="flex gap-1.5 text-[0.68rem] leading-[1.3] text-white/90"><span className="text-gold">✓</span>{it}</p>
          ))}
        </div>
      </div>
      <button type="button" onClick={() => onBuy(o.key)} className="btn btn-pulse rise w-full !py-3 text-base">
        Abrir o meu 2027 · R${o.price}
      </button>
      <p className="text-center text-[0.7rem] text-white/60">Pix ou cartão · acesso na hora · 7 dias de garantia</p>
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
