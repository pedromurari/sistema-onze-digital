"use client";

import { useEffect, useRef, useState } from "react";
import { MONTHS } from "@/lib/copy";
import Imprint from "@/components/Imprint";
import { trackCheckout, trackLead } from "@/lib/track";
import { isValidBirth, personalMonths, personalYear } from "@/lib/numerology";
import { bestMonth, GUARANTEE_DAYS, TIERS, type Tier, type TierInfo } from "@/lib/offer";
import { ESF } from "@/lib/esferas";
import type { Teaser } from "@/components/Funnel";

const M = MONTHS.pt;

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

  // Volta de link com prefill: ?n=Ana&r=14-6 abre o resultado direto.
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

  const onBuy = (tierKey: Tier) => {
    if (phase !== "done") {
      calcRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    const tier = TIERS.find((x) => x.key === tierKey);
    if (tier) trackCheckout(tier.price);
    const q = new URLSearchParams({
      plano: tierKey,
      n: firstName,
      d: `${String(birth.day).padStart(2, "0")}-${String(birth.month).padStart(2, "0")}`,
      ...(birth.year ? { y: String(birth.year) } : {}),
    });
    new URLSearchParams(window.location.search).forEach((v, k) => {
      if (k.startsWith("utm_") || k === "gclid" || k === "fbclid") q.set(k, v);
    });
    window.location.href = `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/checkout/?${q.toString()}`;
  };

  return (
    <main className="stars relative mx-auto max-w-xl px-5 pb-16 pt-6">
      <header className="flex items-center justify-between">
        <span className="display text-xl italic text-gold-2">Ano Mestre 2027</span>
        <span className="text-xs text-muted">Método NPS</span>
      </header>

      {/* HERO + CALCULADORA */}
      <section className="rise pt-6 text-center">
        <HeroSeal />
        <p className="label mt-2">Numerologia 2027 · grátis em 30 segundos</p>
        <h1 className="display mt-4 text-5xl leading-[1.05]">Seu 2027 não começa no Réveillon. <span className="text-gold-2">Começa no seu aniversário.</span></h1>
        <p className="mx-auto mt-4 max-w-md text-lg text-muted">
          Pode vestir branco e pular as sete ondas: na numerologia, o seu ciclo novo só vira no dia em que você faz aniversário. Calcule grátis o seu Ano Pessoal 2027, descubra o seu melhor mês e entre no Ano Mestre 11 sabendo o que ele pede de você.
        </p>
        <Countdown />
      </section>

      <div id="calc" ref={calcRef} className="card mt-8 scroll-mt-6 border-gold/40 p-5 shadow-[0_0_60px_-20px_rgba(201,164,92,.45)]">
        <label className="block text-left text-sm text-muted">
          Qual é o seu nome?
          <input className="field mt-1" placeholder="Ex.: Ana" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
        </label>
        <p className="mt-4 text-left text-sm text-muted">Sua data de nascimento</p>
        <div className="mt-1 grid grid-cols-[1fr_1.6fr_1.2fr] gap-2">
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
          <p className="mt-2 text-left text-sm text-red-300">Essa data não existe. Confira o dia e o mês.</p>
        )}
        <button
          className="btn mt-5 w-full text-lg"
          disabled={!ok || phase === "calc"}
          onClick={() => setPhase(phase === "done" ? "done" : "calc")}
        >
          {phase === "calc" ? "Calculando…" : phase === "done" ? "✓ Calculado" : "Calcular meu Ano 2027 grátis"}
        </button>
        <p className="mt-3 text-xs text-muted">Sem e-mail e sem cadastro. Seus dados não saem do seu navegador.</p>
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
        </div>
      )}

      {/* OFERTA */}
      <section id="planes" className="mt-14 scroll-mt-4">
        <Reveal>
          <p className="label text-center">Seu Mapa 2027 completo</p>
          <h2 className="display mt-2 text-center text-4xl">Escolha como você quer viver o seu 2027</h2>
          <p className="mt-2 text-center text-sm text-muted">Pagamento único · Acesso imediato · Pix ou cartão · {GUARANTEE_DAYS} dias de garantia</p>
          <p className="mx-auto mt-3 max-w-md text-center text-sm text-gold-2">O Ano Universal 11 começa em poucas semanas, e o seu Ano Pessoal vira no seu aniversário. Quanto antes você souber o tema de cada mês, mais meses você aproveita.</p>
        </Reveal>
        <div className="mt-8 grid gap-4">
          {[TIERS[1], TIERS[2], TIERS[0]].map((t, i) => (
            <Reveal key={t.key} delay={i * 120}><Plan t={t} onBuy={() => onBuy(t.key)} ready={phase === "done"} /></Reveal>
          ))}
        </div>
      </section>

      <Reveal><Compare onBuy={(t) => onBuy(t.key)} ready={phase === "done"} /></Reveal>

      <Reveal><PanelPreview /></Reveal>

      <Reveal><section className="card mt-12 p-6 text-center">
        <p className="display text-2xl">Garantia incondicional de {GUARANTEE_DAYS} dias</p>
        <p className="mt-2 text-sm text-muted">Se o seu Mapa não fizer sentido para você, é só responder o e-mail da compra em até {GUARANTEE_DAYS} dias e devolvemos 100% do valor. Sem perguntas e sem burocracia, como garante o Código de Defesa do Consumidor.</p>
      </section></Reveal>

      <Reveal><Faq /></Reveal>

      <p className="mt-10 text-center text-xs leading-relaxed text-muted">
        Conteúdo de autoconhecimento e entretenimento. Não substitui orientação profissional (médica, psicológica, jurídica ou financeira). Ao comprar, você concorda com a entrega imediata do conteúdo digital.
      </p>
      <p className="mt-2 text-center text-xs text-muted">Pagamento seguro: Pix via Efí · cartão via Mercado Pago</p>
      <Imprint />
      <StickyCta done={phase === "done"} />
    </main>
  );
}

