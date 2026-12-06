"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { trackPurchase } from "@/lib/track";
import { MONTHS } from "@/lib/copy";
import { readingFor } from "@/lib/content";
import { goldenDates, isValidBirth, personalMonths, personalYear } from "@/lib/numerology";
import { coupleNumber } from "@/lib/life";
import { VIDA } from "@/lib/vida";
import { ESF } from "@/lib/esferas";
import { has, TIERS, tierOf, type Tier } from "@/lib/offer";
import PrintButton from "@/components/PrintButton";
import Imprint from "@/components/Imprint";

const M = MONTHS.es;
const GOLD: Record<number, string> = { 1: "Empezar, lanzar, dar el primer paso", 8: "Firmar, negociar, cobrar lo justo" };

type MonthState = { goals: string[]; done: boolean[]; note: string; mood: number };
type Saved = { months: Record<number, MonthState>; people: { name: string; date: string }[] };
const emptyMonth = (): MonthState => ({ goals: ["", "", ""], done: [false, false, false], note: "", mood: 0 });

type TabKey = "ano" | "meses" | "oro" | "esferas" | "rel" | "ciclo";
const TABS: { key: TabKey; label: string; need: Tier }[] = [
  { key: "ano", label: "Mi año", need: "e" },
  { key: "meses", label: "Mes a mes", need: "c" },
  { key: "oro", label: "Días de Oro", need: "c" },
  { key: "esferas", label: "7 Esferas", need: "c" },
  { key: "rel", label: "Relaciones", need: "p" },
  { key: "ciclo", label: "9 años", need: "p" },
];

export default function Panel() {
  const q = useSearchParams();
  const c = new URLSearchParams(q.get("custom") ?? "");
  const pick = (k: string) => q.get(k) ?? c.get(k) ?? "";
  const tier = tierOf(pick("t"), q.get("payplan_id"));
  const demo = !!q.get("demo");
  const [dd, mm] = pick("d").split("-").map(Number);
  const yy = Number(pick("y")) || undefined;
  const name = pick("n").slice(0, 40);
  const birth = { day: dd || 0, month: mm || 0 };
  const valid = isValidBirth(birth);

  useEffect(() => {
    const price = TIERS.find((t) => t.key === tier)?.price ?? 19;
    trackPurchase(price, q.get("order_id") ?? undefined, "mapa");
  }, [q, tier]);

  if (!valid) return <BirthGate />;
  return <Dashboard name={name || "ti"} birth={birth} year={yy} tier={tier} demo={demo} rawN={pick("n")} rawD={pick("d")} from={q.get("de")?.slice(0, 30) ?? ""} />;
}

