"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { BASE } from "@/lib/pay";
import { MONTHS } from "@/lib/copy";
import { readingFor } from "@/lib/content";
import { goldenDates, isValidBirth, personalMonths, personalYear } from "@/lib/numerology";
import { coupleNumber, lifePath, nameNumbers } from "@/lib/life";
import MES_ANO from "@/content/pt-mes-ano.json";
import MES_VIDA from "@/content/pt-mes-vida.json";
import { VIDA } from "@/lib/vida";
import { ESF } from "@/lib/esferas";
import { has, TIERS_ALL as TIERS, tierOf, type Tier } from "@/lib/offer";
import { Carregando, SemAcesso, tierDe, useCompra } from "@/components/Guard";
import PrintButton from "@/components/PrintButton";
import Imprint from "@/components/Imprint";

const M = MONTHS.pt;
const GOLD: Record<number, string> = { 1: "Começar, lançar, dar o primeiro passo", 8: "Assinar, negociar, cobrar o justo" };

type MonthState = { goals: string[]; done: boolean[]; note: string; mood: number };
type Saved = { months: Record<number, MonthState>; people: { name: string; date: string }[] };
const emptyMonth = (): MonthState => ({ goals: ["", "", ""], done: [false, false, false], note: "", mood: 0 });

type TabKey = "ano" | "meses" | "oro" | "esferas" | "rel" | "ciclo";
const TABS: { key: TabKey; label: string; need: Tier }[] = [
  { key: "ano", label: "Meu ano", need: "e" },
  { key: "meses", label: "Mês a mês", need: "c" },
  { key: "oro", label: "Dias de Ouro", need: "c" },
  { key: "esferas", label: "7 Esferas", need: "p" },
  { key: "rel", label: "Relações", need: "p" },
  { key: "ciclo", label: "9 anos", need: "p" },
];

export default function Panel() {
  const q = useSearchParams();
  const c = new URLSearchParams(q.get("custom") ?? "");
  const pick = (k: string) => q.get(k) ?? c.get(k) ?? "";
  // O plano vem do pedido pago (servidor), nunca do `t` da URL.
  const { itens, previa } = useCompra();
  const tier = previa ? tierOf(pick("t")) : itens ? tierDe(itens) : "e";
  const demo = previa;
  const [dd, mm] = pick("d").split("-").map(Number);
  const yy = Number(pick("y")) || undefined;
  const name = pick("n").slice(0, 40);
  const birth = { day: dd || 0, month: mm || 0 };
  const valid = isValidBirth(birth);

  if (itens === undefined) return <Carregando />;
  if (itens === null) return <SemAcesso />;
  if (!valid) return <BirthGate />;
  // Extras (bumps e upsells) vêm do pedido pago; o `x` da URL só vale na prévia.
  const extras = previa ? (q.get("x") ?? "").split(",") : itens;
  return <Dashboard name={name} birth={birth} year={yy} tier={tier} demo={demo} rawN={pick("n")} rawD={pick("d")} from={q.get("de")?.slice(0, 30) ?? ""} extras={extras} />;
}

/** Extras comprados no checkout (bumps) e no pós-compra (upsells), vindos do pedido pago. */
const EXTRAS: Record<string, { nome: string; rota: string }> = {
  planner: { nome: "Planner 2027 para imprimir", rota: "planner/acesso" },
  casal: { nome: "Mapa do Casal 2027", rota: "casal/acesso" },
  pareja: { nome: "Mapa do Casal 2027", rota: "casal/acesso" },
  prosperidad: { nome: "Mapa da Prosperidade 2027", rota: "prosperidade/acesso" },
  dinero: { nome: "Seu Número do Dinheiro 2027", rota: "numero-do-dinheiro/acesso" },
  "mapa-de-vida": { nome: "Mapa das 7 Esferas", rota: "mapa-de-vida/acesso" },
  "mapa-de-vida-esencial": { nome: "3 Esferas Essenciais", rota: "mapa-de-vida-essencial/acesso" },
};
function Extras({ comprados }: { comprados: string[] }) {
  const q = useSearchParams();
  // casal (bump) e pareja (upsell) abrem a mesma tela: mostra uma vez só.
  const itens = [...new Set(comprados.map((k) => (k === "pareja" ? "casal" : k)))].filter((k) => EXTRAS[k]);
  if (!itens.length) return null;
  const p = new URLSearchParams();
  for (const k of ["n", "d", "y", "pedido", "t"]) { const v = q.get(k); if (v) p.set(k, v); }
  return (
    <section className="no-print card mb-6 border-gold/40 p-5">
      <p className="label">Também faz parte da sua compra</p>
      <p className="mt-1 text-sm text-muted">Toque para abrir.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        {itens.map((k) => (
          <a key={k} href={`${BASE}/${EXTRAS[k].rota}/?${p.toString()}`} className="flex items-center justify-between gap-3 rounded border border-gold/40 bg-gold/5 px-4 py-3 text-sm hover:bg-gold/10">
            <span>{EXTRAS[k].nome}</span><span className="text-gold">→</span>
          </a>
        ))}
      </div>
    </section>
  );
}