function CalcLines({ name }: { name: string }) {
  const lines = ["Somando a sua data de nascimento…", "Cruzando o seu número com o Ano Universal 11…", "Procurando o seu melhor mês de 2027…", `Pronto${name ? `, ${name}` : ""}.`];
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
      <a href={done ? "#planes" : "#calc"} className="btn w-full">{done ? "Liberar meus 11 meses →" : "Ver meu Ano 2027 grátis →"}</a>
    </div>
  );
}

function Result({ teaser, firstName, birth }: { teaser: Teaser; firstName: string; birth: { day: number; month: number } }) {
  const py = personalYear(birth).number;
  const y = teaser.years[String(py)];
  const months = personalMonths(birth);
  const best = bestMonth(birth);
  const jan = teaser.months[String(months[0])];
  const colorHex = ESF.colorHex[String(py)] ?? "#c8a96e";
  const colorName = ESF.colorName[String(py)] ?? "Dourado";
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
      <p className="text-center text-muted">{firstName ? `${firstName}, em 2027` : "Em 2027"} você vive o Ano Pessoal</p>
      <div className="relative mx-auto mt-4 grid size-52 place-items-center">
        <div className={`glow absolute -inset-6 rounded-full transition-opacity duration-700 ${landed ? "opacity-100" : "opacity-0"}`} />
        <div className="orbit absolute inset-0 rounded-full border border-dashed border-gold/50" />
        <div className="absolute inset-5 rounded-full border border-gold/20 bg-gold/5" />
        <span key={landed ? "final" : "spin"} className={`display text-[8rem] leading-none lining-nums tabular-nums ${landed ? "pop shimmer" : "text-gold-2/60"}`}>{shown ?? "·"}</span>
      </div>
      <h2 className="display mt-4 text-center text-4xl">{y.name}</h2>
      <p className="mt-1 text-center text-xs uppercase tracking-[0.25em] text-muted">{y.keyword} · no Ano Universal 11</p>
      <p className="mt-6 text-lg leading-relaxed">{y.teaser} E você não vive isso num ano qualquer: 2027 é um Ano Mestre 11 para todo mundo.</p>

      <div className="mt-6 grid grid-cols-2 gap-3">
        <div className="card p-4">
          <p className="label">Seu ano vira em</p>
          <p className="display mt-1 text-2xl">{birth.day} de {M[birth.month - 1].toLowerCase()}</p>
          <p className="mt-1 text-xs text-muted">Seu aniversário: até esse dia você ainda vive a energia de 2026.</p>
        </div>
        <div className="card border-gold/50 p-4">
          <p className="label">⭐ Seu melhor mês</p>
          <p className="display mt-1 text-2xl text-gold-2">{M[best.index]}</p>
          <p className="mt-1 text-xs text-muted">Mês Pessoal {best.number}: sua janela para {best.number === 8 ? "fechar acordos, cobrar e negociar" : best.number === 1 ? "começar algo novo" : "se mostrar e crescer"}. Anote já.</p>
        </div>
      </div>

      <div className="card mt-6 flex items-center gap-4 p-5">
        <span className="size-14 shrink-0 rounded-full border border-gold/40" style={{ background: colorHex, boxShadow: `0 0 30px -6px ${colorHex}` }} aria-hidden />
        <div>
          <p className="label">Sua cor da virada 2027</p>
          <p className="mt-1 leading-relaxed">
            Para entrar no seu Ano Pessoal {py} com a energia certa, a cor que conversa com o seu número é o <strong style={{ color: colorHex }}>{colorName.toLowerCase()}</strong>.
          </p>
          <p className="mt-1 text-xs text-muted">É simbologia numerológica, não promessa: use na roupa do Réveillon, num detalhe ou no caderno de metas, como lembrete do tema do seu ano.</p>
        </div>
      </div>

      <article className="card mt-6 p-5">
        <div className="flex items-baseline justify-between">
          <p className="label">Janeiro 2027 · grátis</p>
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
          <div className="text-center"><p className="display mb-3 text-2xl">Faltam 11 meses para você descobrir</p><a href="#planes" className="btn">🔒 Liberar meu 2027 completo</a></div>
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
        <span className="display text-4xl text-gold-2">R${t.price}</span>
      </div>
      <p className="mt-1 text-sm text-muted">{t.pitch}</p>
      <ul className="mt-4 space-y-2 text-[15px]">
        {t.items.map((i) => <li key={i} className="flex gap-3"><span className="text-gold">✦</span><span>{i}</span></li>)}
      </ul>
      <button onClick={onBuy} className={`mt-5 w-full ${hero ? "btn" : "btn bg-transparent text-gold-2 ring-1 ring-gold/60 hover:bg-gold/10"}`}>
        {ready ? t.cta : "Calcule seu ano primeiro (grátis)"}
      </button>
    </article>
  );
}