/** Fallback when the link lost the birth date: ask it again and reload with it. */
function BirthGate() {
  const [d, setD] = useState("");
  const [m, setM] = useState("");
  const q = useSearchParams();
  return (
    <main className="mx-auto max-w-md px-5 py-16 text-center">
      <p className="label">Año Maestro 2027</p>
      <h1 className="display mt-3 text-4xl">Abre tu panel 2027</h1>
      <p className="mt-2 text-muted">Confirma tu fecha de nacimiento para cargar tu Mapa.</p>
      <div className="mt-6 grid grid-cols-2 gap-2">
        <select className="field" value={d} onChange={(e) => setD(e.target.value)}>
          <option value="">Día</option>
          {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
        </select>
        <select className="field" value={m} onChange={(e) => setM(e.target.value)}>
          <option value="">Mes</option>
          {M.map((x, i) => <option key={x} value={i + 1}>{x}</option>)}
        </select>
      </div>
      <button
        className="btn mt-5 w-full"
        disabled={!d || !m || !isValidBirth({ day: Number(d), month: Number(m) })}
        onClick={() => {
          const p = new URLSearchParams(q.toString());
          p.set("d", `${d.padStart(2, "0")}-${m.padStart(2, "0")}`);
          window.location.search = p.toString();
        }}
      >
        Abrir mi panel
      </button>
    </main>
  );
}

function Dashboard({ name, birth, year, tier, demo, rawN, rawD, from }: {
  name: string; birth: { day: number; month: number }; year?: number; tier: Tier; demo: boolean; rawN: string; rawD: string; from: string;
}) {
  const r = readingFor("es");
  const py = personalYear(birth).number;
  const y = r.years[String(py)];
  const months = useMemo(() => personalMonths(birth), [birth.day, birth.month]); // eslint-disable-line react-hooks/exhaustive-deps
  const gold = useMemo(() => goldenDates(birth), [birth.day, birth.month]); // eslint-disable-line react-hooks/exhaustive-deps
  const tabs = TABS.filter((t) => has(tier, t.need));
  const [tab, setTab] = useState<TabKey>(has(tier, "c") ? "meses" : "ano");

  const key = `am27:${rawD}:${rawN.toLowerCase()}`;
  const [saved, setSaved] = useState<Saved>({ months: {}, people: [] });
  useEffect(() => {
    try { const s = localStorage.getItem(key); if (s) setSaved(JSON.parse(s)); } catch {}
  }, [key]);
  const save = (next: Saved) => { setSaved(next); try { localStorage.setItem(key, JSON.stringify(next)); } catch {} };

  const now = new Date();
  const curIdx = now.getFullYear() === 2027 ? now.getMonth() : 0;
  const goalsSet = Object.values(saved.months).flatMap((m) => m.goals.filter(Boolean)).length;
  const goalsDone = Object.values(saved.months).reduce((s, m) => s + m.goals.filter((g, i) => g && m.done[i]).length, 0);

  return (
    <main lang="es" className="mx-auto max-w-2xl px-4 pb-16 pt-6">
      {from && <p className="no-print card mb-6 border-gold/40 px-4 py-3 text-center text-sm text-gold-2">🎁 Un regalo de {from} para ti</p>}
      {demo && <p className="no-print card mb-6 border-gold/40 px-4 py-3 text-center text-sm text-gold-2">Vista de demostración (sin pago).</p>}

      <header className="card relative overflow-hidden p-5">
        <div className="absolute -right-10 -top-10 size-40 rounded-full bg-gold/10 blur-2xl" />
        <p className="label">Panel 2027 · {TIERS.find((t) => t.key === tier)?.name}</p>
        <div className="mt-2 flex items-center gap-4">
          <div className="relative grid size-20 shrink-0 place-items-center">
            <div className="orbit absolute inset-0 rounded-full border border-dashed border-gold/50" />
            <span className="display text-5xl text-gold-2">{py}</span>
          </div>
          <div>
            <h1 className="display text-3xl leading-tight">Hola, {name}</h1>
            <p className="text-sm text-muted">Año Personal {py} · {y.name}</p>
            <p className="text-xs text-muted">Cambia el {birth.day} de {M[birth.month - 1].toLowerCase()}</p>
          </div>
        </div>
        {has(tier, "c") && (
          <div className="mt-4">
            <div className="flex justify-between text-xs text-muted"><span>Metas cumplidas</span><span>{goalsDone}/{goalsSet || 0}</span></div>
            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line">
              <div className="h-full bg-gold transition-all" style={{ width: `${goalsSet ? (goalsDone / goalsSet) * 100 : 0}%` }} />
            </div>
          </div>
        )}
      </header>

      <nav className="no-print sticky top-0 z-10 -mx-4 mt-4 flex gap-1 overflow-x-auto bg-night/95 px-4 py-2 backdrop-blur">
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setTab(t.key)}
            className={`shrink-0 rounded-full px-4 py-2 text-sm transition ${tab === t.key ? "bg-gold font-semibold text-night" : "text-muted hover:text-paper"}`}>
            {t.label}
          </button>
        ))}
      </nav>

      <div className="mt-4">
        {tab === "ano" && <Year py={py} />}
        {tab === "meses" && <Months months={months} gold={gold} birth={birth} saved={saved} save={save} start={curIdx} />}
        {tab === "oro" && <Gold gold={gold} months={months} />}
        {tab === "esferas" && (
          <section className="card p-6 text-center">
            <p className="label">Bonus incluido</p>
            <h2 className="display mt-2 text-3xl">Tu Mapa de las 7 Esferas</h2>
            <p className="mt-2 text-muted">Alma, Imagen, Expresión, Talento Oculto, Psíquica, Destino y Año Personal, con tu nombre completo de nacimiento.</p>
            <Link className="btn mt-5" href={`/es/mapa/esferas/?n=${encodeURIComponent(rawN)}&d=${rawD}${year ? `&y=${year}` : ""}`}>Abrir mis 7 Esferas →</Link>
          </section>
        )}
        {tab === "rel" && <Relations py={py} saved={saved} save={save} />}
        {tab === "ciclo" && <Cycle birth={birth} />}
      </div>

      <div className="no-print mt-8 text-center"><PrintButton label="Guardar en PDF" /></div>
      <p className="mt-10 text-center text-xs text-muted">Tus metas y notas se guardan en este dispositivo. Guarda el email de tu pedido para volver a tu panel.</p>
      <p className="mt-2 text-center text-xs text-muted">Contenido de autoconocimiento y entretenimiento. No sustituye asesoramiento profesional.</p>
      <p className="mt-2 text-center text-xs text-muted">El cobro lo realiza Digistore24.com</p>
      <Imprint />
    </main>
  );
}

