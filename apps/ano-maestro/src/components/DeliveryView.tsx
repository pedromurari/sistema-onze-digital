"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { personalYear } from "@/lib/numerology";
import { coupleNumber, lifePath, nameNumbers } from "@/lib/life";
import { VIDA, type Aspect } from "@/lib/vida";
import { UPSELLS, type UpsellKey } from "@/lib/upsells";
import { trackPurchase } from "@/lib/track";
import PrintButton from "@/components/PrintButton";
import Imprint from "@/components/Imprint";

const parseDate = (v: string) => {
  const [y, m, d] = v.split("-").map(Number);
  return { year: y, month: m, day: d };
};

export default function DeliveryView({ kind }: { kind: UpsellKey }) {
  const q = useSearchParams();
  const c = new URLSearchParams(q.get("custom") ?? "");
  const u = UPSELLS[kind];
  const [name, setName] = useState((q.get("n") ?? c.get("n") ?? "").slice(0, 60));
  const [birth, setBirth] = useState("");
  const [partner, setPartner] = useState("");
  const [partnerName, setPartnerName] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    trackPurchase(u.value, q.get("order_id") ?? undefined, kind);
  }, [q, u.value, kind]);

  const ok = kind === "pareja" ? !!birth && !!partner : !!birth && name.trim().length > 1;

  return (
    <main lang="es" className="mx-auto max-w-2xl px-5 py-10">
      <header className="text-center">
        <p className="label">Año Maestro 2027</p>
        <h1 className="display mt-3 text-4xl">{u.deliveryTitle}</h1>
      </header>

      {!done && (
        <form
          className="no-print card mx-auto mt-8 max-w-md space-y-4 p-6"
          onSubmit={(e) => { e.preventDefault(); if (ok) setDone(true); }}
        >
          <label className="block text-sm">
            {kind === "pareja" ? "Tu nombre" : "Tu nombre completo (como en tu partida de nacimiento)"}
            <input className="field mt-1" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="block text-sm">
            Tu fecha de nacimiento
            <input type="date" className="field mt-1" value={birth} onChange={(e) => setBirth(e.target.value)} />
          </label>
          {kind === "pareja" && (
            <>
              <label className="block text-sm">
                Nombre de la otra persona
                <input className="field mt-1" value={partnerName} onChange={(e) => setPartnerName(e.target.value)} />
              </label>
              <label className="block text-sm">
                Su fecha de nacimiento
                <input type="date" className="field mt-1" value={partner} onChange={(e) => setPartner(e.target.value)} />
              </label>
            </>
          )}
          <button className="btn w-full" disabled={!ok}>Ver mi lectura</button>
        </form>
      )}

      {done && kind === "pareja" && <Couple a={parseDate(birth)} b={parseDate(partner)} names={[name || "Tú", partnerName || "tu pareja"]} />}
      {done && kind !== "pareja" && <Life name={name} birth={parseDate(birth)} full={kind === "mapa-de-vida"} />}

      {done && <div className="no-print mt-8 text-center"><PrintButton label="Guardar en PDF" /></div>}
      <p className="mt-12 text-center text-xs text-muted">Contenido de autoconocimiento y entretenimiento. No sustituye asesoramiento profesional.</p>
      <p className="mt-2 text-center text-xs text-muted">El cobro lo realiza Digistore24.com · The debit will be performed by Digistore24.com</p>
      <Imprint />
    </main>
  );
}

type D = { day: number; month: number; year: number };

function Couple({ a, b, names }: { a: D; b: D; names: [string, string] }) {
  const pa = personalYear(a).number;
  const pb = personalYear(b).number;
  const n = coupleNumber(pa, pb);
  const t = VIDA.couple[String(n)];
  return (
    <section className="rise mt-10 space-y-4">
      <p className="text-center text-muted">{names[0]} · Año {pa} &nbsp;✦&nbsp; {names[1]} · Año {pb}</p>
      <p className="display text-center text-8xl leading-none text-gold-2">{n}</p>
      <h2 className="display text-center text-3xl">{t.name}</h2>
      <p className="text-lg leading-relaxed">{t.text}</p>
      <article className="card p-5"><p className="label">Vuestra fuerza</p><p className="mt-2">{t.strength}</p></article>
      <article className="card p-5"><p className="label">A vigilar</p><p className="mt-2">{t.watch}</p></article>
      <article className="card border-gold/40 p-5"><p className="label">Vuestro ritual 2027</p><p className="mt-2">{t.ritual}</p></article>
    </section>
  );
}

function Life({ name, birth, full }: { name: string; birth: D; full: boolean }) {
  const nn = nameNumbers(name);
  type Row = [Aspect, number, "path" | "essence" | "soul" | "outer"];
  const extra: Row[] = full ? [["soul", nn.soul, "soul"], ["personality", nn.personality, "outer"]] : [];
  const rows: Row[] = [
    ["lifePath", lifePath(birth.day, birth.month, birth.year), "path"],
    ["expression", nn.expression, "essence"],
    ...extra,
  ];
  const main = VIDA.numbers[String(rows[0][1])];
  return (
    <section className="rise mt-10 space-y-6">
      {rows.map(([aspect, num, field]) => {
        const t = VIDA.numbers[String(num)];
        const a = VIDA.aspects[aspect];
        return (
          <article key={aspect} className="card p-6">
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="display text-2xl">{a.title}</h2>
              <span className="display text-5xl text-gold-2">{num}</span>
            </div>
            <p className="text-sm text-muted">{t.name} · {t.keyword}</p>
            <p className="mt-3 text-sm italic text-muted">{a.intro}</p>
            <p className="mt-3 leading-relaxed">{t[field]}</p>
            {aspect === "lifePath" && (
              <>
                <p className="mt-3 leading-relaxed">{t.essence}</p>
                <p className="label mt-4">Tus dones</p>
                <ul className="mt-1 space-y-1">{t.gifts.map((g) => <li key={g}>✦ {g}</li>)}</ul>
                <p className="label mt-4">Tu sombra</p>
                <p className="mt-1">{t.shadow}</p>
              </>
            )}
          </article>
        );
      })}
      <article className="card p-6"><p className="label">Amor</p><p className="mt-2">{main.love}</p></article>
      <article className="card p-6"><p className="label">Trabajo</p><p className="mt-2">{main.work}</p></article>
    </section>
  );
}
