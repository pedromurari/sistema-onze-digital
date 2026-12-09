"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MONTHS } from "@/lib/copy";
import { isValidBirth, personalMonths, personalYear, TARGET_YEAR } from "@/lib/numerology";
import { TIERS, type Tier } from "@/lib/offer";
import { SCRIPT, timeline, VOICE_READY, type SegId, type Timeline } from "@/lib/vsl-script";
import type { Teaser } from "@/components/Funnel";

/*
 * VSL interativa (estilo "vídeo que conversa com você"): a cena é desenhada na própria página,
 * não é um mp4. Cada trecho do roteiro toca com legenda palavra a palavra (e a voz do Rodrygo
 * quando VOICE_READY), e entre os trechos a pessoa responde nome e data por cima da cena.
 * A conta do Ano Pessoal é feita aqui na hora (regra NPS: dia + mês + ano, reduz a 1-9).
 */

const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const M = MONTHS.pt;

type Step = "cover" | "saudacao" | "askName" | "data" | "askDate" | "conta" | "rev" | "ponte" | "oferta" | "fim";
const ORDER: Step[] = ["cover", "saudacao", "askName", "data", "askDate", "conta", "rev", "ponte", "oferta", "fim"];

export type VslResult = { name: string; day: number; month: number; year?: number };

const digits = (n: number) => String(n).split("").map(Number);
const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);

function track(step: string) {
  if (typeof window === "undefined") return;
  const w = window as unknown as { dataLayer?: unknown[] };
  w.dataLayer = w.dataLayer || [];
  w.dataLayer.push({ event: "vsl_step", vsl_step: step });
}

