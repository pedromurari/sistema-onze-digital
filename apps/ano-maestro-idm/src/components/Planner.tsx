import { MONTHS } from "@/lib/copy";
import { readingFor } from "@/lib/content";
import { goldenDates, personalMonths, personalYear } from "@/lib/numerology";

const GOLD: Record<number, string> = { 1: "Começar, lançar, dar o primeiro passo", 8: "Assinar, negociar, cobrar o justo" };

/** Bump: planner imprimível de 2027, mês a mês, com a regra do aniversário e os Dias de Ouro. */
export default function Planner({ name, birth }: { name: string; birth: { day: number; month: number; year: number } }) {
  const r = readingFor("pt");
  const months = personalMonths(birth);
  const gold = goldenDates(birth);
  const py = personalYear(birth).number;
  return (
    <section className="rise mt-10 space-y-6">
      <div className="card p-6 text-center">
        <p className="label">{name} · Ano Pessoal {py} a partir do seu aniversário ({String(birth.day).padStart(2, "0")}/{String(birth.month).padStart(2, "0")})</p>
        <h2 className="display mt-2 text-3xl">Seus 11 Dias de Ouro de 2027</h2>
        <ul className="mt-4 grid gap-2 text-left sm:grid-cols-2">
          {gold.map((g) => (
            <li key={`${g.month}-${g.day}`} className="flex gap-3">
              <span className="display w-16 text-xl text-gold-2">{String(g.day).padStart(2, "0")}/{String(g.month).padStart(2, "0")}</span>
              <span className="text-sm">{GOLD[g.pDay]}</span>
            </li>
          ))}
        </ul>
      </div>
      {months.map((m, i) => {
        const t = r.months[String(m)];
        const g = gold.filter((x) => x.month === i + 1);
        return (
          <article key={i} className="card break-inside-avoid p-6">
            <div className="flex items-baseline justify-between">
              <h3 className="display text-3xl">{MONTHS.pt[i]}</h3>
              <span className="display text-4xl text-gold-2">{m}</span>
            </div>
            <p className="text-sm text-muted">Mês Pessoal {m} · {t.name} · {t.keyword}</p>
            {i + 1 === birth.month && <p className="mt-2 text-sm text-gold-2">✦ Seu aniversário: aqui muda o seu Ano Pessoal.</p>}
            <p className="mt-3 leading-relaxed">{t.text}</p>
            <div className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
              <div><p className="label">Faça</p><ul className="mt-1 space-y-1">{t.do.map((x) => <li key={x}>✦ {x}</li>)}</ul></div>
              <div><p className="label">Evite</p><ul className="mt-1 space-y-1">{t.avoid.map((x) => <li key={x}>– {x}</li>)}</ul></div>
            </div>
            {g.length > 0 && <p className="mt-4 text-sm">Dias de Ouro: {g.map((x) => `${x.day}/${x.month}`).join(" · ")}</p>}
            <p className="label mt-5">Meus 3 objetivos do mês</p>
            <div className="mt-2 space-y-5">{[1, 2, 3].map((n) => <div key={n} className="border-b border-line pb-1 text-sm text-muted">{n}.</div>)}</div>
            <p className="label mt-5">Como foi para mim</p>
            <div className="mt-2 h-12 rounded-lg border border-line" />
          </article>
        );
      })}
    </section>
  );
}
