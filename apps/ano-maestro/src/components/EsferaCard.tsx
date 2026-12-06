import { ESF, type Esfera } from "@/lib/esferas";

export default function EsferaCard({ e }: { e: Esfera }) {
  const color = ESF.colorHex[String(e.n)] ?? "#c9a45c";
  return (
    <article className="card p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="label">{e.symbol} {e.title}</p>
          <h3 className="display mt-1 text-2xl">{ESF.titulos[String(e.n)]}</h3>
        </div>
        <span className="display text-6xl leading-none" style={{ color }}>{e.n}</span>
      </div>
      <p className="mt-2 text-sm italic text-muted">{e.intro}</p>
      <p className="mt-2 text-sm text-muted">{ESF.essencias[String(e.n)]}</p>
      <div className="reading mt-4" dangerouslySetInnerHTML={{ __html: ESF.leituras[String(e.n)][e.ctx] }} />
      {e.mantra && <p className="display mt-4 text-center text-xl text-gold-2">{e.mantra}</p>}
    </article>
  );
}