function PanelPreview() {
  return (
    <section className="mt-14">
      <p className="label text-center">Assim é o seu painel 2027</p>
      <h2 className="display mt-2 text-center text-3xl">Não é só um PDF. É o seu ano, organizado.</h2>
      <div className="card mt-6 overflow-hidden p-0">
        <div className="flex gap-1 border-b border-line bg-night px-3 py-2 text-xs">
          {["Meu ano", "Mês a mês", "Dias de Ouro", "7 Esferas"].map((x, i) => (
            <span key={x} className={`rounded-full px-3 py-1 ${i === 1 ? "bg-gold text-night" : "text-muted"}`}>{x}</span>
          ))}
        </div>
        <div className="p-5">
          <div className="flex items-baseline justify-between">
            <p className="display text-2xl">Março</p>
            <span className="display text-3xl text-gold-2">8</span>
          </div>
          <p className="text-sm text-muted">Mês de colheita · fechar acordos, cobrar, negociar</p>
          <div className="mt-4 space-y-2 text-sm">
            {["Fechar o orçamento com o cliente", "Pedir o aumento que venho adiando", "Guardar 10% do que entrar"].map((g, i) => (
              <div key={g} className="flex items-center gap-3 rounded-lg border border-line px-3 py-2">
                <span className={`grid size-5 place-items-center rounded border ${i === 0 ? "border-gold bg-gold text-night" : "border-line"}`}>{i === 0 ? "✓" : ""}</span>
                <span className={i === 0 ? "text-muted line-through" : ""}>{g}</span>
              </div>
            ))}
          </div>
          <p className="mt-4 text-sm text-gold-2">★ Dia de Ouro: 8 de março — assinar e negociar</p>
        </div>
      </div>
      <ul className="mt-5 grid grid-cols-2 gap-3 text-sm">
        {["Funciona no celular", "Suas metas ficam salvas", "Check-in de cada mês", "Salve em PDF"].map((x) => (
          <li key={x} className="card px-4 py-3">✦ {x}</li>
        ))}
      </ul>
    </section>
  );
}