function Year({ py }: { py: number }) {
  const r = readingFor("es");
  const y = r.years[String(py)];
  return (
    <section className="space-y-4">
      <article className="card p-6">
        <p className="label">{y.keyword}</p>
        <h2 className="display mt-1 text-3xl">{y.name}</h2>
        <p className="mt-3 text-lg leading-relaxed">{y.summary}</p>
      </article>
      <article className="card p-6">
        <p className="label">Lectura NPS · {ESF.titulos[String(py)]}</p>
        <div className="reading mt-3" dangerouslySetInnerHTML={{ __html: ESF.leituras[String(py)].ano }} />
      </article>
      <div className="grid gap-4 sm:grid-cols-3">
        {([["love", "Amor"], ["work", "Trabajo y dinero"], ["inner", "Mundo interior"]] as const).map(([k, l]) => (
          <article key={k} className="card p-5"><p className="label">{l}</p><p className="mt-2 text-sm leading-relaxed">{y[k]}</p></article>
        ))}
      </div>
      <article className="card p-6">
        <p className="label">Tu reto</p>
        <p className="mt-2 leading-relaxed">{y.challenge}</p>
        <p className="label mt-5">3 consejos</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5">{y.advice.map((a) => <li key={a}>{a}</li>)}</ol>
      </article>
      <article className="card border-gold/40 p-6 text-center">
        <p className="label">Tu afirmación 2027</p>
        <p className="display mt-2 text-2xl italic">“{y.affirmation}”</p>
      </article>
      <article className="card p-6">
        <p className="label">{r.universal.title}</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">{r.universal.text}</p>
      </article>
    </section>
  );
}

