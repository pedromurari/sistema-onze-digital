"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MONTHS } from "@/lib/copy";
import { trackPurchase } from "@/lib/track";
import PrintButton from "@/components/PrintButton";
import Imprint from "@/components/Imprint";
import {
  CHALLENGE, DESTINY, GROUPS, IMAGE, MANIFIESTO, MONEY, MONEY_MONTH, QUIZ, TONE_LABEL, TRIAD, TRIAD_TEXT,
  key, prosperityMap, type Group,
} from "@/lib/prosperidad";

const M = MONTHS.pt;

/** Entrega do upsell "Mapa da Prosperidade 2027" (full) e do downsell "Seu Número do Dinheiro 2027". */
export default function ProsperidadView({ full }: { full: boolean }) {
  const q = useSearchParams();
  const c = new URLSearchParams(q.get("custom") ?? "");
  const [name, setName] = useState("");
  const [birth, setBirth] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    const [d, m] = (c.get("d") ?? "").split("-");
    const y = c.get("y");
    if (d && m && y) setBirth(`${y}-${m}-${d}`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    trackPurchase(full ? 27 : 12, q.get("order_id") ?? undefined, full ? "prosperidad" : "dinero");
  }, [q, full]);

  const ok = name.trim().split(/\s+/).length >= 2 && /^\d{4}-\d{2}-\d{2}$/.test(birth);
  const [y, m, d] = birth.split("-").map(Number);

  return (
    <main lang="pt-BR" className="mx-auto max-w-2xl px-5 py-10">
      <header className="text-center">
        <p className="label">Instituto Despertamente · Método NPS</p>
        <h1 className="display mt-3 text-4xl sm:text-5xl">{full ? "Seu Mapa da Prosperidade 2027" : "Seu Número do Dinheiro 2027"}</h1>
        {!done && <p className="mx-auto mt-3 max-w-md text-muted">Digite seu nome completo de nascimento e sua data. Calculamos o seu mapa na hora.</p>}
      </header>

      {!done ? (
        <form className="no-print card mx-auto mt-8 max-w-md space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); if (ok) setDone(true); }}>
          <label className="block text-sm">
            Seu nome completo de nascimento (como aparece na sua certidão de nascimento)
            <input className="field mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ex.: Ana Paula Souza Lima" />
          </label>
          <label className="block text-sm">
            Sua data de nascimento
            <input type="date" className="field mt-1" value={birth} onChange={(e) => setBirth(e.target.value)} />
          </label>
          <button className="btn w-full" disabled={!ok}>Ver meu mapa</button>
        </form>
      ) : (
        <Doc name={name.trim()} birth={{ day: d, month: m, year: y }} full={full} />
      )}

      <p className="mt-12 text-center text-xs text-muted">Conteúdo de autoconhecimento e entretenimento. Não substitui orientação financeira nem profissional.</p>
      <Imprint />
    </main>
  );
}

function Section({ n, label, title, children }: { n: string; label: string; title: string; children: React.ReactNode }) {
  return (
    <section className="mt-14 break-before-page">
      <p className="label">{n} · {label}</p>
      <h2 className="display mt-2 text-3xl sm:text-4xl">{title}</h2>
      <div className="mt-5 space-y-4 leading-relaxed">{children}</div>
    </section>
  );
}

const Big = ({ n }: { n: number }) => (
  <div className="relative mx-auto my-6 grid size-40 place-items-center">
    <div className="glow absolute -inset-4 rounded-full" />
    <div className="absolute inset-0 rounded-full border border-dashed border-gold/50" />
    <span className="display shimmer relative text-8xl font-semibold leading-none">{n}</span>
  </div>
);

