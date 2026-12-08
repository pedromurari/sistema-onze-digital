"use client";

import { useEffect, useRef, useState } from "react";
import { MONTHS } from "@/lib/copy";
import { trackCheckout, trackLead } from "@/lib/track";
import { isValidBirth, personalMonths, personalYear } from "@/lib/numerology";
import { bestMonth, GUARANTEE_DAYS, TIERS, type Tier, type TierInfo } from "@/lib/offer";
import { ESF } from "@/lib/esferas";
import type { Teaser } from "@/components/Funnel";

/*
 * Landing v2 (marca IDM). Ordem AIDA:
 * 1. Hero: dor + resolução na headline, calculadora grátis do lado (micro-compromisso).
 * 2. Resultado grátis (lacuna: 1 mês aberto, 11 bloqueados).
 * 3. Dor: por que as metas de janeiro somem em março.
 * 4. Mecanismo: é uma conta (método NPS), os 9 temas, o 11 de 2027.
 * 5. Produto: o painel mês a mês.
 * 6. Autoridade: Rodrygo Murari e o Instituto (só fatos reais, sem depoimento inventado).
 * 7. Para quem é / não é.  8. Planos + comparativo.  9. Garantia.  10. FAQ.  11. CTA final.
 */

const M = MONTHS.pt;
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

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

  const toCalc = () => calcRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });

  const onBuy = (tierKey: Tier) => {
    if (phase !== "done") return toCalc();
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
    window.location.href = `${BASE}/checkout/?${q.toString()}`;
  };

  return (
    <main>
      {/* ── 1. HERO ─────────────────────────────────────────────────── */}
      <section className="band-deep" style={{ borderTop: 0 }}>
        <div className="wrap grid items-center gap-10 py-12 md:grid-cols-[1.15fr_1fr] md:py-20">
          <div className="rise">
            <p className="label">Instituto Despertamente · Numerologia NPS</p>
            <h1 className="display mt-5 text-[2.5rem] leading-[1.04] sm:text-6xl">
              As metas de janeiro somem em março porque você planeja no <span className="text-gold">calendário errado</span>.
            </h1>
            <p className="lead mt-6 max-w-[56ch]">
              Na numerologia, o seu ano novo não vira no Réveillon: vira no seu aniversário. Calcule grátis em 30 segundos o seu Ano Pessoal 2027, o seu melhor mês e a sua cor da virada.
            </p>
            <ul className="mt-6 hidden flex-wrap gap-2 text-sm text-muted sm:flex">
              {["Grátis", "Sem cadastro", "Método NPS de Rodrygo Murari"].map((x) => (
                <li key={x} className="rounded border border-line px-3 py-1.5">{x}</li>
              ))}
            </ul>
            <div className="hidden md:block"><Countdown /></div>
          </div>

          <div id="calc" ref={calcRef} className="card scroll-mt-24 bg-night p-6 sm:p-8" style={{ borderColor: "rgba(255,184,0,.45)" }}>
            <p className="label">Seu Ano Pessoal 2027</p>
            <p className="display mt-2 text-2xl">Descubra em que ciclo você entra</p>
            <label className="mt-5 block text-sm text-muted">
              Seu nome
              <input className="field mt-1" placeholder="Ex.: Ana" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} />
            </label>
            <p className="mt-4 text-sm text-muted">Sua data de nascimento</p>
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
              <p className="mt-2 text-sm text-red-300">Essa data não existe. Confira o dia e o mês.</p>
            )}
            <button className="btn mt-5 w-full text-base" disabled={!ok || phase === "calc"} onClick={() => setPhase(phase === "done" ? "done" : "calc")}>
              {phase === "calc" ? "Calculando…" : phase === "done" ? "✓ Calculado: veja abaixo" : "Calcular meu Ano 2027 grátis"}
            </button>
            <p className="mt-3 text-xs text-muted">Sem e-mail e sem cadastro. Seus dados não saem do seu navegador.</p>
            <div className="md:hidden"><Countdown /></div>
          </div>
        </div>
      </section>

      {/* ── 2. RESULTADO ────────────────────────────────────────────── */}
      {phase === "calc" && (
        <div className="grid place-items-center py-16">
          <div className="relative grid size-28 place-items-center">
            <div className="orbit absolute inset-0 rounded-full border-2 border-dashed border-gold/60" />
            <span className="display text-4xl text-gold">11</span>
          </div>
          <CalcLines name={firstName} />
        </div>
      )}
      {phase === "done" && (
        <div ref={resultRef} className="wrap max-w-3xl scroll-mt-20 py-14">
          <Result teaser={teaser} firstName={firstName} birth={{ day: birth.day, month: birth.month }} />
        </div>
      )}

      {/* ── 3. DOR ──────────────────────────────────────────────────── */}
      <section className="section">
        <div className="wrap grid gap-10 md:grid-cols-[1fr_1.2fr]">
          <Reveal>
            <p className="label">O problema</p>
            <h2 className="display mt-4 text-4xl leading-tight sm:text-5xl">Não é falta de disciplina. É <span className="text-gold">timing</span>.</h2>
          </Reveal>
          <Reveal delay={120}>
            <div className="space-y-5 text-lg leading-relaxed text-muted">
              <p>Todo ano é igual: lista de metas no Réveillon, roupa da cor certa, sete ondas puladas, energia lá em cima. E em março está tudo parado. A explicação de sempre é falta de força de vontade.</p>
              <p>A numerologia tem outra: o seu ano pessoal não vira no dia 1º de janeiro, vira no dia do seu aniversário. Quem faz aniversário em outubro passa quase todo 2027 ainda no tema de 2026 e tenta começar coisas novas num ciclo que pede para encerrar.</p>
              <p className="border-l-2 border-gold pl-5 font-medium text-paper">Fazer a coisa certa na hora errada cansa tanto quanto fazer a coisa errada.</p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── 4. MECANISMO ────────────────────────────────────────────── */}
      <section className="band section">
        <div className="wrap">
          <Reveal>
            <p className="label">O método</p>
            <h2 className="display mt-4 max-w-3xl text-4xl leading-tight sm:text-5xl">É uma conta, não uma adivinhação.</h2>
            <p className="lead mt-5 max-w-[62ch]">
              Pelo método NPS (Numerologia Pitagórica Sistêmica), o seu Ano Pessoal sai do dia e do mês em que você nasceu, somados ao ano que começa e reduzidos a um número de 1 a 9. Cada número é um tema, e cada tema pede uma atitude diferente.
            </p>
          </Reveal>
          <Reveal delay={100}>
            <div className="mt-10 flex flex-wrap items-center gap-3 font-[family-name:var(--font-cormorant)] text-3xl sm:text-4xl">
              {[["Dia", "14"], ["Mês", "6"], ["2027", "2+0+2+7"]].map(([l, v], i) => (
                <span key={l} className="flex items-center gap-3">
                  {i > 0 && <span className="text-muted">+</span>}
                  <span className="card px-4 py-3 text-center">
                    <span className="block font-[family-name:var(--font-manrope)] text-[10px] uppercase tracking-[0.2em] text-muted">{l}</span>
                    {v}
                  </span>
                </span>
              ))}
              <span className="text-muted">=</span>
              <span className="card border-gold px-5 py-3 text-gold">seu ano</span>
            </div>
          </Reveal>
          <div className="mt-10 grid grid-cols-1 gap-px overflow-hidden rounded-[10px] border border-line bg-line sm:grid-cols-3">
            {Array.from({ length: 9 }, (_, i) => String(i + 1)).map((k) => (
              <div key={k} className="bg-night-2 p-5">
                <div className="flex items-baseline gap-3">
                  <span className="display text-3xl text-gold">{k}</span>
                  <span className="display text-lg">{teaser.years[k]?.name}</span>
                </div>
                <p className="mt-1 text-xs uppercase tracking-[0.16em] text-muted">{teaser.years[k]?.keyword}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 max-w-[70ch] text-sm leading-relaxed text-muted">
            E 2027 tem um detalhe: 2+0+2+7 soma <strong className="text-paper">11</strong>, um número mestre. É o clima do ano para todo mundo, de intuição e sensibilidade em alta. O seu Ano Pessoal mostra como esse 11 chega na <em>sua</em> vida.
          </p>
        </div>
      </section>

      {/* ── 5. PRODUTO ──────────────────────────────────────────────── */}
      <section className="section">
        <div className="wrap grid items-center gap-12 md:grid-cols-2">
          <Reveal>
            <p className="label">O Mapa 2027</p>
            <h2 className="display mt-4 text-4xl leading-tight sm:text-5xl">Não é só um PDF. É o seu ano, <span className="text-gold">organizado</span>.</h2>
            <ul className="mt-8 divide-y divide-line border-y border-line">
              {[
                ["Mês a mês", "O tema de cada um dos seus 12 meses, com a regra do aniversário: quando avançar, quando esperar, quando colher."],
                ["Metas no tempo certo", "Você escreve as suas metas dentro do mês que favorece cada uma. Menos força de vontade, mais timing."],
                ["Dias de Ouro", "As 11 datas do seu ano para começar, assinar, pedir e negociar."],
                ["Acesso na hora", "Abre no celular assim que o pagamento cai, e o link chega no seu e-mail."],
              ].map(([t, d]) => (
                <li key={t} className="py-4">
                  <p className="font-semibold">{t}</p>
                  <p className="mt-1 text-sm leading-relaxed text-muted">{d}</p>
                </li>
              ))}
            </ul>
          </Reveal>
          <Reveal delay={120}><PanelPreview /></Reveal>
        </div>
      </section>

      {/* ── 6. AUTORIDADE ───────────────────────────────────────────── */}
      <section className="band-deep section">
        <div className="wrap grid items-center gap-12 md:grid-cols-[0.9fr_1.1fr]">
          <Reveal>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`${BASE}/idm/rodrygo-seu-ano-2027.jpg`} alt="Rodrygo Murari, numerólogo do Instituto Despertamente" className="aspect-[4/5] w-full rounded-[10px] border border-line object-cover object-[center_80%]" />
          </Reveal>
          <Reveal delay={120}>
            <p className="label">Quem está por trás</p>
            <h2 className="display mt-4 text-4xl leading-tight sm:text-5xl">Rodrygo Murari</h2>
            <p className="mt-2 text-muted">Numerólogo, criador do método NPS e fundador do Instituto Despertamente</p>
            <div className="mt-6 space-y-4 text-lg leading-relaxed text-muted">
              <p>O Mapa 2027 é calculado com a NPS, a Numerologia Pitagórica Sistêmica, o método que o Rodrygo usa para formar numerólogos no Instituto e que ele ensina ao vivo, toda semana, na Mentoria NPS.</p>
              <p>O Instituto Despertamente forma terapeutas em psicanálise, PNL, constelação e numerologia, online e em turmas presenciais pelo Brasil.</p>
            </div>
            <div className="mt-8 grid grid-cols-2 gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${BASE}/idm/aula-sala-cheia.jpg`} alt="Aula presencial do Instituto Despertamente" className="aspect-video w-full rounded-[10px] border border-line object-cover" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`${BASE}/idm/rodrygo-alunas.jpg`} alt="Rodrygo Murari com alunas do Instituto" className="aspect-video w-full rounded-[10px] border border-line object-cover" />
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── 7. PARA QUEM ────────────────────────────────────────────── */}
      <section className="section">
        <div className="wrap grid gap-6 md:grid-cols-2">
          <Reveal>
            <div className="card h-full p-8">
              <p className="label">É para você se…</p>
              <ul className="mt-5 space-y-4 text-[17px] leading-relaxed">
                {[
                  "Você quer entender por que alguns anos fluem e outros emperram",
                  "Você quer planejar 2027 com outro critério que não seja a pressa de janeiro",
                  "Você já conhece o seu número e quer saber o que fazer com ele, mês a mês",
                ].map((x) => <li key={x} className="flex gap-3"><span className="text-gold">→</span>{x}</li>)}
              </ul>
            </div>
          </Reveal>
          <Reveal delay={120}>
            <div className="card h-full p-8">
              <p className="label" style={{ color: "var(--muted)" }}>Não é para você se…</p>
              <p className="mt-5 text-[17px] leading-relaxed text-muted">
                Você procura alguém que diga o que vai acontecer. Aqui não tem previsão nem promessa: tem um calendário para você decidir melhor. Numerologia é ferramenta de autoconhecimento, não substitui a sua fé nem orientação profissional.
              </p>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── 8. PLANOS ───────────────────────────────────────────────── */}
      <section id="planes" className="band section scroll-mt-16">
        <div className="wrap">
          <Reveal>
            <p className="label text-center">Seu Mapa 2027</p>
            <h2 className="display mt-4 text-center text-4xl sm:text-5xl">Escolha como você quer viver o seu 2027</h2>
            <p className="mt-4 text-center text-sm text-muted">Pagamento único · Acesso imediato · Pix ou cartão · {GUARANTEE_DAYS} dias de garantia</p>
          </Reveal>
          <div className="mt-12 grid items-stretch gap-5 md:grid-cols-3">
            {TIERS.map((t, i) => (
              <Reveal key={t.key} delay={i * 100}><Plan t={t} onBuy={() => onBuy(t.key)} ready={phase === "done"} /></Reveal>
            ))}
          </div>
          {phase !== "done" && (
            <p className="mt-6 text-center text-sm text-muted">
              Primeiro calcule o seu ano (grátis): o Mapa é gerado com a sua data. <button onClick={toCalc} className="text-gold underline underline-offset-4">Calcular agora</button>
            </p>
          )}
          <Reveal><Compare onBuy={(t) => onBuy(t.key)} ready={phase === "done"} /></Reveal>
        </div>
      </section>

      {/* ── 9. GARANTIA ─────────────────────────────────────────────── */}
      <section className="section">
        <div className="wrap">
          <Reveal>
            <div className="card mx-auto flex max-w-3xl flex-col items-center gap-6 p-8 text-center sm:flex-row sm:text-left">
              <span className="display grid size-24 shrink-0 place-items-center rounded-full border border-gold text-4xl text-gold">{GUARANTEE_DAYS}</span>
              <div>
                <p className="display text-2xl">Garantia incondicional de {GUARANTEE_DAYS} dias</p>
                <p className="mt-2 leading-relaxed text-muted">Se o seu Mapa não fizer sentido para você, responda o e-mail da compra em até {GUARANTEE_DAYS} dias e devolvemos 100% do valor. Sem perguntas e sem burocracia, como garante o Código de Defesa do Consumidor.</p>
              </div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ── 10. FAQ ─────────────────────────────────────────────────── */}
      <section className="band section">
        <div className="wrap max-w-3xl">
          <h2 className="display text-4xl">Perguntas frequentes</h2>
          <div className="mt-8 divide-y divide-line border-y border-line">
            {FAQ.map(([q, a]) => (
              <details key={q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium">
                  {q}<span className="text-gold transition-transform group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 leading-relaxed text-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── 11. CTA FINAL ───────────────────────────────────────────── */}
      <section className="section">
        <div className="wrap text-center">
          <h2 className="display mx-auto max-w-3xl text-4xl leading-tight sm:text-5xl">Seu 2027 começa no seu aniversário. <span className="text-gold">Descubra o que ele pede.</span></h2>
          <button onClick={phase === "done" ? () => document.getElementById("planes")?.scrollIntoView({ behavior: "smooth" }) : toCalc} className="btn mt-8">
            {phase === "done" ? "Liberar o meu Mapa 2027" : "Calcular meu Ano 2027 grátis"}
          </button>
          <p className="mx-auto mt-10 max-w-2xl text-xs leading-relaxed text-muted">
            Conteúdo de autoconhecimento. Não substitui orientação profissional (médica, psicológica, jurídica ou financeira). Ao comprar, você concorda com a entrega imediata do conteúdo digital. Pagamento seguro: Pix via Efí · cartão via Mercado Pago.
          </p>
        </div>
      </section>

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
  useEffect(() => { const f = () => setShow(window.scrollY > 700); f(); window.addEventListener("scroll", f, { passive: true }); return () => window.removeEventListener("scroll", f); }, []);
  if (!show) return null;
  return (
    <div className="no-print fixed inset-x-0 bottom-0 z-30 border-t border-line bg-deep/95 p-3 backdrop-blur sm:hidden">
      <a href={done ? "#planes" : "#calc"} className="btn w-full">{done ? "Liberar meus 11 meses" : "Calcular meu Ano 2027 grátis"}</a>
    </div>
  );
}

function Result({ teaser, firstName, birth }: { teaser: Teaser; firstName: string; birth: { day: number; month: number } }) {
  const py = personalYear(birth).number;
  const y = teaser.years[String(py)];
  const months = personalMonths(birth);
  const best = bestMonth(birth);
  const jan = teaser.months[String(months[0])];
  const colorHex = ESF.colorHex[String(py)] ?? "#ffb800";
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
    <section className="rise">
      <p className="text-center text-muted">{firstName ? `${firstName}, em 2027` : "Em 2027"} você vive o Ano Pessoal</p>
      <div className="relative mx-auto mt-4 grid size-48 place-items-center">
        <div className={`glow absolute -inset-6 rounded-full transition-opacity duration-700 ${landed ? "opacity-100" : "opacity-0"}`} />
        <div className="absolute inset-0 rounded-full border border-gold/40" />
        <span key={landed ? "final" : "spin"} className={`display text-[7.5rem] leading-none tabular-nums ${landed ? "pop text-gold" : "text-gold/40"}`}>{shown ?? "·"}</span>
      </div>
      <h2 className="display mt-4 text-center text-4xl">{y.name}</h2>
      <p className="mt-1 text-center text-xs uppercase tracking-[0.25em] text-muted">{y.keyword} · no Ano Universal 11</p>
      <p className="mt-6 text-lg leading-relaxed">{y.teaser} E você não vive isso num ano qualquer: 2027 é um Ano Mestre 11 para todo mundo.</p>

      <div className="mt-6 grid gap-3 sm:grid-cols-2">
        <div className="card p-5">
          <p className="label">Seu ano vira em</p>
          <p className="display mt-1 text-2xl">{birth.day} de {M[birth.month - 1].toLowerCase()}</p>
          <p className="mt-1 text-xs text-muted">Seu aniversário: até esse dia você ainda vive a energia de 2026.</p>
        </div>
        <div className="card p-5" style={{ borderColor: "rgba(255,184,0,.5)" }}>
          <p className="label">Seu melhor mês</p>
          <p className="display mt-1 text-2xl text-gold">{M[best.index]}</p>
          <p className="mt-1 text-xs text-muted">Mês Pessoal {best.number}: sua janela para {best.number === 8 ? "fechar acordos, cobrar e negociar" : best.number === 1 ? "começar algo novo" : "se mostrar e crescer"}. Anote já.</p>
        </div>
      </div>

      <div className="card mt-3 flex items-center gap-4 p-5">
        <span className="size-14 shrink-0 rounded-full border border-line" style={{ background: colorHex }} aria-hidden />
        <div>
          <p className="label">Sua cor da virada 2027</p>
          <p className="mt-1 leading-relaxed">
            Para entrar no seu Ano Pessoal {py} com a energia certa, a cor que conversa com o seu número é o <strong style={{ color: colorHex }}>{colorName.toLowerCase()}</strong>.
          </p>
          <p className="mt-1 text-xs text-muted">É simbologia numerológica, não promessa: use na roupa do Réveillon, num detalhe ou no caderno de metas, como lembrete do tema do seu ano.</p>
        </div>
      </div>

      <article className="card mt-3 p-5">
        <div className="flex items-baseline justify-between">
          <p className="label">Janeiro 2027 · liberado</p>
          <span className="display text-3xl text-gold">{months[0]}</span>
        </div>
        <p className="display mt-1 text-2xl">{jan.name}</p>
        <p className="mt-2 leading-relaxed text-muted">{jan.text}</p>
      </article>

      <div className="relative mt-3">
        <div className="grid grid-cols-4 gap-2 blur-[3px] sm:grid-cols-6">
          {months.slice(1).map((m, i) => (
            <div key={i} className="card p-3 text-center">
              <p className="text-xs text-muted">{M[i + 1].slice(0, 3)}</p>
              <p className="display text-2xl text-gold/80">{m}</p>
            </div>
          ))}
        </div>
        <div className="absolute inset-0 grid place-items-center">
          <div className="text-center"><p className="display mb-3 text-2xl">Faltam 11 meses para você descobrir</p><a href="#planes" className="btn">Liberar meu 2027 completo</a></div>
        </div>
      </div>
    </section>
  );
}

function Plan({ t, onBuy, ready }: { t: TierInfo; onBuy: () => void; ready: boolean }) {
  const hero = !!t.tag;
  return (
    <article className={`card relative flex h-full flex-col p-7 ${hero ? "bg-deep" : ""}`} style={hero ? { borderColor: "var(--gold)" } : undefined}>
      {t.tag && <span className="absolute -top-3 left-7 rounded bg-gold px-3 py-1 text-xs font-bold text-[#09122c]">{t.tag}</span>}
      <h3 className="display text-3xl">{t.name}</h3>
      <p className="mt-1 text-sm text-muted">{t.pitch}</p>
      <p className="display mt-5 text-5xl">R${t.price}<span className="ml-1 font-[family-name:var(--font-manrope)] text-sm font-normal text-muted">à vista</span></p>
      <ul className="mt-6 flex-1 space-y-3 text-[15px] leading-snug">
        {t.items.map((i) => <li key={i} className="flex gap-3"><span className="text-gold">✓</span><span>{i}</span></li>)}
      </ul>
      <button onClick={onBuy} className={`mt-7 w-full ${hero ? "btn" : "btn-line"}`}>
        {ready ? t.cta : "Calcule seu ano primeiro"}
      </button>
    </article>
  );
}

function PanelPreview() {
  return (
    <div className="card overflow-hidden bg-night-2 p-0">
      <div className="flex gap-1 border-b border-line px-3 py-2 text-xs">
        {["Meu ano", "Mês a mês", "Dias de Ouro", "7 Esferas"].map((x, i) => (
          <span key={x} className={`rounded px-3 py-1 ${i === 1 ? "bg-gold font-semibold text-[#09122c]" : "text-muted"}`}>{x}</span>
        ))}
      </div>
      <div className="p-6">
        <div className="flex items-baseline justify-between">
          <p className="display text-2xl">Março</p>
          <span className="display text-3xl text-gold">8</span>
        </div>
        <p className="text-sm text-muted">Mês de colheita · fechar acordos, cobrar, negociar</p>
        <div className="mt-4 space-y-2 text-sm">
          {["Fechar o orçamento com o cliente", "Pedir o aumento que venho adiando", "Guardar 10% do que entrar"].map((g, i) => (
            <div key={g} className="flex items-center gap-3 rounded border border-line px-3 py-2">
              <span className={`grid size-5 place-items-center rounded border ${i === 0 ? "border-gold bg-gold text-[#09122c]" : "border-line"}`}>{i === 0 ? "✓" : ""}</span>
              <span className={i === 0 ? "text-muted line-through" : ""}>{g}</span>
            </div>
          ))}
        </div>
        <p className="mt-4 text-sm text-gold">Dia de Ouro: 8 de março · assinar e negociar</p>
      </div>
      <p className="border-t border-line px-6 py-3 text-xs text-muted">Exemplo ilustrativo do painel. O seu é gerado com a sua data.</p>
    </div>
  );
}

const FAQ: [string, string][] = [
  ["Meu ano muda mesmo no meu aniversário?", "Sim. Pelo método NPS, o seu Ano Pessoal se renova no dia do seu aniversário, não no Réveillon. Quem faz aniversário em outubro passa quase todo 2027 ainda na energia de 2026. O seu Mapa considera isso mês a mês."],
  ["2027 é ano 2 ou ano 11?", "2+0+2+7 soma 11, um número mestre: esse é o Ano Universal, o clima do ano para todo mundo. O que muda a sua vida é o seu Ano Pessoal, que cruza o 2027 com a sua data de nascimento e vai de 1 a 9."],
  ["Por que outra calculadora me deu outro número?", "Existem várias escolas. Usamos a numerologia pitagórica pelo método NPS. A diferença mais comum é a regra do aniversário: muitas calculadoras ignoram que, até o seu aniversário, você ainda vive o ciclo anterior."],
  ["Numerologia vai contra a minha fé?", "Do jeito que trabalhamos, não. Numerologia aqui não é religião nem adivinhação: é uma ferramenta de autoconhecimento e planejamento, uma conta com a sua data de nascimento. Temos alunos de todas as crenças."],
  ["É uma previsão do futuro?", "Não. A numerologia não diz o que vai acontecer: ela mostra o terreno, se o seu ciclo pede para começar, construir ou encerrar. Quem caminha é você."],
  ["Como eu recebo o meu Mapa?", "Assim que o pagamento é confirmado, o seu painel abre na hora e você recebe um e-mail com o link de acesso para voltar quando quiser."],
  ["Como eu pago? Tem assinatura?", "Pix ou cartão, em pagamento único. Não é assinatura: nada se renova e nada mais é cobrado."],
  ["E se não fizer sentido para mim?", `Você tem ${GUARANTEE_DAYS} dias de garantia incondicional. É só responder o e-mail da compra e devolvemos 100% do valor.`],
];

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
    <div className="mt-8">
      <p className="text-xs uppercase tracking-[0.2em] text-muted">O Ano Universal 11 começa em</p>
      <div className="mt-2 flex gap-2">
        {parts.map(([v, l]) => (
          <div key={l} className="w-16 rounded border border-line py-2 text-center">
            <p className="display text-2xl tabular-nums">{v === null ? "--" : String(v).padStart(2, "0")}</p>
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
  return <div ref={ref} className={`reveal h-full ${on ? "in" : ""}`} style={{ transitionDelay: `${delay}ms` }}>{children}</div>;
}

const ROWS: [string, number][] = [
  ["Seu Ano Pessoal 2027 a fundo", 0],
  ["Amor, trabalho, dinheiro e mundo interior", 0],
  ["Seu grande desafio + afirmação do ano", 0],
  ["Painel mês a mês com as suas metas", 1],
  ["Seus 11 Dias de Ouro", 1],
  ["Mapa das 7 Esferas (R$ 47 sozinho)", 2],
  ["Compatibilidade 2027 sem limite", 2],
  ["Seu ciclo de 9 anos (2026–2034)", 2],
];

function Compare({ onBuy, ready }: { onBuy: (t: TierInfo) => void; ready: boolean }) {
  return (
    <div className="mx-auto mt-14 max-w-3xl">
      <p className="label text-center">Compare</p>
      <div className="card mt-4 overflow-hidden p-0">
        <table className="w-full table-fixed text-sm">
          <thead>
            <tr className="border-b border-line">
              <th className="w-[40%] p-3 text-left font-normal text-muted" />
              {TIERS.map((t, i) => (
                <th key={t.key} className={`px-1 py-3 text-center ${i === 1 ? "bg-gold/10" : ""}`}>
                  <span className="display block text-base leading-tight">{t.name}</span>
                  <span className="display text-xl text-gold">R${t.price}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ROWS.map(([label, from]) => (
              <tr key={label} className="border-b border-line last:border-0">
                <td className="p-3 text-[13px] leading-snug">{label}</td>
                {TIERS.map((t, i) => (
                  <td key={t.key} className={`px-1 py-2 text-center ${i === 1 ? "bg-gold/10" : ""}`}>
                    {i >= from ? <span className="text-gold">✓</span> : <span className="text-muted/40">—</span>}
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <td />
              {TIERS.map((t, i) => (
                <td key={t.key} className={`px-1 py-3 text-center ${i === 1 ? "bg-gold/10" : ""}`}>
                  <button onClick={() => onBuy(t)} className={`w-full rounded px-1 py-2 text-[12px] font-bold ${i === 1 ? "bg-gold text-[#09122c]" : "border border-line text-paper"}`}>
                    {ready ? "Escolher" : "Calcular"}
                  </button>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
}
