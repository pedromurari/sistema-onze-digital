"use client";

import { useEffect, useMemo, useState } from "react";
import type { Copy, Lang } from "@/lib/copy";
import { COPY, MONTHS, PRICE } from "@/lib/copy";
import Imprint from "@/components/Imprint";
import { trackCheckout, trackLead } from "@/lib/track";
import { isValidBirth, personalMonths, personalYear } from "@/lib/numerology";

export type Teaser = {
  years: Record<string, { name: string; keyword: string; teaser: string }>;
  months: Record<string, { name: string; keyword: string; text: string; do?: string; avoid?: string }>;
  universal: { title: string; text: string };
};

type Focus = "love" | "work" | "inner" | "all";
type Step = "hero" | "name" | "birth" | "focus" | "calc" | "reveal";

export default function Funnel({
  lang,
  teaser,
  checkoutUrl,
}: {
  lang: Lang;
  teaser: Teaser;
  checkoutUrl?: string;
}) {
  const t = COPY[lang];
  const [step, setStep] = useState<Step>("hero");
  const [name, setName] = useState("");
  const [day, setDay] = useState("");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [focus, setFocus] = useState<Focus | null>(null);
  const [calcLine, setCalcLine] = useState(0);

  const birth = { day: Number(day), month: Number(month), year: year ? Number(year) : undefined };
  const birthOk = day !== "" && month !== "" && isValidBirth(birth);
  const py = useMemo(() => (birthOk ? personalYear(birth) : null), [birthOk, day, month]); // eslint-disable-line react-hooks/exhaustive-deps
  const months = py && birthOk ? personalMonths({ day: Number(day), month: Number(month) }) : [];

  useEffect(() => {
    if (step !== "calc") return;
    const timers = t.calculating.map((_, i) => setTimeout(() => setCalcLine(i + 1), 850 * (i + 1)));
    const done = setTimeout(() => { setStep("reveal"); trackLead(); }, 850 * (t.calculating.length + 1));
    return () => [...timers, done].forEach(clearTimeout);
  }, [step, t.calculating]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  const firstName = name.trim().split(/\s+/)[0] || "";
  const params = new URLSearchParams({
    n: firstName,
    d: `${String(birth.day).padStart(2, "0")}-${String(birth.month).padStart(2, "0")}`,
    f: focus ?? "all",
  });
  const buyHref = checkoutUrl
    ? `${checkoutUrl}${checkoutUrl.includes("?") ? "&" : "?"}custom=${encodeURIComponent(params.toString())}`
    : `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/mapa/?${params.toString()}&demo=1`;

  const progress = { hero: 0, name: 1, birth: 2, focus: 3, calc: 4, reveal: 4 }[step];

  return (
    <main className="stars relative mx-auto flex min-h-dvh max-w-xl flex-col px-5 pb-16 pt-6">
      <header className="flex items-center justify-between">
        <span className="display text-xl italic text-gold-2">{t.brand}</span>
      </header>

      {step !== "hero" && step !== "reveal" && (
        <div className="mt-6 h-1 w-full overflow-hidden rounded-full bg-line">
          <div className="h-full bg-gold transition-all duration-500" style={{ width: `${(progress / 4) * 100}%` }} />
        </div>
      )}

      {step === "hero" && (
        <section className="rise flex flex-1 flex-col justify-center py-10 text-center">
          <p className="label">{t.hero.eyebrow}</p>
          <div className="relative mx-auto my-8 grid size-48 place-items-center">
            <div className="orbit absolute inset-0 rounded-full border border-dashed border-gold/40" />
            <div className="absolute inset-4 rounded-full border border-gold/20" />
            <span className="display text-8xl text-gold-2">11</span>
          </div>
          <h1 className="display text-5xl leading-tight sm:text-6xl">{t.hero.title}</h1>
          <p className="mx-auto mt-4 max-w-md text-lg text-muted">{t.hero.lead}</p>
          <div className="mt-8">
            <button className="btn" onClick={() => setStep("name")}>{t.hero.cta}</button>
            <p className="mt-3 text-xs text-muted">{t.hero.note}</p>
          </div>
        </section>
      )}

      {step === "hero" && <About t={t} onStart={() => { setStep("name"); window.scrollTo(0, 0); }} />}

      {step === "name" && (
        <Question title={t.steps.name.q} hint={t.steps.name.hint}>
          <input
            autoFocus
            className="field"
            placeholder={t.steps.name.placeholder}
            value={name}
            maxLength={40}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && firstName && setStep("birth")}
          />
          <Nav t={t} onBack={() => setStep("hero")} onNext={() => setStep("birth")} canNext={!!firstName} />
        </Question>
      )}

      {step === "birth" && (
        <Question title={t.steps.birth.q} hint={t.steps.birth.hint}>
          <div className="grid grid-cols-[1fr_2fr] gap-3">
            <select className="field" value={day} onChange={(e) => setDay(e.target.value)} aria-label={t.steps.birth.day}>
              <option value="">{t.steps.birth.day}</option>
              {Array.from({ length: 31 }, (_, i) => (
                <option key={i} value={i + 1}>{i + 1}</option>
              ))}
            </select>
            <select className="field" value={month} onChange={(e) => setMonth(e.target.value)} aria-label={t.steps.birth.month}>
              <option value="">{t.steps.birth.month}</option>
              {MONTHS[lang].map((m, i) => (
                <option key={m} value={i + 1}>{m}</option>
              ))}
            </select>
          </div>
          <input
            className="field mt-3"
            inputMode="numeric"
            placeholder={t.steps.birth.year}
            value={year}
            maxLength={4}
            onChange={(e) => setYear(e.target.value.replace(/\D/g, ""))}
          />
          {day && month && !birthOk && <p className="mt-2 text-sm text-red-300">{t.steps.invalid}</p>}
          <Nav t={t} onBack={() => setStep("name")} onNext={() => setStep("focus")} canNext={birthOk} />
        </Question>
      )}

      {step === "focus" && (
        <Question title={t.steps.focus.q}>
          <div className="grid gap-3">
            {(Object.keys(t.steps.focus.options) as Focus[]).map((k) => (
              <button
                key={k}
                onClick={() => {
                  setFocus(k);
                  setCalcLine(0);
                  setStep("calc");
                }}
                className={`card px-5 py-4 text-left transition hover:border-gold ${focus === k ? "border-gold" : ""}`}
              >
                {t.steps.focus.options[k]}
              </button>
            ))}
          </div>
          <button className="btn-ghost mt-6" onClick={() => setStep("birth")}>← {t.steps.back}</button>
        </Question>
      )}

      {step === "calc" && (
        <section className="flex flex-1 flex-col items-center justify-center text-center">
          <div className="relative grid size-40 place-items-center">
            <div className="orbit absolute inset-0 rounded-full border-2 border-dashed border-gold/60" />
            <span className="display text-6xl text-gold-2">{calcLine >= 3 ? "11" : "·"}</span>
          </div>
          <ul className="mt-10 space-y-2 text-muted">
            {t.calculating.map((line, i) => (
              <li key={line} className={`transition-opacity duration-500 ${i < calcLine ? "opacity-100" : "opacity-0"}`}>
                ✓ {line}
              </li>
            ))}
          </ul>
        </section>
      )}

      {step === "reveal" && py && (
        <Reveal lang={lang} t={t} teaser={teaser} firstName={firstName} py={py} months={months} buyHref={buyHref} />
      )}
    </main>
  );
}

