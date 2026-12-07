"use client";

import { useEffect, useRef, useState } from "react";
import { MONTHS } from "@/lib/copy";
import Imprint from "@/components/Imprint";
import { trackCheckout, trackEmail, trackLead } from "@/lib/track";
import { isValidBirth, personalMonths, personalYear } from "@/lib/numerology";
import { bestMonth, GUARANTEE_DAYS, TIERS, type TierInfo } from "@/lib/offer";
import type { Teaser } from "@/components/Funnel";

const M = MONTHS.es;

export default function Landing({ teaser }: { teaser: Teaser }) {
  const [name, setName] = useState("");
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [phase, setPhase] = useState<"form" | "calc" | "done">("form");
  const resultRef = useRef<HTMLDivElement>(null);
  const calcRef = useRef<HTMLDivElement>(null);

  const birth = { day: Number(day), month: Number(month), year: year.length === 4 ? Number(year) : undefined };
  const ok = day !== "" && month !== "" && isValidBirth(birth) && (year === "" || year.length === 4);
  const firstName = name.trim().split(/\s+/)[0] || "";

  // Volta do e-mail de recuperação: ?n=Lucía&r=14-6 abre o resultado direto.
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const [d, m] = (q.get("r") ?? "").split("-");
    if (!d || !m || !isValidBirth({ day: Number(d), month: Number(m) })) return;
    setName((q.get("n") ?? "").slice(0, 40));
    setDay(String(Number(d)));
    setMonth(String(Number(m)));
    setPhase("done");
  }, []);

  useEffect(() => {
    if (phase !== "calc") return;
    const t = setTimeout(() => { setPhase("done"); trackLead(); }, 2600);
    return () => clearTimeout(t);
  }, [phase]);

  useEffect(() => {
    if (phase === "done") resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [phase]);

  const custom = (tier: string) =>
    new URLSearchParams({
      n: firstName,
      d: `${String(birth.day).padStart(2, "0")}-${String(birth.month).padStart(2, "0")}`,
      ...(birth.year ? { y: String(birth.year) } : {}),
      t: tier,
    }).toString();

  const buy = (t: TierInfo) => {
    if (phase !== "done") {
      calcRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    trackCheckout(t.price);
    const href = t.checkout
      ? `${t.checkout}${t.checkout.includes("?") ? "&" : "?"}custom=${encodeURIComponent(custom(t.key))}`
      : `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/es/mapa/?${custom(t.key)}&demo=1`;
    window.location.href = href;
  };

  return (
    <main className="stars relative mx-auto max-w-xl px-5 pb-16 pt-6">
      <header className="flex items-center justify-between">
        <span className="display text-xl italic text-gold-2">Año Maestro 2027</span>
        <span className="text-xs text-muted">Método NPS</span>
      </header>

      {/* HERO + CALCULADORA */}
      <section className="rise pt-6 text-center">
        <HeroSeal />
        <p className="label mt-2">Numerología 2027 · gratis en 30 segundos</p>
        <h1 className="display mt-4 text-5xl leading-[1.05]">2027 es un Año Maestro 11. <span className="text-gold-2">¿Qué te pide a ti?</span></h1>
        <p className="mx-auto mt-4 max-w-md text-lg text-muted">
          Con tu nombre y tu fecha de nacimiento calculamos tu Año Personal 2027: qué energía trae, cuál será tu mejor mes y por qué tu año no empieza el 1 de enero, sino el día de tu cumpleaños.
        </p>
        <Countdown />
      </section>

      <div id="calc" ref={calcRef} className="card mt-8 scroll-mt-6 border-gold/40 p-5 shadow-[0_0_60px_-20px_rgba(201,164,92,.45)]">
        <label className="block text-left text-sm text-muted">
          ¿Cómo te llamas?
          <input className="field mt-1" placeholder="Ej.: Lucía" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
        </label>
        <p className="mt-4 text-left text-sm text-muted">Tu fecha de nacimiento</p>
        <div className="mt-1 grid grid-cols-[1fr_1.6fr_1.2fr] gap-2">
          <select className="field" value={day} onChange={(e) => setDay(e.target.value)} aria-label="Día">
            <option value="">Día</option>
            {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
          </select>
          <select className="field" value={month} onChange={(e) => setMonth(e.target.value)} aria-label="Mes">
            <option value="">Mes</option>
            {M.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
          </select>
          <input className="field" inputMode="numeric" placeholder="Año" value={year} maxLength={4} onChange={(e) => setYear(e.target.value.replace(/\D/g, ""))} />
        </div>
        {day && month && !isValidBirth({ day: Number(day), month: Number(month) }) && (
          <p className="mt-2 text-left text-sm text-red-300">Esa fecha no existe. Revisa el día y el mes.</p>
        )}
        <button
          className="btn mt-5 w-full text-lg"
          disabled={!ok || phase === "calc"}
          onClick={() => setPhase(phase === "done" ? "done" : "calc")}
        >
          {phase === "calc" ? "Calculando…" : phase === "done" ? "✓ Calculado" : "Calcular mi Año 2027 gratis"}
        </button>
        <p className="mt-3 text-xs text-muted">Sin correo ni registro. Tus datos no salen de tu navegador.</p>
      </div>

      {phase === "calc" && (
        <div className="mt-10 grid place-items-center">
          <div className="relative grid size-28 place-items-center">
            <div className="orbit absolute inset-0 rounded-full border-2 border-dashed border-gold/60" />
            <span className="display text-4xl text-gold-2">11</span>
          </div>
          <CalcLines name={firstName} />
        </div>
      )}

      {phase === "done" && (
        <div ref={resultRef} className="scroll-mt-4">
          <Result teaser={teaser} firstName={firstName} birth={{ day: birth.day, month: birth.month }} />
          <EmailCapture name={name.trim()} birth={birth} />
        </div>
      )}

      {/* OFERTA */}
      <section id="planes" className="mt-14 scroll-mt-4">
        <Reveal>
          <p className="label text-center">Tu Mapa 2027 completo</p>
          <h2 className="display mt-2 text-center text-4xl">Elige cómo quieres vivir tu 2027</h2>
          <p className="mt-2 text-center text-sm text-muted">Pago único · Acceso inmediato · {GUARANTEE_DAYS} días de garantía</p>
        </Reveal>
        <div className="mt-8 grid gap-4">
          {[TIERS[1], TIERS[2], TIERS[0]].map((t, i) => (
            <Reveal key={t.key} delay={i * 120}><Plan t={t} onBuy={() => buy(t)} ready={phase === "done"} /></Reveal>
          ))}
        </div>
      </section>

      <Reveal><Compare onBuy={(t) => buy(t)} ready={phase === "done"} /></Reveal>

      <Reveal><PanelPreview /></Reveal>

      <Reveal><section className="card mt-12 p-6 text-center">
        <p className="display text-2xl">{GUARANTEE_DAYS} días para decidir</p>
        <p className="mt-2 text-sm text-muted">Si tu Mapa no te aporta, pides el reembolso desde el email de tu pedido en los {GUARANTEE_DAYS} días siguientes a la compra y Digistore24 te devuelve el dinero. Sin preguntas.</p>
      </section></Reveal>

      <Reveal><Faq /></Reveal>

      <p className="mt-10 text-center text-xs leading-relaxed text-muted">
        Contenido de autoconocimiento y entretenimiento. No sustituye asesoramiento profesional. Al comprar aceptas la entrega inmediata del contenido digital.
      </p>
      <p className="mt-2 text-center text-xs text-muted">El cobro lo realiza Digistore24.com</p>
      <Imprint />
      <StickyCta done={phase === "done"} />
    </main>
  );
}

const LEAD_URL = "https://usqiyekfmwwnvkmkdlej.supabase.co/functions/v1/lead-2027";

function EmailCapture({ name, birth }: { name: string; birth: { day: number; month: number; year?: number } }) {
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "ok" | "err">("idle");
  const valid = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim()) && consent;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || state === "sending") return;
    setState("sending");
    try {
      const q = new URLSearchParams(window.location.search);
      const utm = Object.fromEntries([...q].filter(([k]) => k.startsWith("utm_") || k === "gclid"));
      const r = await fetch(LEAD_URL, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: email.trim(), name, day: birth.day, month: birth.month, year: birth.year, consent: true, utm }),
      });
      if (!r.ok) throw new Error(String(r.status));
      setState("ok");
      trackEmail();
    } catch {
      setState("err");
    }
  };

  if (state === "ok")
    return (
      <div className="card mt-6 border-gold/50 p-5 text-center">
        <p className="display text-2xl">✓ Enviado</p>
        <p className="mt-1 text-sm text-muted">Revisa tu bandeja de entrada (y la carpeta de promociones). Mañana te mando el adelanto de tu febrero.</p>
      </div>
    );

  return (
    <form onSubmit={submit} className="card mt-6 p-5">
      <p className="display text-2xl">¿Lo quieres guardar?</p>
      <p className="mt-1 text-sm text-muted">Te envío tu resultado y tu mejor mes por email, y mañana un adelanto de tu febrero 2027. Gratis.</p>
      <input
        className="field mt-4"
        type="email"
        inputMode="email"
        autoComplete="email"
        placeholder="tu@email.com"
        value={email}
        maxLength={120}
        onChange={(e) => setEmail(e.target.value)}
      />
      <label className="mt-3 flex items-start gap-2 text-left text-xs text-muted">
        <input type="checkbox" className="mt-0.5 accent-[#c9a45c]" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>
          Acepto recibir por email mi resultado y hasta 3 emails sobre mi Mapa 2027. Puedo darme de baja con un clic.{" "}
          <a className="underline" href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/es/privacidad/`}>Privacidad</a>
        </span>
      </label>
      <button className="btn-ghost mt-4 w-full" disabled={!valid || state === "sending"}>
        {state === "sending" ? "Enviando…" : "Enviarme mi resultado"}
      </button>
      {state === "err" && <p className="mt-2 text-sm text-red-300">No se pudo enviar. Revisa tu email e inténtalo de nuevo.</p>}
    </form>
  );
}

function CalcLines({ name }: { name: string }) {
  const lines = ["Sumando tu fecha de nacimiento…", "Cruzando tu número con el Año Universal 11…", "Buscando tu mejor mes de 2027…", `Listo${name ? `, ${name}` : ""}.`];
  const [n, setN] = useState(1);
  useEffect(() => { const t = setInterval(() => setN((x) => Math.min(x + 1, lines.length)), 600); return () => clearInterval(t); }, [lines.length]);
  return <ul className="mt-5 space-y-1 text-center text-sm text-muted">{lines.slice(0, n).map((l) => <li key={l} className="rise">✓ {l}</li>)}</ul>;
}

function StickyCta({ done }: { done: boolean }) {
  const [show, setShow] = useState(false);
  useEffect(() => { const f = () => setShow(window.scrollY > 500); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  if (!show) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-night/95 p-3 backdrop-blur sm:hidden">
      <a href={done ? "#planes" : "#calc"} className="btn w-full">{done ? "Desbloquear mis 11 meses →" : "Ver mi Año 2027 gratis →"}</a>
    </div>
  );
}

function Result({ teaser, firstName, birth }: { teaser: Teaser; firstName: string; birth: { day: number; month: number } }) {
  const py = personalYear(birth).number;
  const y = teaser.years[String(py)];
  const months = personalMonths(birth);
  const best = bestMonth(birth);
  const jan = teaser.months[String(months[0])];
  const [shown, setShown] = useState<number | null>(null);
  useEffect(() => {
    let i = 0;
    const t = setInterval(() => {
      i++;
      if (i > 16) { clearInterval(t); setShown(py); } else setShown(1 + Math.floor(Math.random() * 9));
    }, 65);
    return () => clearInterval(t);
  }, [py]);
  const landed = shown === py;

  return (
    <section className="rise mt-12">
      <p className="text-center text-muted">{firstName ? `${firstName}, 2027` : "2027"} es tu Año Personal</p>
      <div className="relative mx-auto mt-4 grid size-52 place-items-center">
        <div className={`glow absolute -inset-6 rounded-full transition-opacity duration-700 ${landed ? "opacity-100" : "opacity-0"}`} />
        <div className="orbit absolute inset-0 rounded-full border border-dashed border-gold/50" />
        <div className="absolute inset-5 rounded-full border border-gold/20 bg-gold/5" />
        <span key={landed ? "final" : "spin"} className={`display text-[8rem] leading-none lining-nums tabular-nums ${landed ? "pop shimmer" : "text-gold-2/60"}`}>{shown ?? "·"}</span>
      </div>
      <h2 className="display mt-4 text-center text-4xl">{y.name}</h2>
      <p className="mt-1 text-center text-xs uppercase tracking-[0.25em] text-muted">{y.keyword} · en el Año Universal 11</p>
      <p className="mt-6 text-lg leading-relaxed">{y.teaser} Y no lo vives en un año cualquiera: 2027 es un Año Maestro 11 para todo el mundo.</p>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="card p-4">
          <p className="label">Cambia el</p>
          <p className="display mt-1 text-2xl">{birth.day} de {M[birth.month - 1].toLowerCase()}</p>
          <p className="mt-1 text-xs text-muted">Tu cumpleaños: hasta ese día vives aún tu energía de 2026.</p>
        </div>
        <div className="card border-gold/50 p-4">
          <p className="label">⭐ Tu mejor mes</p>
          <p className="display mt-1 text-2xl text-gold-2">{M[best.index]}</p>
          <p className="mt-1 text-xs text-muted">Mes Personal {best.number}: tu ventana para {best.number === 8 ? "firmar, cobrar y negociar" : best.number === 1 ? "empezar algo nuevo" : "mostrarte y crecer"}. Apúntalo ya.</p>
        </div>
      </div>

      <article className="card mt-6 p-5">
        <div className="flex items-baseline justify-between">
          <p className="label">Enero 2027 · gratis</p>
          <span className="display text-3xl text-gold-2">{months[0]}</span>
        </div>
        <p className="display mt-1 text-2xl">{jan.name}</p>
        <p className="mt-2 leading-relaxed text-muted">{jan.text}</p>
      </article>

      <div className="relative mt-4">
        <div className="grid grid-cols-4 gap-2 blur-[3px]">
          {months.slice(1).map((m, i) => (
            <div key={i} className="card p-3 text-center">
              <p className="text-xs text-muted">{M[i + 1].slice(0, 3)}</p>
              <p className="display text-2xl text-gold-2/80">{m}</p>
            </div>
          ))}
        </div>
        <div className="absolute inset-0 grid place-items-center">
          <div className="text-center"><p className="display mb-3 text-2xl">Te quedan 11 meses por descubrir</p><a href="#planes" className="btn">🔒 Desbloquear mi 2027 completo</a></div>
        </div>
      </div>
    </section>
  );
}

function Plan({ t, onBuy, ready }: { t: TierInfo; onBuy: () => void; ready: boolean }) {
  const hero = !!t.tag;
  return (
    <article className={`card relative p-6 ${hero ? "border-gold bg-gradient-to-b from-gold/10 to-transparent" : ""}`}>
      {t.tag && <span className="absolute -top-3 left-6 rounded-full bg-gold px-3 py-1 text-xs font-semibold text-night">{t.tag}</span>}
      <div className="flex items-baseline justify-between">
        <h3 className="display text-3xl">{t.name}</h3>
        <span className="display text-4xl text-gold-2">€{t.price}</span>
      </div>
      <p className="mt-1 text-sm text-muted">{t.pitch}</p>
      <ul className="mt-4 space-y-2 text-[15px]">
        {t.items.map((i) => <li key={i} className="flex gap-3"><span className="text-gold">✦</span><span>{i}</span></li>)}
      </ul>
      <button onClick={onBuy} className={`mt-5 w-full ${hero ? "btn" : "btn bg-transparent text-gold-2 ring-1 ring-gold/60 hover:bg-gold/10"}`}>
        {ready ? t.cta : "Calcula primero tu año (gratis)"}
      </button>
    </article>
  );
}

function PanelPreview() {
  return (
    <section className="mt-14">
      <p className="label text-center">Así es tu panel 2027</p>
      <h2 className="display mt-2 text-center text-3xl">No es un PDF. Es tu año, organizado.</h2>
      <div className="card mt-6 overflow-hidden p-0">
        <div className="flex gap-1 border-b border-line bg-night px-3 py-2 text-xs">
          {["Mi año", "Mes a mes", "Días de Oro", "7 Esferas"].map((x, i) => (
            <span key={x} className={`rounded-full px-3 py-1 ${i === 1 ? "bg-gold text-night" : "text-muted"}`}>{x}</span>
          ))}
        </div>
        <div className="p-5">
          <div className="flex items-baseline justify-between">
            <p className="display text-2xl">Marzo</p>
            <span className="display text-3xl text-gold-2">8</span>
          </div>
          <p className="text-sm text-muted">Mes de cosecha · firmar, cobrar, negociar</p>
          <div className="mt-4 space-y-2 text-sm">
            {["Cerrar el presupuesto con el cliente", "Pedir la subida que llevo aplazando", "Ahorrar 10% de lo que entre"].map((g, i) => (
              <div key={g} className="flex items-center gap-3 rounded-lg border border-line px-3 py-2">
                <span className={`grid size-5 place-items-center rounded border ${i === 0 ? "border-gold bg-gold text-night" : "border-line"}`}>{i === 0 ? "✓" : ""}</span>
                <span className={i === 0 ? "text-muted line-through" : ""}>{g}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-gold-2">★ Día de Oro: 8 de marzo — firmar y negociar</p>
        </div>
      </div>
      <ul className="mt-5 grid grid-cols-2 gap-3 text-sm">
        {["Funciona en tu móvil", "Tus metas se guardan", "Check-in de cada mes", "Guárdalo en PDF"].map((x) => (
          <li key={x} className="card px-4 py-3">✦ {x}</li>
        ))}
      </ul>
    </section>
  );
}

const FAQ: [string, string][] = [
  ["¿Es una predicción?", "No. Es numerología pitagórica: una cuenta con tu fecha de nacimiento que te da un calendario para decidir mejor. Nada de adivinación."],
  ["¿Cómo recibo mi Mapa?", "Al pagar se abre tu panel al instante y te llega un email con tu enlace de acceso para volver cuando quieras."],
  ["¿Hay suscripción?", "No. Es un pago único. No se renueva ni se cobra nada más."],
  ["¿Y si no me sirve?", `Tienes ${GUARANTEE_DAYS} días para pedir el reembolso desde el email de tu pedido.`],
  ["¿Quién está detrás?", "Rodrygo Murari, numerólogo y creador del método NPS (Numerología Pitagórica Sistémica), del Instituto Despertamente."],
];

function Faq() {
  return (
    <section className="mt-12">
      <h2 className="display text-3xl">Preguntas frecuentes</h2>
      <div className="mt-4 divide-y divide-line border-y border-line">
        {FAQ.map(([q, a]) => (
          <details key={q} className="py-4">
            <summary className="cursor-pointer font-medium">{q}</summary>
            <p className="mt-2 text-muted">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function HeroSeal() {
  return (
    <div className="relative mx-auto grid size-40 place-items-center" aria-hidden>
      <div className="glow absolute inset-4 rounded-full" />
      <div className="orbit-slow absolute inset-0 rounded-full border border-dashed border-gold/40">
        {Array.from({ length: 11 }, (_, i) => (
          <span
            key={i}
            className="absolute left-1/2 top-1/2 size-1.5 rounded-full bg-gold-2"
            style={{ transform: `rotate(${(i * 360) / 11}deg) translateY(-80px)`, opacity: 0.4 + (i % 3) * 0.25 }}
          />
        ))}
      </div>
      <div className="orbit-rev absolute inset-5 rounded-full border border-gold/20" />
      <span className="display shimmer relative text-[5.5rem] font-semibold leading-none">11</span>
    </div>
  );
}

const NEW_YEAR = new Date(2027, 0, 1).getTime();

function Countdown() {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  if (now !== null && now >= NEW_YEAR) return null;
  const s = now === null ? null : Math.floor((NEW_YEAR - now) / 1000);
  const parts: [number | null, string][] = [
    [s === null ? null : Math.floor(s / 86400), "días"],
    [s === null ? null : Math.floor((s % 86400) / 3600), "horas"],
    [s === null ? null : Math.floor((s % 3600) / 60), "min"],
    [s === null ? null : s % 60, "seg"],
  ];
  return (
    <div className="mt-6">
      <p className="text-xs uppercase tracking-[0.2em] text-muted">Empieza el Año Maestro 11 en</p>
      <div className="mt-2 flex justify-center gap-2">
        {parts.map(([v, l]) => (
          <div key={l} className="card w-16 py-2 text-center">
            <p className="display text-3xl lining-nums tabular-nums text-gold-2">{v === null ? "--" : String(v).padStart(2, "0")}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted">{l}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setOn(true); io.disconnect(); } }, { threshold: 0.12 });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <div ref={ref} className={`reveal ${on ? "in" : ""}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

const ROWS: [string, number][] = [
  ["Tu Año Personal 2027 a fondo", 0],
  ["Amor, trabajo, dinero y mundo interior", 0],
  ["Tu gran reto + afirmación del año", 0],
  ["Panel mes a mes con tus metas", 1],
  ["Tus 11 Días de Oro", 1],
  ["Bonus: Mapa de las 7 Esferas", 1],
  ["Compatibilidad 2027 sin límite", 2],
  ["Tu ciclo de 9 años (2026–2034)", 2],
];

function Compare({ onBuy, ready }: { onBuy: (t: TierInfo) => void; ready: boolean }) {
  return (
    <section className="mt-12">
      <p className="label text-center">Compara</p>
      <h2 className="display mt-2 text-center text-3xl">¿Qué incluye cada plan?</h2>
      <div className="card mt-6 overflow-hidden p-0">
        <table className="w-full table-fixed text-sm">
          <thead>
            <tr className="border-b border-line">
              <th className="w-[38%] p-2 text-left font-normal text-muted" />
              {TIERS.map((t, i) => (
                <th key={t.key} className={`px-1 py-3 text-center ${i === 1 ? "bg-gold/10" : ""}`}>
                  <span className="display block text-base leading-tight">{t.name}</span>
                  <span className="display text-xl text-gold-2">€{t.price}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, from]) => (
              <tr key={label} className="border-b border-line/60 last:border-0">
                <td className="p-2 pl-3 text-[12.5px] leading-snug">{label}</td>
                {TIERS.map((t, i) => (
                  <td key={t.key} className={`px-1 py-2 text-center ${i === 1 ? "bg-gold/10" : ""}`}>
                    {i >= from ? <span className="text-gold-2">✦</span> : <span className="text-muted/40">—</span>}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <td />
              {TIERS.map((t, i) => (
                <td key={t.key} className={`px-1 py-2 text-center ${i === 1 ? "bg-gold/10" : ""}`}>
                  <button onClick={() => onBuy(t)} className={`w-full rounded-full px-1 py-2 text-[11px] font-semibold ${i === 1 ? "bg-gold text-night" : "text-gold-2 ring-1 ring-gold/50"}`}>
                    {ready ? "Elegir" : "Calcular"}
                  </button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
