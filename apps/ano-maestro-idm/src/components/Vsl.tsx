"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MONTHS } from "@/lib/copy";
import { isValidBirth, personalMonths, personalYear, yearCycle, type Cycle } from "@/lib/numerology";
import { TIERS, type Tier } from "@/lib/offer";
import { rastrear } from "@/lib/rastreio";
import { BEATS, beatsFor, SCRIPT, timeline, VOICE_READY, type SegId, type Timeline } from "@/lib/vsl-script";
import PanelDemo from "@/components/PanelDemo";
import type { Teaser } from "@/components/Funnel";

/*
 * VSL interativa (estilo "vídeo que conversa com você"): a cena é desenhada na própria página,
 * não é um mp4. Cada trecho do roteiro toca com legenda palavra a palavra (e a voz do Rodrygo
 * quando VOICE_READY), e entre os trechos a pessoa responde nome e data por cima da cena.
 * A conta do Ano Pessoal é feita aqui na hora (regra NPS: dia + mês + ano, reduz a 1-9).
 */

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const M = MONTHS.pt;

type Step = "cover" | "saudacao" | "askName" | "data" | "askDate" | "conta" | "rev" | "ponte" | "historia" | "painel" | "oferta" | "fim";
// 10/12/2026: história (32s) e painel/entrega (35s) saíram do caminho. No dia 09 a oferta só aparecia
// aos 3min30 e 17 de 31 pessoas saíram nesses dois trechos; agora a oferta vem logo depois dos meses.
// 10/12 (noite): versão resposta direta (copy do Pedro, literal): gancho → nome/data → conta → número →
// texto pós-revelação (ponte) → o Rodrygo explica os planos (oferta) → cartões.
const ORDER: Step[] = ["cover", "saudacao", "askName", "data", "askDate", "conta", "rev", "ponte", "oferta", "fim"];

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
      voice.addEventListener("loadedmetadata", () => { local = timeline(SCRIPT[id], voice.duration); last = -1; }, { once: true });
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
  const askEarly = step === "saudacao" || step === "askName";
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
  const next = useCallback(() => go(ORDER[ORDER.indexOf(step) + 1] ?? "fim"), [step, go]);

  const segId: SegId | null =
    step === "saudacao" || step === "data" || step === "conta" || step === "historia" || step === "painel" || step === "oferta" ? step
      : step === "rev" && py ? (`ano${py}` as SegId)
      : step === "ponte" && py ? (`ponte${py}` as SegId) : null;

  // A conta tem animação própria: só avança quando a fala E a animação terminarem.
  const conta = useRef({ calc: false, spoken: false });
  const onSegEnd = useCallback(() => {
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
      const doInicio = st === "cover" || st === "saudacao" || st === "askName";
      if (doInicio && !v.getAttribute("src")?.includes("saudacao")) v.src = `${BASE}/vsl/audio/saudacao.mp3`;
      if (!doInicio && ( !v.getAttribute("src") || v.ended)) return;
      v.muted = false;
      v.play().then(() => {
        destravado.current = true;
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
    <div ref={stage} className="vsl-stage relative mx-auto aspect-[9/16] w-full max-w-[420px] overflow-hidden rounded-2xl border border-gold/40 bg-[#05070f] shadow-[0_30px_80px_-30px_rgba(255,184,0,.45)] md:max-h-[78vh]">
      <StageBackdrop step={step} py={py} />

      {/* topo: marca + nome da pessoa */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between p-4">
        <span className="text-[0.65rem] uppercase tracking-[0.25em] text-gold/80">Seu Ano Pessoal 2027</span>
        {step !== "cover" && (
          step === "fim" ? (
            <button type="button" onClick={() => go("saudacao")} className="whitespace-nowrap rounded-full border border-white/15 bg-black/40 px-3 py-1 text-xs text-white/80">↺ Rever</button>
          ) : needsTap ? (
            <button type="button" data-unmute onClick={unmute} className="vsl-play rounded-full bg-gold px-3 py-1 text-xs font-bold text-night">🔊 Ativar som</button>
          ) : (
            <button type="button" onClick={() => setMuted((m) => !m)} className="rounded-full border border-white/15 bg-black/40 px-2.5 py-1 text-xs text-white/80" aria-label={muted ? "Ativar som" : "Tirar o som"}>
              {muted ? "🔇" : "🔊"}
            </button>
          )
        )}
      </div>
      {firstName && step !== "askName" && step !== "cover" && step !== "rev" && step !== "ponte" && step !== "historia" && step !== "painel" && step !== "oferta" && step !== "fim" && (
        <p key={firstName} className="rise absolute inset-x-0 top-[4.6rem] z-20 text-center display text-2xl text-white/90">{firstName}</p>
      )}

      {needsTap && step === "saudacao" && (
        <button type="button" data-unmute onClick={unmute} className="vsl-play absolute bottom-14 left-1/2 z-40 flex whitespace-nowrap -translate-x-1/2 items-center gap-2 rounded-full bg-gold px-5 py-3 text-sm font-bold text-night shadow-2xl">
          <span className="text-lg">🔊</span> Toque para ouvir o Rodrygo
        </button>
      )}

      {/* barrinhas de música: sempre passando enquanto o vídeo roda */}
      {step !== "cover" && step !== "fim" && step !== "ponte" && step !== "painel" && step !== "oferta" && !askEarly && <Equalizer />}

      {/* centro da cena */}
      <div className="absolute inset-0 z-10 grid place-items-center px-6">
        {step === "cover" && (
          <div className="text-center">
            <p className="display text-[2rem] leading-[1.1]">O seu ano novo<br /><span className="text-gold">não vira no Réveillon.</span></p>
            <button type="button" onClick={start} className="vsl-play mx-auto mt-8 grid size-24 place-items-center rounded-full bg-gold text-night" aria-label="Assistir">
              <svg viewBox="0 0 24 24" className="ml-1 size-10" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
            </button>
            <p className="mt-5 text-sm text-white/70">Toque para começar · ative o som</p>
            <p className="mt-1 text-xs text-white/45">2 minutos · o vídeo calcula o seu número</p>
          </div>
        )}
        {step === "saudacao" && !pedeNome && <Ilustra lista={ILU_GANCHO} tl={seg.tl} wi={seg.wi} className="-mt-24" />}
        {(step === "data" || step === "askDate") && <BirthdayRing />}
        {step === "conta" && dateOk && <CalcScene birth={birth} refYear={cycle!.refYear} onDone={onCalcDone} />}
        {(step === "rev" || step === "ponte") && py > 0 && yearInfo && (
          step === "rev"
            ? <Reveal py={py} name={yearInfo.name} keyword={yearInfo.keyword} seg={segId} tl={seg.tl} wi={seg.wi} />
            : <PonteScene now={py} next={cycle!.next} tl={seg.tl} wi={seg.wi} lista={ILU_PONTE} />
        )}
        {step === "historia" && <HistoriaScene tl={seg.tl} wi={seg.wi} />}
        {step === "painel" && <PanelScene teaser={teaser} birth={birth} name={firstName} />}
        {(step === "oferta" || step === "fim") && <Offer tl={step === "fim" ? null : seg.tl} wi={seg.wi} onBuy={(t) => { track(`buy_${t}`); onBuy(t); }} />}
      </div>

      {/* batidas: cartões que entram conforme a fala */}
      {segId && seg.tl && step === "data" && <Beats seg={segId} tl={seg.tl} wi={seg.wi} />}

      {/* legenda */}
      {seg.tl && seg.line && step !== "oferta" && !pedeNome && (
        <div className={`absolute inset-x-0 ${step === "rev" ? "bottom-[5.5rem]" : step === "saudacao" && needsTap ? "bottom-[7.5rem]" : "bottom-16"} z-20 px-5 text-center`}>
          <p className={`vsl-cap mx-auto font-extrabold leading-snug ${step === "rev" ? "max-w-[30ch] text-base" : "max-w-[22ch] text-[1.35rem]"}`}>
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
      {step === "askDate" && (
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

type Ilu = [gatilho: string, icone: string];
// Ilustração de cada momento da fala (só imagem, nenhum texto inventado). Gatilhos em ordem de fala.
const ILU_GANCHO: Ilu[] = [["mulher", "👩"], ["planos…", "📋"], ["perguntando", "🤔"], ["fluíram…", "🌀"], ["presta", "👀"], ["2027", "📅"], ["Universal", "11"], ["reativa,", "😣"], ["forçando", "⛔"], ["aberto.", "🚪"], ["minutos", "⏱️"], ["importante", "✨"], ["Escreve", "✍️"]];
const ILU_PONTE: Ilu[] = [["Hoje", "🔢"], ["explica", "💭"], ["aniversário", "🎂"], ["reger", "👑"], ["relacionamento.", "💞"], ["dinheiro.", "💰"], ["filhos.", "👧"], ["cansada.", "😮‍💨"], ["maioria", "👥"], ["fecha", "🚪"], ["Forçando", "⛔"], ["Começando", "🌑"], ["cobrando", "😔"], ["fluíram.", "🔁"], ["mais", "🙋‍♀️"], ["escuro.", "🔦"], ["genérico.", "📄"], ["painel", "📱"], ["mês", "📆"], ["datas", "🌟"], ["Universal", "11"], ["R$", "💳"], ["jantar", "🍽️"], ["esquece", "💨"], ["outro", "🗓️"], ["timing.", "⏱️"], ["escolha", "⚖️"], ["fechar", "⚠️"]];

/** Ilustração animada que troca conforme a fala: entra suave, flutua, um anel pulsa na troca. Sem exagero. */
function Ilustra({ lista, tl, wi, className = "" }: { lista: Ilu[]; tl: Timeline | null; wi: number; className?: string }) {
  if (!tl) return null;
  let from = 0;
  const hits = lista.map(([g, ic]) => {
    const at = tl.words.findIndex((w, i) => i >= from && w.w.startsWith(g));
    if (at >= 0) from = at + 1;
    return { at, ic };
  }).filter((h) => h.at >= 0 && h.at <= wi);
  const cur = hits.pop();
  if (!cur) return null;
  const num = /^\d+$/.test(cur.ic);
  return (
    <div className={`relative grid w-full place-items-center ${className}`}>
      <div className="ilu-glow absolute size-48 rounded-full" style={{ background: "radial-gradient(circle, rgba(255,184,0,.35) 0%, rgba(255,184,0,0) 70%)" }} />
      <div key={`r${cur.at}`} className="ilu-ring absolute size-36 rounded-full border-2 border-gold/50" />
      <div key={cur.at} className="ilu-in relative grid size-36 place-items-center rounded-full border border-gold/40 bg-night/60 backdrop-blur-sm">
        <span className="ilu-float block">
          {num ? <span className="display text-7xl text-gold">{cur.ic}</span> : <span className="text-7xl leading-none">{cur.ic}</span>}
        </span>
      </div>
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

function BirthdayRing() {
  return (
    <div className="-mt-24 text-center">
      <div className="relative mx-auto grid size-44 place-items-center">
        <div className="orbit absolute inset-0 rounded-full border-2 border-dashed border-gold/50" />
        <div className="absolute inset-5 rounded-full border border-gold/30" />
        <span className="display text-5xl text-gold">🎂</span>
      </div>
      <p className="mt-5 display text-2xl">O seu ano vira<br /><span className="text-gold">no seu aniversário</span></p>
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
    }), 1100);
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

/** Pós-revelação: hoje (Ano X) → aniversário (Ano Y) no alto e a ilustração que acompanha a fala. */
function PonteScene({ now, next, tl, wi, lista }: { now: number; next: number; tl: Timeline | null; wi: number; lista: Ilu[] }) {
  return (
    <div className="w-full text-center">
      <div className="absolute inset-x-0 top-14 flex items-center justify-center gap-4">
        <div>
          <p className="text-[0.6rem] uppercase tracking-[0.2em] text-muted">Hoje</p>
          <p className="display text-4xl leading-none text-white/70">{now}</p>
        </div>
        <span className="display text-2xl text-gold">→</span>
        <div>
          <p className="text-[0.6rem] uppercase tracking-[0.2em] text-gold">Aniversário 2027</p>
          <p className="display text-5xl leading-none text-gold">{next}</p>
        </div>
      </div>
      <Ilustra lista={lista} tl={tl} wi={wi} className="-mt-6" />
    </div>
  );
}

const PEDE: Record<number, string> = { 1: "começar", 2: "parcerias", 3: "se mostrar", 4: "organizar", 5: "mudar", 6: "cuidar", 7: "recolher", 8: "colher", 9: "encerrar" };

/** Os 12 meses da pessoa com o número de cada um; o que cada mês pede fica trancado (abre no plano). */
function MonthsLocked({ birth, cycle }: { birth: { day: number; month: number; year?: number }; cycle: Cycle }) {
  const ms = personalMonths(birth, 2027);
  const comeco = ms.indexOf(1);
  return (
    <div className="-mt-32 w-full">
      <p className="mb-1 text-center text-[0.65rem] uppercase tracking-[0.25em] text-muted">Os seus 12 meses de 2027</p>
      <p className="mb-2 text-center text-xs text-muted">O seu ano vira em <span className="text-gold">{cycle.turnDay} de {M[birth.month - 1].toLowerCase()}</span></p>
      <div className="grid grid-cols-4 gap-1.5">
        {M.map((nm, i) => (
          <div key={i} className="pop rounded-lg border p-1.5 text-center" style={{ animationDelay: `${i * 0.12}s`, borderColor: i === comeco ? "rgba(255,184,0,.8)" : "rgba(255,255,255,.12)", background: i === comeco ? "rgba(255,184,0,.12)" : "rgba(255,255,255,.03)" }}>
            <p className="text-[0.6rem] uppercase text-muted">{nm.slice(0, 3)}</p>
            <p className="display text-xl leading-tight text-gold">{ms[i]}</p>
            <p className="select-none text-[0.55rem] text-white/70 blur-[3px]">{PEDE[ms[i]] ?? "—"}</p>
            <p className="text-[0.6rem]">🔒</p>
          </div>
        ))}
      </div>
      {comeco >= 0 && (
        <p className="rise mt-2 text-center text-xs font-semibold text-white">O seu mês de <span className="text-gold">começar</span> já está marcado. 🔒</p>
      )}
    </div>
  );
}

function Offer({ tl, wi, onBuy }: { tl: Timeline | null; wi: number; onBuy: (t: Tier) => void }) {
  // Cada cartão entra na palavra em que o Rodrygo começa a falar daquele plano,
  // e fica aberto (com tudo o que a pessoa recebe) até ele passar pro próximo.
  // Tocar num cartão só seleciona; quem compra é o botão amarelo, com o plano escolhido.
  const at = (w: string) => (tl ? tl.words.findIndex((x) => x.w.startsWith(w)) : -1);
  const done = !tl;
  // 10/12/2026: os 3 cartões e o botão aparecem no 1º segundo (antes o botão só vinha aos ~40s da fala);
  // a fala só destaca o plano de que está falando. Selecionado de saída: o de entrada (Calendário).
  const marks = [at("Calendário"), at("Mestre")];
  const end = at("garantia.");
  const shown = marks.map(() => true);
  const falando = marks.map((m) => done || (m >= 0 && wi >= m)).lastIndexOf(true);
  const speaking = done || (end >= 0 && wi >= end) ? -1 : falando;
  const hero = 0;
  const [picked, setPicked] = useState<number | null>(null);
  const sel = picked ?? (speaking >= 0 ? speaking : hero);
  const open = speaking >= 0 ? speaking : sel;
  const chosen = TIERS[sel];
  return (
    <div className="mt-8 w-full space-y-1.5" role="radiogroup" aria-label="Escolha o seu plano">
      {TIERS.map((t, i) => shown[i] && (
        <button key={t.key} type="button" role="radio" aria-checked={i === sel} onClick={() => { setPicked(i); rastrear("plano_escolhido", { rotulo: `plano_${t.key}`, valor: t.price, meta: { onde: "vsl" } }); }}
          className={`rise flex w-full items-center justify-between gap-3 rounded-xl border px-3 py-2 text-left transition-all ${i === sel ? "border-gold bg-gold/10 ring-1 ring-gold/70" : "border-white/15 bg-black/40"}`}>
          <span className="flex items-start gap-2.5">
            <span className={`mt-1 grid size-4 shrink-0 place-items-center rounded-full border ${i === sel ? "border-gold" : "border-white/40"}`}>
              {i === sel && <span className="size-2 rounded-full bg-gold" />}
            </span>
            <span>
              {t.tag && <span className="mb-0.5 block text-[0.6rem] font-bold uppercase tracking-[0.2em] text-gold">{t.tag}</span>}
              <span className="display block text-xl leading-tight">{t.name}</span>
              {i === open ? (
                <span className="rise mt-1 block space-y-0.5">
                  {t.items.map((it) => (
                    <span key={it} className="flex gap-1.5 text-[0.68rem] leading-[1.3] text-white/90"><span className="text-gold">✓</span>{it}</span>
                  ))}
                </span>
              ) : null}
            </span>
          </span>
          <span className="shrink-0 text-right">
            <span className="display block text-xl text-gold">R${t.price}</span>
            <span className="text-[0.65rem] text-white/60">à vista</span>
          </span>
        </button>
      ))}
      {(
        <button type="button" onClick={() => onBuy(chosen.key)} className="btn btn-pulse rise mt-1 w-full !py-3">
          {chosen.cta} · R${chosen.price}
        </button>
      )}
            <p className="text-center text-[0.7rem] text-white/50">Pagamento único · Pix ou cartão · 7 dias de garantia</p>
    </div>
  );
}

function Beats({ seg, tl, wi }: { seg: SegId; tl: Timeline; wi: number }) {
  const key = seg.startsWith("ano") ? "ano" : seg;
  const list = beatsFor(seg);
  // índice da palavra onde cada batida dispara (primeira ocorrência do gatilho)
  const hits = list
    .map(([trig, icon, label]) => ({ at: tl.words.findIndex((w) => w.w.startsWith(trig)), icon, label }))
    .filter((b) => b.at >= 0 && b.at <= wi);
  if (!hits.length) return null;
  const shown = hits.slice(-1);
  return (
    <div className={`pointer-events-none absolute inset-x-0 z-20 flex flex-col items-center gap-2 px-6 ${key === "ano" || key === "conta" ? "bottom-[9.5rem]" : "bottom-[9.5rem]"}`}>
      {shown.map((b, i) => (
        <div key={`${seg}-${b.at}`} className={`pop flex items-center gap-2 rounded-full border px-4 py-1.5 backdrop-blur ${i === shown.length - 1 ? "border-gold/60 bg-gold/15 text-white" : "border-white/10 bg-black/30 text-white/50"}`}>
          <span className="text-lg">{b.icon}</span>
          <span className="text-sm font-semibold">{b.label}</span>
        </div>
      ))}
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