function Months({ months, gold, birth, saved, save, start }: {
  months: number[]; gold: ReturnType<typeof goldenDates>; birth: { day: number; month: number };
  saved: Saved; save: (s: Saved) => void; start: number;
}) {
  const r = readingFor("es");
  const [i, setI] = useState(start);
  const mt = r.months[String(months[i])];
  const st = saved.months[i] ?? emptyMonth();
  const g = gold.filter((x) => x.month === i + 1);
  const upd = (patch: Partial<MonthState>) => save({ ...saved, months: { ...saved.months, [i]: { ...st, ...patch } } });

  return (
    <section>
      <div className="no-print grid grid-cols-6 gap-1.5">
        {months.map((m, k) => {
          const s = saved.months[k];
          const filled = s?.goals.some(Boolean);
          return (
            <button key={k} onClick={() => setI(k)}
              className={`rounded-xl border px-1 py-2 text-center transition ${k === i ? "border-gold bg-gold/15" : "border-line hover:border-gold/50"}`}>
              <p className="text-[11px] text-muted">{M[k].slice(0, 3)}</p>
              <p className="display text-xl text-gold-2">{m}</p>
              <p className="h-2 text-[8px] leading-none text-gold">{gold.some((x) => x.month === k + 1) ? "★" : ""}{filled ? "•" : ""}</p>
            </button>
          );
        })}
      </div>

      <article className="card mt-4 p-6">
        <div className="flex items-baseline justify-between">
          <h2 className="display text-4xl">{M[i]}</h2>
          <span className="display text-5xl text-gold-2">{months[i]}</span>
        </div>
        <p className="text-sm text-muted">{mt.name} · {mt.keyword}</p>
        {i + 1 === birth.month && <p className="mt-2 rounded-lg bg-gold/10 px-3 py-2 text-sm text-gold-2">✦ Tu cumpleaños: el {birth.day} empieza tu Año Personal 2027.</p>}
        <p className="mt-4 leading-relaxed">{mt.text}</p>
        <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <div className="rounded-xl border border-line p-4"><p className="label">Haz</p><ul className="mt-2 space-y-1">{mt.do.map((x) => <li key={x}>✦ {x}</li>)}</ul></div>
          <div className="rounded-xl border border-line p-4"><p className="label">Evita</p><ul className="mt-2 space-y-1">{mt.avoid.map((x) => <li key={x}>– {x}</li>)}</ul></div>
        </div>
        {g.length > 0 && (
          <div className="mt-4 rounded-xl border border-gold/40 bg-gold/5 p-4 text-sm">
            <p className="label">Días de Oro este mes</p>
            {g.map((x) => <p key={x.day} className="mt-1"><span className="display text-lg text-gold-2">{x.day} de {M[i].toLowerCase()}</span> · {GOLD[x.pDay]}</p>)}
          </div>
        )}
      </article>

      <article className="card mt-4 p-6">
        <p className="label">Mis 3 metas de {M[i].toLowerCase()}</p>
        <div className="mt-3 space-y-2">
          {[0, 1, 2].map((k) => (
            <div key={k} className="flex items-center gap-3">
              <button aria-label="Hecho" onClick={() => { const d = [...st.done]; d[k] = !d[k]; upd({ done: d }); }}
                className={`grid size-7 shrink-0 place-items-center rounded-lg border ${st.done[k] ? "border-gold bg-gold text-night" : "border-line"}`}>
                {st.done[k] ? "✓" : ""}
              </button>
              <input className={`field py-2 text-base ${st.done[k] ? "text-muted line-through" : ""}`} placeholder={`Meta ${k + 1}`} value={st.goals[k]}
                onChange={(e) => { const gs = [...st.goals]; gs[k] = e.target.value; upd({ goals: gs }); }} maxLength={120} />
            </div>
          ))}
        </div>
        <p className="label mt-6">Cómo me fue</p>
        <div className="mt-2 flex gap-2">
          {["😞", "😐", "🙂", "😊", "🤩"].map((e, k) => (
            <button key={e} onClick={() => upd({ mood: k + 1 })}
              className={`grid size-11 place-items-center rounded-xl border text-xl ${st.mood === k + 1 ? "border-gold bg-gold/15" : "border-line opacity-60"}`}>{e}</button>
          ))}
        </div>
        <textarea className="field mt-3 min-h-24 text-base" placeholder="Lo que aprendí este mes…" value={st.note} maxLength={1000}
          onChange={(e) => upd({ note: e.target.value })} />
        <p className="mt-2 text-xs text-muted">Se guarda automáticamente.</p>
      </article>

      <div className="no-print mt-4 flex justify-between">
        <button className="btn-ghost" disabled={i === 0} onClick={() => setI(i - 1)}>← {i > 0 ? M[i - 1] : ""}</button>
        <button className="btn-ghost" disabled={i === 11} onClick={() => setI(i + 1)}>{i < 11 ? M[i + 1] : ""} →</button>
      </div>
    </section>
  );
}