function Doc({ name, birth, full }: { name: string; birth: { day: number; month: number; year: number }; full: boolean }) {
  const p = prosperityMap(name, birth);
  const money = MONEY[key(p.money)];
  const g = GROUPS[p.dominant];
  let i = 0;
  const num = () => String(++i).padStart(2, "0");

  return (
    <article className="rise mt-10">
      {/* Capa */}
      <div className="card border-gold/40 p-6 text-center">
        <p className="text-sm text-muted">{name} · {String(birth.day).padStart(2, "0")}/{String(birth.month).padStart(2, "0")}/{birth.year}</p>
        <div className={`mt-5 grid gap-2 ${full ? "grid-cols-3 sm:grid-cols-5" : "grid-cols-2"}`}>
          {[["Dinheiro", p.money], ...(full ? [["Motivo", p.soul], ["Atitude", p.expression], ["Permissão", p.destiny], ["Imagem", p.image]] : [["Perfil", g.title.split(" ·")[0]]])].map(([l, v]) => (
            <div key={String(l)} className="rounded-xl border border-line px-2 py-3">
              <p className="display text-3xl text-gold-2">{v}</p>
              <p className="text-[10px] uppercase tracking-wider text-muted">{l}</p>
            </div>
          ))}
        </div>
        <p className="display mt-6 text-2xl italic text-gold-2">«A prosperidade é um estado de espírito.»</p>
        <p className="mt-1 text-xs text-muted">Rodrygo Murari · Método NPS</p>
      </div>

      <div className="no-print mt-6 text-center"><PrintButton label="Salvar em PDF" /></div>

      {full && (
        <Section n={num()} label="Antes de começar" title="Quem vive os seus números vive uma vida mais próspera">
          <p>Este mapa não é uma previsão. É uma leitura de como o seu nome e a sua data de nascimento marcam a sua relação com o dinheiro: o que move você, como você ganha, o que você se permite receber e onde você trava.</p>
          <p>Ele é baseado no método NPS (Numerologia Pitagórica Sistêmica) de Rodrygo Murari, que une a numerologia pitagórica ao olhar sistêmico: o que fazemos com o dinheiro também tem a ver com a história da nossa família.</p>
          <p>Leia com calma, faça suas anotações e volte a ele todo mês. No final, você tem o seu calendário do dinheiro de 2027 e um ritual de 7 dias para ativar o seu talento.</p>
        </Section>
      )}

      <Section n={num()} label="Seu Número Pessoal do Dinheiro" title={money.title}>
        <Big n={p.money} />
        <p className="text-center text-sm text-muted">Dia {birth.day} + mês {birth.month} → {p.money} · <span className="text-gold-2">{TONE_LABEL[money.tone]}</span></p>
        <ul className="space-y-2">{money.traits.map((t) => <li key={t} className="flex gap-3"><span className="text-gold">✦</span><span>{t}</span></li>)}</ul>
        <div className="card p-5"><p className="label">O que trava você</p><p className="mt-2">{money.blocks}</p></div>
        <div className="card border-gold/40 p-5">
          <p className="label">Suas 3 práticas</p>
          <ol className="mt-2 list-decimal space-y-1 pl-5">{money.practice.map((t) => <li key={t}>{t}</li>)}</ol>
        </div>
        <p className="display text-center text-2xl italic text-gold-2">«{money.affirmation}»</p>
      </Section>

      {full && (
        <Section n={num()} label="A Tríade da Prosperidade" title="Motivo, Atitude e Permissão">
          <p>Três números do seu mapa dizem para que você quer o dinheiro, como você o ganha e quanto você se permite receber. Quando os três estão alinhados, a prosperidade deixa de ser luta.</p>
          {(["motivo", "actitud", "permiso"] as const).map((k) => {
            const v = k === "motivo" ? p.soul : k === "actitud" ? p.expression : p.destiny;
            return (
              <div key={k} className="card flex gap-5 p-5">
                <span className="display text-6xl leading-none text-gold-2">{v}</span>
                <div>
                  <p className="display text-2xl">{TRIAD[k].label}</p>
                  <p className="text-xs text-muted">{TRIAD[k].calc}</p>
                  <p className="mt-2 text-sm text-muted">{TRIAD[k].lead}</p>
                  <p className="mt-2">{TRIAD_TEXT[k][key(v)] ?? TRIAD_TEXT[k][String(v % 9 || 9)]}</p>
                </div>
              </div>
            );
          })}
        </Section>
      )}

      <Section n={num()} label="Seu perfil com o dinheiro" title={g.title}>
        <p className="text-sm text-muted">Calculado com {full ? "os 5 números do seu mapa" : "os seus números"}: {GROUPS.hacedor.title.split(" ·")[0]} {p.count.hacedor} · {GROUPS.controlador.title.split(" ·")[0]} {p.count.controlador} · {GROUPS.disfrutador.title.split(" ·")[0]} {p.count.disfrutador}</p>
        <p>{g.lead}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="card p-5"><p className="label">Seus desafios</p><p className="mt-2">{g.challenges}</p></div>
          <div className="card p-5"><p className="label">Visão sistêmica</p><p className="mt-2">{g.systemic}</p></div>
        </div>
        <div className="card border-gold/40 p-5">
          <p><span className="text-gold-2">Risco:</span> {g.risk}</p>
          <p className="mt-2"><span className="text-gold-2">Pergunta-chave:</span> {g.tip}</p>
          <p className="mt-2"><span className="text-gold-2">Exercício:</span> {g.exercise}</p>
        </div>
        {p.absent.length > 0 && (
          <p>O grupo que falta no seu mapa: <strong className="text-gold-2">{p.absent.map((a) => GROUPS[a].title.split(" ·")[0]).join(" e ")}</strong>. É a energia que mais vale a pena você integrar. {GROUPS[p.absent[0]].exercise}</p>
        )}
        <Quiz numbers={p.dominant} />
        <p className="italic text-muted">O caminho do meio é sempre o melhor. Integre os três arquétipos: honre o ancestral que fez, o que cuidou e o que celebrou. Todos têm lugar no seu sistema e dentro de você.</p>
      </Section>

      {full && (
        <>
          <Section n={num()} label="Seu Caminho de Destino" title={DESTINY[String(p.destiny)]?.title ?? ""}>
            <Big n={p.destiny} />
            <p>{DESTINY[String(p.destiny)]?.text}</p>
            <p className="display text-center text-2xl italic text-gold-2">«{DESTINY[String(p.destiny)]?.quote}»</p>
            <p className="text-sm text-muted">Se você não sabe aonde vai, qualquer caminho serve. O seu número de destino acompanha você até o fim.</p>
          </Section>

          <Section n={num()} label="Os desafios da sua caminhada" title="Três lições que a vida repete para você">
            <p className="text-sm text-muted">São calculados subtraindo dia, mês e ano do seu nascimento. O terceiro é o desafio maior: o que mais pesa.</p>
            {([["Primeiro desafio", p.challenges.first], ["Segundo desafio", p.challenges.second], ["Desafio maior", p.challenges.major]] as const).map(([l, v]) => (
              <div key={l} className={`card flex gap-5 p-5 ${l === "Desafio maior" ? "border-gold/50" : ""}`}>
                <span className="display text-5xl leading-none text-gold-2">{v}</span>
                <div><p className="label">{l}</p><p className="display mt-1 text-2xl">{CHALLENGE[String(v)].title}</p><p className="mt-1">{CHALLENGE[String(v)].text}</p></div>
              </div>
            ))}
            <p className="italic text-muted">Quem conhece os outros é sábio; quem conhece a si mesmo é iluminado.</p>
          </Section>

          <Section n={num()} label="Seu Número de Imagem" title="A máscara que você usa no mundo">
            <Big n={p.image} />
            <p>Seu Número de Imagem (as consoantes do seu nome) é a energia que você projeta: a primeira impressão que você causa, muitas vezes diferente da sua essência. No dinheiro isso importa: as pessoas compram de quem transmite confiança.</p>
            <p>Você projeta <strong className="text-gold-2">{IMAGE[String(p.image)].projects}</strong>.</p>
            <div className="card p-5"><p className="label">Como as pessoas veem você</p><p className="mt-2">{IMAGE[String(p.image)].traits}</p></div>
            <div className="card p-5"><p className="label">Seu estilo</p><p className="mt-2">{IMAGE[String(p.image)].style}</p></div>
            <div className="card border-gold/40 p-5"><p className="label">Como se projetar no positivo</p><p className="mt-2">{IMAGE[String(p.image)].tip}</p></div>
            <p className="display text-center text-2xl italic text-gold-2">«Quem não joga o anzol não pega o peixe.»</p>
          </Section>
        </>
      )}

      <Section n={num()} label="Seu calendário do dinheiro 2027" title="O que fazer com o dinheiro a cada mês">
        <p className="text-sm text-muted">De acordo com o seu Mês Pessoal. Antes do seu aniversário, você ainda vive a energia de 2026.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {p.months.map((pm, idx) => {
            const mm = MONEY_MONTH[pm];
            const hot = pm === 8 || pm === 1;
            return (
              <div key={idx} className={`card flex gap-4 p-4 ${hot ? "border-gold/60" : ""}`}>
                <div className="w-14 shrink-0 text-center"><p className="text-xs text-muted">{M[idx].slice(0, 3)}</p><p className="display text-3xl text-gold-2">{pm}</p></div>
                <div><p className="font-semibold">{hot ? "★ " : ""}{mm.tag}</p><p className="text-sm text-muted">{mm.action}</p></div>
              </div>
            );
          })}
        </div>
      </Section>

      {full && (
        <Section n={num()} label="Ritual de 7 dias" title="O Manifesto do Talento">
          <p>7 dias, uma leitura consciente por dia. Sete dias são um ciclo completo de assimilação: o inconsciente precisa de repetição e de intervalo. Não é decorar; é descer da mente para o corpo.</p>
          <div className="card border-gold/40 p-6">
            {MANIFIESTO.split("\n").map((l) => <p key={l} className="display text-xl leading-snug">{l}</p>)}
          </div>
          <Days />
        </Section>
      )}

      <div className="no-print mt-12 text-center"><PrintButton label="Salvar em PDF" /></div>
    </article>
  );
}

