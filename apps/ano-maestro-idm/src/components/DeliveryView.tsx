"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { personalYear } from "@/lib/numerology";
import { coupleNumber } from "@/lib/life";
import { esferas, ESENCIALES } from "@/lib/esferas";
import EsferaCard from "@/components/EsferaCard";
import { VIDA } from "@/lib/vida";
import { UPSELLS, type UpsellKey } from "@/lib/upsells";
import PrintButton from "@/components/PrintButton";
import Imprint from "@/components/Imprint";

const parseDate = (v: string) => {
  const [y, m, d] = v.split("-").map(Number);
  return { year: y, month: m, day: d };
};

type Kind = UpsellKey | "bonus";
const EXTRA: Record<string, { deliveryTitle: string; value: number }> = {
  bonus: { deliveryTitle: "Bônus: seu Mapa das 7 Esferas", value: 0 },
};

export default function DeliveryView({ kind }: { kind: Kind }) {
  const q = useSearchParams();
  const c = new URLSearchParams(q.get("custom") ?? "");
  const u = EXTRA[kind] ?? UPSELLS[kind as UpsellKey];
  const [name, setName] = useState((q.get("n") ?? c.get("n") ?? "").slice(0, 60));
  const [birth, setBirth] = useState("");
  const [partner, setPartner] = useState("");
  const [partnerName, setPartnerName] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    const [d, m] = (q.get("d") ?? c.get("d") ?? "").split("-");
    const y = q.get("y") ?? c.get("y");
    if (d && m && y) setBirth(`${y}-${m}-${d}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const couple = kind === "pareja";
  const ok = couple ? !!birth && !!partner : !!birth && name.trim().length > 1;

  return (
    <main lang="pt-BR" className="mx-auto max-w-2xl px-5 py-10">
      <header className="text-center">
        <p className="label">Instituto Despertamente · Mapa 2027</p>
        <h1 className="display mt-3 text-4xl">{u.deliveryTitle}</h1>
      </header>

      {!done && (
        <form
          className="no-print card mx-auto mt-8 max-w-md space-y-4 p-6"
          onSubmit={(e) => { e.preventDefault(); if (ok) setDone(true); }}
        >
          <label className="block text-sm">
            {couple ? "Seu nome" : "Seu nome completo de nascimento (como aparece na sua certidão de nascimento)"}
            <input className="field mt-1" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <label className="block text-sm">
            Sua data de nascimento
            <input type="date" className="field mt-1" value={birth} onChange={(e) => setBirth(e.target.value)} />
          </label>
          {couple && (
            <>
              <label className="block text-sm">
                Nome da outra pessoa
                <input className="field mt-1" value={partnerName} onChange={(e) => setPartnerName(e.target.value)} />
              </label>
              <label className="block text-sm">
                Data de nascimento da outra pessoa
                <input type="date" className="field mt-1" value={partner} onChange={(e) => setPartner(e.target.value)} />
              </label>
            </>
          )}
          <button className="btn w-full" disabled={!ok}>Ver minha leitura</button>
        </form>
      )}

      {done && couple && <Couple a={parseDate(birth)} b={parseDate(partner)} names={[name || "Você", partnerName || "seu par"]} />}
      {done && !couple && <Life name={name} birth={parseDate(birth)} full={kind !== "mapa-de-vida-esencial"} />}

      {done && <div className="no-print mt-8 text-center"><PrintButton label="Salvar em PDF" /></div>}
      <p className="mt-12 text-center text-xs text-muted">Conteúdo de autoconhecimento e entretenimento. Não substitui orientação profissional.</p>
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
      <p className="text-center text-muted">{names[0]} · Ano {pa} &nbsp;✦&nbsp; {names[1]} · Ano {pb}</p>
      <p className="display text-center text-8xl leading-none text-gold-2">{n}</p>
      <h2 className="display text-center text-3xl">{t.name}</h2>
      <p className="text-lg leading-relaxed">{t.text}</p>
      <article className="card p-5"><p className="label">A força de vocês</p><p className="mt-2">{t.strength}</p></article>
      <article className="card p-5"><p className="label">Atenção</p><p className="mt-2">{t.watch}</p></article>
      <article className="card border-gold/40 p-5"><p className="label">O ritual de vocês em 2027</p><p className="mt-2">{t.ritual}</p></article>
    </section>
  );
}

function Life({ name, birth, full }: { name: string; birth: D; full: boolean }) {
  const all = esferas(name, birth);
  const list = full ? all : all.filter((e) => ESENCIALES.includes(e.key));
  return (
    <section className="rise mt-10 space-y-6">
      <p className="text-center text-sm text-muted">
        {name} · {String(birth.day).padStart(2, "0")}/{String(birth.month).padStart(2, "0")}/{birth.year} ·{" "}
        {full ? "Mapa completo · 7 Esferas NPS" : "Mapa essencial · 3 Esferas NPS"}
      </p>
      <div className="grid grid-cols-4 gap-2 text-center sm:grid-cols-7">
        {list.map((e) => (
          <div key={e.key} className="card px-1 py-3">
            <p className="display text-3xl text-gold-2">{e.n}</p>
            <p className="text-[10px] uppercase tracking-wider text-muted">{e.title.replace(/^Esfera (da |do |del |de la )/, "")}</p>
          </div>
        ))}
      </div>
      {list.map((e) => <EsferaCard key={e.key} e={e} />)}
      <p className="text-center text-xs text-muted">Método NPS · Numerologia Pitagórica Sistêmica</p>
    </section>
  );
}
