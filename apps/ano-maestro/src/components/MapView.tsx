"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { trackPurchase } from "@/lib/track";
import { COPY, MONTHS, type Lang } from "@/lib/copy";
import { readingFor } from "@/lib/content";
import { isValidBirth, personalMonths, personalYear } from "@/lib/numerology";
import PrintButton from "@/components/PrintButton";
import { ESF } from "@/lib/esferas";
import Imprint from "@/components/Imprint";
import Link from "next/link";

export default function MapView({ lang }: { lang: Lang }) {
  const q = useSearchParams();
  useEffect(() => { trackPurchase(17, q.get("order_id") ?? undefined, "mapa"); }, [q]);
  // Digistore24 devolve no thank-you URL o "custom" que o funil mandou (n, d, f).
  const c = new URLSearchParams(q.get("custom") ?? "");
  const pick = (k: string) => q.get(k) ?? c.get(k) ?? undefined;
  const sp = { n: pick("n"), d: pick("d"), demo: q.get("demo") ?? undefined };
  const t = COPY[lang];
  const r = readingFor(lang);

  const [day, month] = (sp.d ?? "").split("-").map(Number);
  const birth = { day: day || 1, month: month || 1 };
  if (!isValidBirth(birth)) return null;
  const name = (sp.n ?? "").slice(0, 40) || (lang === "es" ? "ti" : "You");

  const py = personalYear(birth);
  const y = r.years[String(py.number)];
  const months = personalMonths(birth);

  return (
    <main lang={lang} className="mx-auto max-w-2xl px-5 py-10">
      {sp.demo && <p className="no-print card mb-8 border-gold/40 px-4 py-3 text-center text-sm text-gold-2">{t.map.demo}</p>}

      <header className="text-center">
        <p className="label">{t.brand} · 2027</p>
        <h1 className="display mt-3 text-4xl">{t.map.title(name)}</h1>
        <p className="display mt-6 text-8xl leading-none text-gold-2">{py.number}</p>
        <p className="display text-3xl">{y.name}</p>
        <p className="mt-1 text-sm uppercase tracking-[0.2em] text-muted">{y.keyword}</p>
        <div className="no-print mt-6"><PrintButton label={t.map.print} /></div>
        {lang === "es" && (
          <Link href={`/es/mapa/esferas/?n=${encodeURIComponent(sp.n ?? "")}&d=${sp.d ?? ""}`} className="no-print card mt-6 block px-4 py-3 text-sm text-gold-2">
            🎁 Tu bonus incluido: abre tu Mapa de las 7 Esferas →
          </Link>
        )}
      </header>

      <section className="mt-10 space-y-4 leading-relaxed">
        <h2 className="display text-2xl">{r.universal.title}</h2>
        <p className="text-muted">{r.universal.text}</p>
        <p className="text-lg">{y.summary}</p>
      </section>

      <section className="card mt-10 p-6">
        <p className="label">Lectura NPS · {ESF.titulos[String(py.number)]}</p>
        <h2 className="display mt-1 text-2xl">{ESF.ano[String(py.number)].nome}</h2>
        <div className="reading mt-4" dangerouslySetInnerHTML={{ __html: ESF.leituras[String(py.number)].ano }} />
        <p className="mt-4 text-sm text-muted">Tu año personal cambia el día de tu cumpleaños: hasta entonces aún vives la energía de 2026. Por eso tus meses están calculados con esa regla.</p>
      </section>

      <section className="mt-10 grid gap-4">
        {(["love", "work", "inner"] as const).map((k) => (
          <article key={k} className="card p-5">
            <p className="label">{t.map[k]}</p>
            <p className="mt-2 leading-relaxed">{y[k]}</p>
          </article>
        ))}
        <article className="card p-5">
          <p className="label">{t.map.challenge}</p>
          <p className="mt-2 leading-relaxed">{y.challenge}</p>
          <p className="label mt-5">{t.map.advice}</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5">
            {y.advice.map((a) => <li key={a}>{a}</li>)}
          </ol>
        </article>
        <article className="card border-gold/40 p-5 text-center">
          <p className="label">{t.map.affirmation}</p>
          <p className="display mt-2 text-2xl italic">“{y.affirmation}”</p>
        </article>
      </section>

      <section className="mt-12">
        <h2 className="display text-3xl">{t.map.months}</h2>
        <div className="mt-4 grid gap-4">
          {months.map((m, i) => {
            const mt = r.months[String(m)];
            return (
              <article key={i} className="card p-5">
                <div className="flex items-baseline justify-between">
                  <h3 className="display text-2xl">{MONTHS[lang][i]}</h3>
                  <span className="display text-3xl text-gold-2">{m}</span>
                </div>
                <p className="text-sm text-muted">{mt.name} · {mt.keyword}</p>
                <p className="mt-3 leading-relaxed">{mt.text}</p>
                <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
                  <div>
                    <p className="label">{t.map.do}</p>
                    <ul className="mt-1 space-y-1">{mt.do.map((x) => <li key={x}>✦ {x}</li>)}</ul>
                  </div>
                  <div>
                    <p className="label">{t.map.avoid}</p>
                    <ul className="mt-1 space-y-1">{mt.avoid.map((x) => <li key={x}>– {x}</li>)}</ul>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <p className="mt-12 text-center text-xs text-muted">{t.legal}</p>
      <p className="mt-2 text-center text-xs text-muted">El cobro lo realiza Digistore24.com · The debit will be performed by Digistore24.com</p>
      <Imprint />
    </main>
  );
}