function Quiz({ numbers }: { numbers: Group }) {
  const [ans, setAns] = useState<(number | null)[]>(QUIZ.map(() => null));
  const done = ans.every((a) => a !== null);
  const tally = [0, 1, 2].map((k) => ans.filter((a) => a === k).length);
  const res: Group = (["hacedor", "controlador", "disfrutador"] as Group[])[tally.indexOf(Math.max(...tally))];
  return (
    <div className="no-print card p-5">
      <p className="label">Teste · O que diz o seu jeito de agir?</p>
      <p className="mt-1 text-sm text-muted">Seus números dizem uma coisa; o seu comportamento pode dizer outra. Responda com sinceridade.</p>
      <ol className="mt-4 space-y-4">
        {QUIZ.map((x, qi) => (
          <li key={x.q}>
            <p className="font-medium">{qi + 1}. {x.q}</p>
            <div className="mt-2 grid gap-1">
              {x.a.map((a, ai) => (
                <button key={a} type="button" onClick={() => setAns(ans.map((v, j) => (j === qi ? ai : v)))}
                  className={`rounded-lg border px-3 py-2 text-left text-sm ${ans[qi] === ai ? "border-gold bg-gold/10" : "border-line"}`}>{a}</button>
              ))}
            </div>
          </li>
        ))}
      </ol>
      {done && (
        <p className="mt-5 rounded-lg bg-gold/10 p-4">
          Seu comportamento é de <strong className="text-gold-2">{GROUPS[res].title.split(" ·")[0]}</strong>.{" "}
          {res === numbers ? "Bate com o seu mapa: você vive a sua energia natural com o dinheiro." : `Seu mapa diz ${GROUPS[numbers].title.split(" ·")[0]}: você está agindo a partir de uma energia que não é a sua de origem. Vale a pena olhar o porquê.`}
        </p>
      )}
    </div>
  );
}

function Days() {
  const [d, setD] = useState<boolean[]>(Array(7).fill(false));
  useEffect(() => { try { const s = localStorage.getItem("manifiesto7"); if (s) setD(JSON.parse(s)); } catch {} }, []);
  const toggle = (i: number) => { const n = d.map((v, j) => (j === i ? !v : v)); setD(n); localStorage.setItem("manifiesto7", JSON.stringify(n)); };
  return (
    <div className="grid grid-cols-7 gap-2">
      {d.map((v, i) => (
        <button key={i} type="button" onClick={() => toggle(i)} className={`rounded-lg border py-3 text-center text-sm ${v ? "border-gold bg-gold text-night" : "border-line"}`}>
          Dia {i + 1}{v ? " ✓" : ""}
        </button>
      ))}
    </div>
  );
}