const FAQ: [string, string][] = [
  ["Meu ano muda mesmo no meu aniversário?", "Sim. Na numerologia pitagórica, o seu Ano Pessoal se renova no dia do seu aniversário, não no Réveillon. Quem faz aniversário em outubro passa quase todo 2027 ainda na energia de 2026. O seu Mapa considera isso mês a mês."],
  ["É uma previsão?", "Não. É numerologia pitagórica: uma conta com a sua data de nascimento que te dá um calendário para decidir melhor. Nada de adivinhação."],
  ["Como eu recebo o meu Mapa?", "Assim que o pagamento é confirmado, o seu painel abre na hora e você recebe um e-mail com o link de acesso para voltar quando quiser."],
  ["Como eu pago? Tem assinatura?", "Pix ou cartão, em pagamento único. Não é assinatura: nada se renova e nada mais é cobrado."],
  ["E se não fizer sentido para mim?", `Você tem ${GUARANTEE_DAYS} dias de garantia incondicional. É só responder o e-mail da compra e devolvemos 100% do valor.`],
  ["Quem está por trás?", "Rodrygo Murari, numerólogo e criador do método NPS (Numerologia Pitagórica Sistêmica), do Instituto Despertamente."],
];

function Faq() {
  return (
    <section className="mt-12">
      <h2 className="display text-3xl">Perguntas frequentes</h2>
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

/** Contagem real até 1º/01/2027 (início do Ano Universal 11). Some sozinha depois da data. */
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
    [s === null ? null : Math.floor(s / 86400), "dias"],
    [s === null ? null : Math.floor((s % 86400) / 3600), "horas"],
    [s === null ? null : Math.floor((s % 3600) / 60), "min"],
    [s === null ? null : s % 60, "seg"],
  ];
  return (
    <div className="mt-6">
      <p className="text-xs uppercase tracking-[0.2em] text-muted">O Ano Universal 11 começa em</p>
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
  ["Seu Ano Pessoal 2027 a fundo", 0],
  ["Amor, trabalho, dinheiro e mundo interior", 0],
  ["Seu grande desafio + afirmação do ano", 0],
  ["Painel mês a mês com as suas metas", 1],
  ["Seus 11 Dias de Ouro", 1],
  ["Bônus: Mapa das 7 Esferas", 1],
  ["Compatibilidade 2027 sem limite", 2],
  ["Seu ciclo de 9 anos (2026–2034)", 2],
];

function Compare({ onBuy, ready }: { onBuy: (t: TierInfo) => void; ready: boolean }) {
  return (
    <section className="mt-12">
      <p className="label text-center">Compare</p>
      <h2 className="display mt-2 text-center text-3xl">O que vem em cada plano?</h2>
      <div className="card mt-6 overflow-hidden p-0">
        <table className="w-full table-fixed text-sm">
          <thead>
            <tr className="border-b border-line">
              <th className="w-[38%] p-2 text-left font-normal text-muted" />
              {TIERS.map((t, i) => (
                <th key={t.key} className={`px-1 py-3 text-center ${i === 1 ? "bg-gold/10" : ""}`}>
                  <span className="display block text-base leading-tight">{t.name}</span>
                  <span className="display text-xl text-gold-2">R${t.price}</span>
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
                    {ready ? "Escolher" : "Calcular"}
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
