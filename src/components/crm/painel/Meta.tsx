import { formatar, type Unidade } from './formato';

/** Barra de meta do mes: o quanto do alvo ja foi feito. */
export default function Meta({
  feito,
  alvo,
  unidade,
}: {
  feito: number;
  alvo: number;
  unidade: Unidade;
}) {
  const pct = alvo > 0 ? Math.min(100, (feito / alvo) * 100) : 0;
  return (
    <div className="mt-2">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full ${pct >= 100 ? 'bg-emerald-400' : 'bg-amber-300'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="mt-1 text-[11px] text-slate-500">
        {Math.round(pct)}% da meta de {formatar(alvo, unidade)}
      </div>
    </div>
  );
}