/** Fallback when the link lost the birth date: ask it again and reload with it. */
function BirthGate() {
  const [d, setD] = useState("");
  const [m, setM] = useState("");
  const q = useSearchParams();
  return (
    <main className="mx-auto max-w-md px-5 py-16 text-center">
      <p className="label">Instituto Despertamente · Mapa 2027</p>
      <h1 className="display mt-3 text-4xl">Abra o seu painel 2027</h1>
      <p className="mt-2 text-muted">Confirme a sua data de nascimento para carregar o seu Mapa.</p>
      <div className="mt-6 grid grid-cols-2 gap-2">
        <select className="field" value={d} onChange={(e) => setD(e.target.value)}>
          <option value="">Dia</option>
          {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
        </select>
        <select className="field" value={m} onChange={(e) => setM(e.target.value)}>
          <option value="">Mês</option>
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
        Abrir meu painel
      </button>
    </main>
  );
}

function Dashboard({ name, birth, year, tier, demo, rawN, rawD, from, extras }: {
  name: string; birth: { day: number; month: number }; year?: number; tier: Tier; demo: boolean; rawN: string; rawD: string; from: string; extras: string[];
}) {
  const r = readingFor("pt");
  const py = personalYear(birth).number;
  const y = r.years[String(py)];
  // Ano vigente hoje (vira no aniversário) e a transição: o próximo número já
  // começa a se manifestar 2 meses antes do aniversário (regra do Pedro, 09/12/2026).
  const fase = useMemo(() => faseDoAno(birth), [birth.day, birth.month]); // eslint-disable-line react-hooks/exhaustive-deps
  const yv = r.years[String(fase.atual)];
  const yp = r.years[String(fase.proximo)];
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
    <main lang="pt-BR" className="mx-auto max-w-2xl px-4 pb-16 pt-6">
      {from && <p className="no-print card mb-6 border-gold/40 px-4 py-3 text-center text-sm text-gold-2">🎁 Um presente de {from} para você</p>}
      {demo && <p className="no-print card mb-6 border-gold/40 px-4 py-3 text-center text-sm text-gold-2">Visualização de demonstração (sem pagamento).</p>}
      <Extras comprados={tier === "p" ? [...extras, "dinero"] : extras} />

      <header className="card relative overflow-hidden p-5">
        <div className="absolute -right-10 -top-10 size-40 rounded-full bg-gold/10 blur-2xl" />
        <p className="label">Painel 2027 · {TIERS.find((t) => t.key === tier)?.name}</p>
        <div className="mt-2 flex items-center gap-4">
          <div className="relative grid size-20 shrink-0 place-items-center">
            <div className="orbit absolute inset-0 rounded-full border border-dashed border-gold/50" />
            <span className="display text-5xl text-gold-2">{fase.atual}</span>
          </div>
          <div>
            <h1 className="display text-3xl leading-tight">Olá{name ? `, ${name.split(" ")[0]}` : ""}</h1>
            <p className="text-sm text-paper/90">Hoje você está no Ano Pessoal <b className="text-gold-2">{fase.atual}</b> · {yv.name}</p>
            <p className="text-xs text-muted">No dia {birth.day} de {M[birth.month - 1].toLowerCase()} começa o seu Ano Pessoal <b className="text-gold-2">{fase.proximo}</b> · {yp.name}</p>
          </div>
        </div>
        {fase.transicao
          ? <p className="mt-3 rounded-lg border border-gold/40 bg-gold/10 px-3 py-2 text-xs text-gold-2">✦ Você está na transição: o {fase.proximo} já começa a se manifestar desde {fase.inicioTransicao}. O {fase.atual} ainda conduz até o seu aniversário.</p>
          : <p className="mt-3 text-xs text-muted">O {fase.proximo} começa a se manifestar 2 meses antes, a partir de {fase.inicioTransicao}.</p>}
        <LinhaDoAno birth={birth} antes={personalYear(birth, 2026).number} depois={py} />
        {has(tier, "c") && (
          <div className="mt-4">
            <div className="flex justify-between text-xs text-muted"><span>Metas cumpridas</span><span>{goalsDone}/{goalsSet || 0}</span></div>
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
        {tab === "meses" && <Months months={months} gold={gold} birth={birth} saved={saved} save={save} start={curIdx} nucleo={nucleoDe(rawN, birth, year)} />}
        {tab === "oro" && <Gold gold={gold} months={months} />}
        {tab === "esferas" && (
          <section className="card p-6 text-center">
            <p className="label">Bônus incluído</p>
            <h2 className="display mt-2 text-3xl">Seu Mapa das 7 Esferas</h2>
            <p className="mt-2 text-muted">Alma, Imagem, Expressão, Talento Oculto, Psíquico, Destino e Ano Pessoal, com o seu nome completo de nascimento.</p>
            <Link className="btn mt-5" href={`/mapa/esferas/?n=${encodeURIComponent(rawN)}&d=${rawD}${year ? `&y=${year}` : ""}`}>Abrir minhas 7 Esferas →</Link>
          </section>
        )}
        {tab === "rel" && <Relations py={py} saved={saved} save={save} />}
        {tab === "ciclo" && <Cycle birth={birth} />}
      </div>

      <div className="no-print mt-8 text-center"><PrintButton label="Salvar em PDF" /></div>
      <p className="mt-10 text-center text-xs text-muted">Suas metas e anotações ficam salvas neste aparelho. Guarde o e-mail do seu pedido para voltar ao seu painel.</p>
      <p className="mt-2 text-center text-xs text-muted">Conteúdo de autoconhecimento e entretenimento. Não substitui orientação profissional.</p>
      <Imprint />
    </main>
  );
}

function Year({ py }: { py: number }) {
  const r = readingFor("pt");
  const y = r.years[String(py)];
  return (
    <section className="space-y-4">
      <article className="card p-6">
        <p className="label">{y.keyword}</p>
        <h2 className="display mt-1 text-3xl">{y.name}</h2>
        <p className="mt-3 text-lg leading-relaxed">{y.summary}</p>
      </article>
      <article className="card p-6">
        <p className="label">Leitura NPS · {ESF.titulos[String(py)]}</p>
        <div className="reading mt-3" dangerouslySetInnerHTML={{ __html: ESF.leituras[String(py)].ano }} />
      </article>
      <div className="grid gap-4 sm:grid-cols-3">
        {([["love", "Amor"], ["work", "Trabalho e dinheiro"], ["inner", "Mundo interior"]] as const).map(([k, l]) => (
          <article key={k} className="card p-5"><p className="label">{l}</p><p className="mt-2 text-sm leading-relaxed">{y[k]}</p></article>
        ))}
      </div>
      <article className="card p-6">
        <p className="label">Seu desafio</p>
        <p className="mt-2 leading-relaxed">{y.challenge}</p>
        <p className="label mt-5">3 conselhos</p>
        <ol className="mt-2 list-decimal space-y-1 pl-5">{y.advice.map((a) => <li key={a}>{a}</li>)}</ol>
      </article>
      <article className="card border-gold/40 p-6 text-center">
        <p className="label">Sua afirmação 2027</p>
        <p className="display mt-2 text-2xl italic">“{y.affirmation}”</p>
      </article>
      <article className="card p-6">
        <p className="label">{r.universal.title}</p>
        <p className="mt-2 text-sm leading-relaxed text-muted">{r.universal.text}</p>
      </article>
    </section>
  );
}

function Months({ months, gold, birth, saved, save, start, nucleo }: {
  months: number[]; gold: ReturnType<typeof goldenDates>; birth: { day: number; month: number };
  saved: Saved; save: (s: Saved) => void; start: number; nucleo: Nucleo | null;
}) {
  const r = readingFor("pt");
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
              <p className={`mt-1 rounded text-[9px] leading-tight ${FASE_COR[faseDoMes(k, birth)]}`}>{rotuloFase(k, birth)}</p>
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
        <p className="mt-2 text-xs text-muted">{textoFase(i, birth)}</p>
        {i + 1 === birth.month && <p className="mt-2 rounded-lg bg-gold/10 px-3 py-2 text-sm text-gold-2">✦ Seu aniversário: no dia {birth.day} começa o seu Ano Pessoal 2027.</p>}
        <p className="mt-4 leading-relaxed">{mt.text}</p>
        <MesPessoal mes={months[i]} ano={i + 1 < birth.month ? ANO_PASSADO(birth) : ANO_DE(birth, ANO_ALVO)} nucleo={nucleo} />
        <div className="mt-5 grid gap-4 text-sm sm:grid-cols-2">
          <div className="rounded-xl border border-line p-4"><p className="label">Faça</p><ul className="mt-2 space-y-1">{mt.do.map((x) => <li key={x}>✦ {x}</li>)}</ul></div>
          <div className="rounded-xl border border-line p-4"><p className="label">Evite</p><ul className="mt-2 space-y-1">{mt.avoid.map((x) => <li key={x}>– {x}</li>)}</ul></div>
        </div>
        {g.length > 0 && (
          <div className="mt-4 rounded-xl border border-gold/40 bg-gold/5 p-4 text-sm">
            <p className="label">Dias de Ouro deste mês</p>
            {g.map((x) => <p key={x.day} className="mt-1"><span className="display text-lg text-gold-2">{x.day} de {M[i].toLowerCase()}</span> · {GOLD[x.pDay]}</p>)}
          </div>
        )}
      </article>

      <article className="card mt-4 p-6">
        <p className="label">Minhas 3 metas de {M[i].toLowerCase()}</p>
        <div className="mt-3 space-y-2">
          {[0, 1, 2].map((k) => (
            <div key={k} className="flex items-center gap-3">
              <button aria-label="Feito" onClick={() => { const d = [...st.done]; d[k] = !d[k]; upd({ done: d }); }}
                className={`grid size-7 shrink-0 place-items-center rounded-lg border ${st.done[k] ? "border-gold bg-gold text-night" : "border-line"}`}>
                {st.done[k] ? "✓" : ""}
              </button>
              <input className={`field py-2 text-base ${st.done[k] ? "text-muted line-through" : ""}`} placeholder={`Meta ${k + 1}`} value={st.goals[k]}
                onChange={(e) => { const gs = [...st.goals]; gs[k] = e.target.value; upd({ goals: gs }); }} maxLength={120} />
            </div>
          ))}
        </div>
        <p className="label mt-6">Como foi para mim</p>
        <div className="mt-2 flex gap-2">
          {["😞", "😐", "🙂", "😊", "🤩"].map((e, k) => (
            <button key={e} onClick={() => upd({ mood: k + 1 })}
              className={`grid size-11 place-items-center rounded-xl border text-xl ${st.mood === k + 1 ? "border-gold bg-gold/15" : "border-line opacity-60"}`}>{e}</button>
          ))}
        </div>
        <textarea className="field mt-3 min-h-24 text-base" placeholder="O que aprendi este mês…" value={st.note} maxLength={1000}
          onChange={(e) => upd({ note: e.target.value })} />
        <p className="mt-2 text-xs text-muted">Salvo automaticamente.</p>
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
        <p className="label">Seus 11 Dias de Ouro de 2027</p>
        <p className="mt-2 text-sm text-muted">Dias em que o seu número pessoal favorece começar (1) ou assinar e negociar (8). Use-os para o que é importante.</p>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        {Array.from({ length: 12 }, (_, m) => {
          const g = gold.filter((x) => x.month === m + 1).map((x) => x.day);
          const first = new Date(Date.UTC(2027, m, 1)).getUTCDay();
          const offset = (first + 6) % 7;
          const days = new Date(Date.UTC(2027, m + 1, 0)).getUTCDate();
          return (
            <div key={m} className={`card p-4 ${g.length ? "border-gold/50" : ""}`}>
              <div className="flex items-baseline justify-between"><p className="display text-xl">{M[m]}</p><span className="text-xs text-muted">Mês {months[m]}</span></div>
              <div className="mt-2 grid grid-cols-7 gap-0.5 text-center text-[11px]">
                {["S", "T", "Q", "Q", "S", "S", "D"].map((d, k) => <span key={`w${k}`} className="text-muted">{d}</span>)}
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
        <p className="label">Compatibilidade 2027</p>
        <p className="mt-2 text-sm text-muted">Adicione seu par, seus filhos ou seus amigos e descubra como os anos de vocês se combinam em 2027.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
          <input className="field" placeholder="Nome" value={n} onChange={(e) => setN(e.target.value)} />
          <input className="field" type="date" value={d} onChange={(e) => setD(e.target.value)} />
          <button className="btn" disabled={!n.trim() || !d} onClick={add}>Adicionar</button>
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
                <p className="label">Você (Ano {py}) + {p.name} (Ano {other})</p>
                <h3 className="display mt-1 text-2xl">{t.name}</h3>
              </div>
              <span className="display text-5xl text-gold-2">{cn}</span>
            </div>
            <p className="mt-3 leading-relaxed">{t.text}</p>
            <div className="mt-4 grid gap-3 text-sm sm:grid-cols-3">
              <div className="rounded-xl border border-line p-3"><p className="label">A força de vocês</p><p className="mt-1">{t.strength}</p></div>
              <div className="rounded-xl border border-line p-3"><p className="label">Atenção</p><p className="mt-1">{t.watch}</p></div>
              <div className="rounded-xl border border-gold/40 p-3"><p className="label">Ritual 2027</p><p className="mt-1">{t.ritual}</p></div>
            </div>
            <button className="btn-ghost no-print mt-3 text-xs" onClick={() => save({ ...saved, people: saved.people.filter((_, j) => j !== k) })}>Remover</button>
          </article>
        );
      })}
    </section>
  );
}

function Cycle({ birth }: { birth: { day: number; month: number } }) {
  const r = readingFor("pt");
  return (
    <section className="space-y-3">
      <div className="card p-6 text-center">
        <p className="label">Seu ciclo de 9 anos</p>
        <p className="mt-2 text-sm text-muted">A numerologia avança em ciclos de 9. Assim fica o seu caminho de 2026 a 2034 (cada ano começa no seu aniversário).</p>
      </div>
      {Array.from({ length: 9 }, (_, k) => 2026 + k).map((yr) => {
        const n = personalYear(birth, yr).number;
        const y = r.years[String(n)];
        return (
          <article key={yr} className={`card flex items-center gap-4 p-4 ${yr === 2027 ? "border-gold" : ""}`}>
            <span className="display w-14 text-center text-4xl text-gold-2">{n}</span>
            <div>
              <p className="label">{yr}{yr === 2027 ? " · agora" : ""}</p>
              <p className="display text-xl">{y.name}</p>
              <p className="text-xs text-muted">{y.keyword}</p>
            </div>
          </article>
        );
      })}
    </section>
  );
}

// ---------- Ano vigente, transição e linha do ano (09/12/2026) ----------
const ANO_ALVO = 2027;
const ANO_DE = (birth: { day: number; month: number }, ano: number) => personalYear(birth, ano).number;
const ANO_PASSADO = (b: { day: number; month: number }) => ANO_DE(b, ANO_ALVO - 1);

/** Ano pessoal de hoje e o próximo, com a janela de transição (2 meses antes do aniversário). */
function faseDoAno(birth: { day: number; month: number }) {
  const hoje = new Date();
  const a = hoje.getFullYear();
  const aniv = new Date(a, birth.month - 1, birth.day);
  const jaFez = hoje >= aniv;
  const atual = ANO_DE(birth, jaFez ? a : a - 1);
  const proximo = ANO_DE(birth, jaFez ? a + 1 : a);
  const prox = new Date(jaFez ? a + 1 : a, birth.month - 1, birth.day);
  const ini = new Date(prox); ini.setMonth(ini.getMonth() - 2);
  return { atual, proximo, transicao: hoje >= ini && hoje < prox, inicioTransicao: `${ini.getDate()} de ${M[ini.getMonth()].toLowerCase()}` };
}

type Fase = "antes" | "transicao" | "depois";
/** Em que fase está cada mês de 2027: ainda no ano anterior, na transição (2 meses antes do aniversário) ou já no ano novo. */
function faseDoMes(k: number, birth: { day: number; month: number }): Fase {
  const m = k + 1;
  if (m >= birth.month) return "depois";
  if (m >= birth.month - 2) return "transicao";
  return "antes";
}
const FASE_COR: Record<Fase, string> = {
  antes: "bg-white/5 text-muted",
  transicao: "bg-gradient-to-r from-white/10 to-gold/30 text-gold-2",
  depois: "bg-gold/15 text-gold-2",
};
function rotuloFase(k: number, birth: { day: number; month: number }) {
  const f = faseDoMes(k, birth);
  const a = ANO_PASSADO(birth), d = ANO_DE(birth, ANO_ALVO);
  return f === "antes" ? `Ano ${a}` : f === "transicao" ? `${a}→${d}` : `Ano ${d}`;
}
function textoFase(k: number, birth: { day: number; month: number }) {
  const f = faseDoMes(k, birth);
  const a = ANO_PASSADO(birth), d = ANO_DE(birth, ANO_ALVO);
  const quando = `${birth.day} de ${M[birth.month - 1].toLowerCase()}`;
  if (f === "antes") return `Neste mês você ainda vive o seu Ano Pessoal ${a}. O ${d} só começa em ${quando}.`;
  if (f === "transicao") return `Transição: você ainda está no Ano Pessoal ${a}, mas o ${d} já começa a se manifestar. Ele assume de vez em ${quando}.`;
  return `Seu Ano Pessoal ${d} já está valendo (começou em ${quando}).`;
}

/** Faixa de jan a dez mostrando onde termina um ano pessoal, a transição e onde começa o outro. */
function LinhaDoAno({ birth, antes, depois }: { birth: { day: number; month: number }; antes: number; depois: number }) {
  const pos = (mes: number, dia: number) => ((mes - 1 + (dia - 1) / 31) / 12) * 100;
  const fim = pos(birth.month, birth.day);
  const ini = Math.max(0, pos(birth.month - 2, birth.day));
  const hoje = new Date();
  const agora = hoje.getFullYear() === ANO_ALVO ? pos(hoje.getMonth() + 1, hoje.getDate()) : null;
  return (
    <div className="mt-4">
      <div className="flex justify-between text-[10px] text-muted"><span>Ano {antes}</span><span className="text-gold-2">Ano {depois}</span></div>
      <div className="relative mt-1 h-3 overflow-hidden rounded-full bg-white/10">
        <div className="absolute inset-y-0 rounded-full bg-gradient-to-r from-white/10 to-gold/60" style={{ left: `${ini}%`, width: `${fim - ini}%` }} />
        <div className="absolute inset-y-0 right-0 bg-gold/70" style={{ left: `${fim}%` }} />
        {agora !== null && <div className="absolute inset-y-0 w-0.5 bg-paper" style={{ left: `${agora}%` }} title="Hoje" />}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-muted">{M.map((m) => <span key={m}>{m.slice(0, 1)}</span>)}</div>
    </div>
  );
}

// ---------- Mês a mês personalizado (09/12/2026) ----------
// 1) texto do mês dentro do ano pessoal em que a pessoa está naquele mês;
// 2) linha do número central da pessoa: Caminho de Vida (com ano de nascimento) ou Alma (pelo nome).
type Nucleo = { n: number; rotulo: string };
function nucleoDe(nome: string, birth: { day: number; month: number }, year?: number): Nucleo | null {
  if (year) return { n: lifePath(birth.day, birth.month, year), rotulo: "Caminho de Vida" };
  const limpo = (nome || "").trim();
  if (limpo.split(/\s+/).length >= 2) return { n: nameNumbers(limpo).soul, rotulo: "Alma" };
  return null;
}
function MesPessoal({ mes, ano, nucleo }: { mes: number; ano: number; nucleo: Nucleo | null }) {
  const t1 = (MES_ANO as Record<string, string>)[`${ano}-${mes}`];
  const t2 = nucleo ? (MES_VIDA as Record<string, string>)[`${nucleo.n}-${mes}`] : undefined;
  if (!t1 && !t2) return null;
  return (
    <div className="mt-4 space-y-3">
      {t1 && (
        <div className="rounded-xl border border-gold/30 bg-gold/5 p-4">
          <p className="label">Mês {mes} dentro do seu Ano Pessoal {ano}</p>
          <p className="mt-2 leading-relaxed">{t1}</p>
        </div>
      )}
      {t2 && nucleo && (
        <div className="rounded-xl border border-line p-4">
          <p className="label">Para o seu número de {nucleo.rotulo}: {nucleo.n}</p>
          <p className="mt-2 leading-relaxed">{t2}</p>
        </div>
      )}
    </div>
  );
}