/** Toca um trecho: devolve a linha de legenda atual e o índice da palavra falada. */
function useSegment(id: SegId | null, onEnd: () => void, voiceRef: React.RefObject<HTMLAudioElement | null>) {
  const [st, setSt] = useState<{ id: SegId | null; tl: Timeline | null; wi: number }>({ id: null, tl: null, wi: -1 });
  const endRef = useRef(onEnd);
  useEffect(() => { endRef.current = onEnd; }, [onEnd]);

  useEffect(() => {
    if (!id) return;
    const voice = VOICE_READY ? voiceRef.current : null;
    let raf = 0;
    let done = false;
    let last = -1;
    let local = timeline(SCRIPT[id]);
    const t0 = performance.now();
    if (voice) {
      voice.setAttribute("src", `${BASE}/vsl/audio/${id}.mp3`);
      voice.addEventListener("loadedmetadata", () => { local = timeline(SCRIPT[id], voice.duration); last = -1; }, { once: true });
      voice.play().catch(() => {});
    }
    const tick = () => {
      const el = voice ? voice.currentTime : (performance.now() - t0) / 1000;
      let i = 0;
      while (i + 1 < local.words.length && local.words[i + 1].t <= el) i++;
      if (i !== last) { last = i; setSt({ id, tl: local, wi: i }); }
      const ended = voice ? voice.ended || el >= local.dur : el >= local.dur;
      if (ended && !done) { done = true; endRef.current(); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => { cancelAnimationFrame(raf); voice?.pause(); };
  }, [id, voiceRef]);

  const tl = st.id === id ? st.tl : null;
  const wi = st.id === id ? st.wi : -1;
  const line = useMemo(() => (tl && wi >= 0 ? tl.lines.find((l) => l.includes(wi)) ?? null : null), [tl, wi]);
  return { tl, wi, line };
}

export default function Vsl({ teaser, onResult, onBuy, onSkip }: {
  teaser: Teaser;
  onResult: (r: VslResult) => void;
  onBuy: (t: Tier) => void;
  onSkip: () => void;
}) {
  const [step, setStep] = useState<Step>("cover");
  const [name, setName] = useState("");
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [muted, setMuted] = useState(false);
  const music = useRef<HTMLAudioElement | null>(null);
  const voice = useRef<HTMLAudioElement | null>(null);

  const firstName = name.trim().split(/\s+/)[0] || "";
  const birth = { day: Number(day), month: Number(month), year: year.length === 4 ? Number(year) : undefined };
  const dateOk = day !== "" && month !== "" && isValidBirth(birth) && (year === "" || year.length === 4);
  const py = dateOk ? personalYear(birth).number : 0;

  useEffect(() => {
    const m = new Audio(`${BASE}/vsl/trilha.mp3`);
    m.preload = "auto";
    m.loop = true;
    m.volume = VOICE_READY ? 0.18 : 0.32;
    music.current = m;
    if (VOICE_READY) voice.current = new Audio();
    return () => { m.pause(); };
  }, []);

  useEffect(() => {
    if (music.current) music.current.muted = muted;
    if (voice.current) voice.current.muted = muted;
  }, [muted]);

  const go = useCallback((s: Step) => { setStep(s); track(s); }, []);
  const next = useCallback(() => go(ORDER[ORDER.indexOf(step) + 1] ?? "fim"), [step, go]);

  const segId: SegId | null =
    step === "saudacao" || step === "data" || step === "conta" || step === "ponte" || step === "oferta" ? step
      : step === "rev" && py ? (`ano${py}` as SegId) : null;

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

  const start = () => {
    music.current?.play().catch(() => {});
    // Desbloqueia o áudio da voz no mesmo toque (exigência do iOS/Android).
    const v = voice.current;
    if (v) { v.src = `${BASE}/vsl/audio/saudacao.mp3`; v.play().then(() => v.pause()).catch(() => {}); }
    go("saudacao");
  };

  const submitName = () => { if (firstName) go("data"); };
  const submitDate = () => {
    if (!dateOk) return;
    onResult({ name: name.trim(), day: birth.day, month: birth.month, year: birth.year });
    conta.current = { calc: false, spoken: false };
    go("conta");
  };

  const progress = Math.max(0, ORDER.indexOf(step)) / (ORDER.length - 1);
  const yearInfo = py ? teaser.years[String(py)] : null;

  return (
    <div className="vsl-stage relative mx-auto aspect-[9/16] w-full max-w-[420px] overflow-hidden rounded-2xl border border-gold/40 bg-[#05070f] shadow-[0_30px_80px_-30px_rgba(255,184,0,.45)] md:max-h-[78vh]">
      <StageBackdrop step={step} py={py} />

      {/* topo: marca + nome da pessoa */}
      <div className="absolute inset-x-0 top-0 z-20 flex items-center justify-between p-4">
        <span className="text-[0.65rem] uppercase tracking-[0.25em] text-gold/80">Seu Ano Pessoal 2027</span>
        {step !== "cover" && (
          <button type="button" onClick={() => setMuted((m) => !m)} className="rounded-full border border-white/15 bg-black/40 px-2.5 py-1 text-xs text-white/80" aria-label={muted ? "Ativar som" : "Tirar o som"}>
            {muted ? "🔇" : "🔊"}
          </button>
        )}
      </div>
      {firstName && step !== "askName" && step !== "cover" && (
        <p key={firstName} className="rise absolute inset-x-0 top-12 z-20 text-center display text-2xl text-white/90">{firstName}</p>
      )}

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
        {(step === "saudacao" || step === "askName") && <Orb label="Rodrygo Murari" sub="Instituto Despertamente" />}
        {(step === "data" || step === "askDate") && <BirthdayRing />}
        {step === "conta" && dateOk && <CalcScene birth={birth} onDone={onCalcDone} />}
        {(step === "rev" || step === "ponte") && py > 0 && yearInfo && (
          step === "rev"
            ? <Reveal py={py} name={yearInfo.name} keyword={yearInfo.keyword} />
            : <MonthsScene birth={birth} />
        )}
        {(step === "oferta" || step === "fim") && <Offer progress={step === "fim" ? 1 : seg.tl ? (seg.wi + 1) / seg.tl.words.length : 0} onBuy={(t) => { track(`buy_${t}`); onBuy(t); }} py={py} />}
      </div>

      {/* legenda */}
      {seg.tl && seg.line && step !== "oferta" && (
        <div className="absolute inset-x-0 bottom-16 z-20 px-5 text-center">
          <p className="vsl-cap mx-auto max-w-[22ch] text-[1.35rem] font-extrabold leading-snug">
            {seg.line.map((i) => (
              <span key={i} className={i <= seg.wi ? (i === seg.wi ? "text-gold" : "text-white") : "text-white/35"}>{seg.tl!.words[i].w} </span>
            ))}
          </p>
        </div>
      )}
      {seg.tl && seg.line && step === "oferta" && (
        <p className="absolute inset-x-0 top-[4.5rem] z-20 px-5 text-center text-sm font-semibold text-white/85">
          {seg.line.map((i) => <span key={i} className={i === seg.wi ? "text-gold" : ""}>{seg.tl!.words[i].w} </span>)}
        </p>
      )}

      {/* perguntas por cima da cena */}
      {step === "askName" && (
        <Ask title="Qual é o seu nome completo?" hint="Do jeito que está na sua certidão de nascimento.">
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
        {(step === "cover" || step === "askName" || step === "askDate") && (
          <button type="button" onClick={() => { track("skip"); music.current?.pause(); onSkip(); }} className="mt-2 w-full text-center text-xs text-white/45 underline underline-offset-2">
            Prefiro calcular sem o vídeo
          </button>
        )}
        {step === "fim" && (
          <button type="button" onClick={() => go("saudacao")} className="mt-2 w-full text-center text-xs text-white/45 underline underline-offset-2">Assistir de novo</button>
        )}
      </div>
    </div>
  );
}

function Ask({ title, hint, children }: { title: string; hint: string; children: React.ReactNode }) {
  return (
    <div className="rise absolute inset-x-3 bottom-12 z-30 rounded-xl border border-gold/40 bg-night/95 p-4 backdrop-blur">
      <p className="display text-2xl leading-tight">{title}</p>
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

function Orb({ label, sub }: { label: string; sub: string }) {
  return (
    <div className="-mt-24 text-center">
      <div className="relative mx-auto size-40">
        <div className="glow absolute -inset-6 rounded-full" />
        <div className="absolute inset-0 overflow-hidden rounded-full border-2 border-gold/60">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`${BASE}/idm/rodrygo-seu-ano-2027.jpg`} alt="Rodrygo Murari" className="size-full object-cover" />
        </div>
        <span className="vsl-wave absolute -bottom-1 left-1/2 flex -translate-x-1/2 gap-1 rounded-full bg-night/90 px-3 py-1.5">
          {[0, 1, 2, 3, 4].map((i) => <i key={i} style={{ animationDelay: `${i * 0.12}s` }} />)}
        </span>
      </div>
      <p className="mt-5 display text-2xl">{label}</p>
      <p className="text-xs uppercase tracking-[0.2em] text-muted">{sub}</p>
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
function CalcScene({ birth, onDone }: { birth: { day: number; month: number }; onDone: () => void }) {
  const groups = [
    { label: "Dia", d: digits(birth.day) },
    { label: "Mês", d: digits(birth.month) },
    { label: "Ano", d: digits(TARGET_YEAR) },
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

function Reveal({ py, name, keyword }: { py: number; name: string; keyword: string }) {
  return (
    <div className="-mt-20 text-center">
      <div className="relative mx-auto grid size-52 place-items-center">
        <div className="glow absolute -inset-8 rounded-full" />
        <div className="absolute inset-0 rounded-full border-2 border-gold/50" />
        <span className="pop display text-[8.5rem] leading-none text-gold">{py}</span>
      </div>
      <p className="rise mt-4 display text-3xl leading-tight">{name}</p>
      <p className="mt-1 text-xs uppercase tracking-[0.25em] text-muted">{keyword}</p>
    </div>
  );
}

function MonthsScene({ birth }: { birth: { day: number; month: number } }) {
  const months = personalMonths(birth);
  return (
    <div className="-mt-24 w-full">
      <p className="mb-3 text-center text-sm text-muted">Seu ano vira em <span className="text-gold">{birth.day} de {M[birth.month - 1].toLowerCase()}</span></p>
      <div className="grid grid-cols-4 gap-2">
        {months.map((m, i) => (
          <div key={i} className="pop rounded-lg border p-2 text-center" style={{ animationDelay: `${i * 0.18}s`, borderColor: i + 1 === birth.month ? "rgba(255,184,0,.8)" : "rgba(255,255,255,.1)", background: i + 1 === birth.month ? "rgba(255,184,0,.12)" : "rgba(255,255,255,.03)" }}>
            <p className="text-[0.6rem] uppercase text-muted">{M[i].slice(0, 3)}</p>
            <p className={`display text-2xl ${i === 0 ? "text-gold" : "text-white/70 blur-[2px]"}`}>{m}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Offer({ progress, onBuy, py }: { progress: number; onBuy: (t: Tier) => void; py: number }) {
  // Os cartões aparecem conforme o Rodrygo vai falando de cada plano.
  const shown = [progress > 0.08, progress > 0.3, progress > 0.62];
  return (
    <div className="mt-24 w-full space-y-2">
      {TIERS.map((t, i) => shown[i] && (
        <button key={t.key} type="button" onClick={() => onBuy(t.key)}
          className={`rise flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left ${t.tag ? "border-gold bg-gold/10" : "border-white/15 bg-black/40"}`}>
          <span>
            {t.tag && <span className="mb-0.5 block text-[0.6rem] font-bold uppercase tracking-[0.2em] text-gold">{t.tag}</span>}
            <span className="display block text-xl leading-tight">{t.name}</span>
            <span className="block text-xs text-muted">{t.pitch}</span>
          </span>
          <span className="shrink-0 text-right">
            <span className="display block text-2xl text-gold">R${t.price}</span>
            <span className="text-[0.65rem] text-white/60">à vista</span>
          </span>
        </button>
      ))}
      {shown[2] && (
        <button type="button" onClick={() => onBuy("c")} className="btn btn-pulse rise mt-2 w-full">
          Quero o meu Calendário de Ouro{py ? ` · Ano ${py}` : ""}
        </button>
      )}
      {shown[2] && <p className="text-center text-[0.7rem] text-white/50">Pix ou cartão · acesso na hora · 7 dias de garantia</p>}
    </div>
  );
}