function Question({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rise flex flex-1 flex-col justify-center py-10">
      <h2 className="display text-4xl leading-tight">{title}</h2>
      {hint && <p className="mb-6 mt-2 text-muted">{hint}</p>}
      {!hint && <div className="mb-6" />}
      {children}
    </section>
  );
}

function Nav({ t, onBack, onNext, canNext }: { t: Copy; onBack: () => void; onNext: () => void; canNext: boolean }) {
  return (
    <div className="mt-8 flex items-center justify-between">
      <button className="btn-ghost" onClick={onBack}>← {t.steps.back}</button>
      <button className="btn" disabled={!canNext} onClick={onNext}>{t.steps.next}</button>
    </div>
  );
}

function Reveal({
  lang,
  t,
  teaser,
  firstName,
  py,
  months,
  buyHref,
}: {
  lang: Lang;
  t: Copy;
  teaser: Teaser;
  firstName: string;
  py: { number: number };
  months: number[];
  buyHref: string;
}) {
  const year = teaser.years[String(py.number)];
  const jan = teaser.months[String(months[0])];

  return (
    <section className="rise py-10">
      <p className="text-center text-muted">{t.reveal.hello(firstName)}</p>
      <div className="mt-4 text-center">
        <p className="label">{t.reveal.year}</p>
        <p className="display text-[9rem] leading-none text-gold-2">{py.number}</p>
        <h1 className="display text-4xl">{year.name}</h1>
        <p className="mt-1 text-sm uppercase tracking-[0.2em] text-muted">{year.keyword} · {t.reveal.universal}</p>
      </div>


      <p className="mt-8 text-lg leading-relaxed">{year.teaser}</p>

      <div className="mt-10">
        <p className="label">{t.reveal.freeMonth}</p>
        <article className="card mt-3 border-gold/40 p-5">
          <div className="flex items-baseline justify-between">
            <h3 className="display text-2xl">{MONTHS[lang][0]}</h3>
            <span className="display text-3xl text-gold-2">{months[0]}</span>
          </div>
          <p className="mt-1 text-sm text-muted">{jan.name}</p>
          <p className="mt-3 leading-relaxed">{jan.text}</p>
        </article>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-2 sm:grid-cols-4">
        {months.slice(1).map((m, i) => (
          <div key={i} className="card relative overflow-hidden p-3 text-center">
            <p className="text-xs text-muted">{MONTHS[lang][i + 1].slice(0, 3)}</p>
            <p className="display mt-1 text-2xl text-gold-2/80">{m}</p>
            <p className="mt-1 text-[10px] uppercase tracking-widest text-muted">🔒 {t.reveal.locked}</p>
          </div>
        ))}
      </div>
      <p className="mt-3 text-center text-sm text-muted">{t.reveal.lockedHint}</p>

      <Offer t={t} buyHref={buyHref} />
      <div className="mt-12"><Sales t={t} /></div>
      <Offer t={t} buyHref={buyHref} />
      <Faq t={t} />
      <p className="mt-10 text-center text-xs leading-relaxed text-muted">{t.legal}</p>
      <Imprint />
    </section>
  );
}