function Gold({ gold, months }: { gold: ReturnType<typeof goldenDates>; months: number[] }) {
  return (
    <section>
      <div className="card p-6 text-center">
        <p className="label">Tus 11 Días de Oro de 2027</p>
        <p className="mt-2 text-sm text-muted">Días en que tu número personal favorece empezar (1) o firmar y negociar (8). Úsalos para lo importante.</p>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 12 }, (_, m) => {
          const g = gold.filter((x) => x.month === m + 1).map((x) => x.day);
          const first = new Date(Date.UTC(2027, m, 1)).getUTCDay();
          const offset = (first + 6) % 7;
          const days = new Date(Date.UTC(2027, m + 1, 0)).getUTCDate();
          return (
            <div key={m} className={`card p-4 ${g.length ? "border-gold/50" : ""}`}>
              <div className="flex items-baseline justify-between"><p className="display text-xl">{M[m]}</p><span className="text-xs text-muted">Mes {months[m]}</span></div>
              <div className="mt-2 grid grid-cols-7 gap-0.5 text-center text-[11px]">
                {["L", "M", "X", "J", "V", "S", "D"].map((d) => <span key={d} className="text-muted">{d}</span>)}
                {Array.from({ length: offset }, (_, k) => <span key={`o${k}`} />)}
                {Array.from({ length: days }, (_, k) => {
                  const on = g.includes(k + 1);
                  return <span key={k} className={`rounded py-0.5 ${on ? "bg-gold font-bold text-night" : "text-paper/70"}`}>{k + 1}</span>;
                })}
              </div>
            </div>
          );
        })}
      </div>
      <ul className="card mt-4 space-y-2 p-5 text-sm">
        {gold.map((x) => (
          <li key={`${x.month}-${x.day}`} className="flex gap-3">
            <span className="display w-24 shrink-0 text-lg text-gold-2">{x.day} {M[x.month - 1].slice(0, 3).toLowerCase()}</span>
            <span>{GOLD[x.pDay]}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Relations({ py, saved, save }: { py: number; saved: Saved; save: (s: Saved) => void }) {
  const [n, setN] = useState("");
  const [d, setD] = useState("");
  const add = () => { if (!n.trim() || !d) return; save({ ...saved, people: [...saved.people, { name: n.trim().slice(0, 40), date: d }] }); setN(""); setD(""); };
  return (
    <section className="space-y-4">
      <div className="card p-6">
        <p className="label">Compatibilidad 2027</p>
        <p className="mt-2 text-sm text-muted">Añade a tu pareja, tus hijos o tus amigos y descubre cómo se combinan vuestros años en 2027.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input className="field" placeholder="Nombre" value={n} onChange={(e) => setN(e.target.value)} />
          <input className="field" type="date" value={d} onChange={(e) => setD(e.target.value)} />
          <button className="btn" disabled={!n.trim() || !d} onClick={add}>Añadir</button>
        </div>
      </div>
      {saved.people.map((p, k) => {
        const [, mo, da] = p.date.split("-").map(Number);
        const other = personalYear({ day: da, month: mo }).number;
        const cn = coupleNumber(py, other);
        const t = VIDA.couple[String(cn)];
        return (
          <article key={k} className="card p-6">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="label">Tú (Año {py}) + {p.name} (Año {other})</p>
                <h3 className="display mt-1 text-2xl">{t.name}</h3>
              </div>
              <span className="display text-5xl text-gold-2">{cn}</span>
            </div>
            <p className="mt-3 leading-relaxed">{t.text}</p>
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
              <div className="rounded-xl border border-line p-3"><p className="label">Vuestra fuerza</p><p className="mt-1">{t.strength}</p></div>
              <div className="rounded-xl border border-line p-3"><p className="label">A vigilar</p><p className="mt-1">{t.watch}</p></div>
              <div className="rounded-xl border border-gold/40 p-3"><p className="label">Ritual 2027</p><p className="mt-1">{t.ritual}</p></div>
            </div>
            <button className="btn-ghost no-print mt-3 text-xs" onClick={() => save({ ...saved, people: saved.people.filter((_, j) => j !== k) })}>Quitar</button>
          </article>
        );
      })}
    </section>
  );
}

function Cycle({ birth }: { birth: { day: number; month: number } }) {
  const r = readingFor("es");
  return (
    <section className="space-y-3">
      <div className="card p-6 text-center">
        <p className="label">Tu ciclo de 9 años</p>
        <p className="mt-2 text-sm text-muted">La numerología avanza en ciclos de 9. Así se ve tu camino de 2026 a 2034 (cada año empieza en tu cumpleaños).</p>
      </div>
      {Array.from({ length: 9 }, (_, k) => 2026 + k).map((yr) => {
        const n = personalYear(birth, yr).number;
        const y = r.years[String(n)];
        return (
          <article key={yr} className={`card flex items-center gap-4 p-4 ${yr === 2027 ? "border-gold" : ""}`}>
            <span className="display w-14 text-center text-4xl text-gold-2">{n}</span>
            <div>
              <p className="label">{yr}{yr === 2027 ? " · ahora" : ""}</p>
              <p className="display text-xl">{y.name}</p>
              <p className="text-xs text-muted">{y.keyword}</p>
            </div>
          </article>
        );
      })}
    </section>
  );
}