function Offer({ t, buyHref }: { t: Copy; buyHref: string }) {
  return (
    <div className="card mt-12 border-gold/50 p-6">
      <p className="label">{t.offer.title}</p>
      <p className="mt-2 text-lg">{t.offer.lead}</p>
      <ul className="mt-5 space-y-3">
        {t.offer.items.map((item) => (
          <li key={item} className="flex gap-3">
            <span className="text-gold">✦</span>
            <span>{item}</span>
          </li>
        ))}
      </ul>
      <div className="mt-6 flex items-baseline gap-3">
        <span className="display text-5xl text-gold-2">{PRICE.now}</span>
      </div>
      <a href={buyHref} onClick={() => trackCheckout(19)} className="btn mt-5 w-full">{t.offer.cta}</a>
      <p className="mt-3 text-center text-xs text-muted">{t.offer.secure}</p>
      <p className="mt-4 border-t border-line pt-4 text-sm text-muted">{t.offer.guarantee}</p>
    </div>
  );
}

function Faq({ t }: { t: Copy }) {
  return (
    <div className="mt-12">
      <h2 className="display text-3xl">{t.faq.title}</h2>
      <div className="mt-4 divide-y divide-line border-y border-line">
        {t.faq.items.map(([q, a]) => (
          <details key={q} className="py-4">
            <summary className="cursor-pointer font-medium">{q}</summary>
            <p className="mt-2 text-muted">{a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

function Sales({ t }: { t: Copy }) {
  const s = t.sales;
  return (
    <div className="space-y-10">
      <div>
        <h2 className="display text-3xl">{s.painTitle}</h2>
        <div className="mt-3 space-y-3 text-muted">{s.pain.map((p) => <p key={p}>{p}</p>)}</div>
      </div>
      <div className="card p-6">
        <h2 className="display text-3xl">{s.mechTitle}</h2>
        <p className="mt-3 text-muted">{s.mech}</p>
      </div>
      <div>
        <h2 className="display text-3xl">{s.forTitle}</h2>
        <ul className="mt-3 space-y-2">{s.forItems.map((i) => <li key={i} className="flex gap-3"><span className="text-gold">✦</span><span>{i}</span></li>)}</ul>
        <p className="mt-4 text-sm text-muted">{s.notFor}</p>
      </div>
      <div className="card p-6">
        <p className="label">{s.authorTitle}</p>
        <p className="mt-2">{s.author}</p>
      </div>
    </div>
  );
}

/** Conteúdo visível para revisão de anúncios Google/Meta: o que é, o que inclui, preço, FAQ, empresa. */
function About({ t, onStart }: { t: Copy; onStart: () => void }) {
  return (
    <section className="mt-4 space-y-10">
      <Sales t={t} />
      <div className="card border-gold/50 p-6">
        <p className="label">{t.offer.title}</p>
        <ul className="mt-4 space-y-3">
          {t.offer.items.map((item) => (
            <li key={item} className="flex gap-3"><span className="text-gold">✦</span><span>{item}</span></li>
          ))}
        </ul>
        <p className="mt-5 text-muted">Preço: <span className="display text-3xl text-gold-2">{PRICE.now}</span> · {t.offer.secure}</p>
        <p className="mt-2 text-sm text-muted">Primeiro você calcula grátis o seu número e vê o seu primeiro mês. Só paga se quiser o Mapa completo.</p>
        <button className="btn mt-5 w-full" onClick={onStart}>{t.hero.cta}</button>
        <p className="mt-4 border-t border-line pt-4 text-sm text-muted">{t.offer.guarantee}</p>
      </div>
      <Faq t={t} />
      <p className="text-center text-xs leading-relaxed text-muted">{t.legal}</p>
      <Imprint />
    </section>
  );
}
