import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { formatar, horaBrasilia, type Unidade } from './formato';

// As tabelas painel_* ainda nao estao no types.ts gerado do CRM, entao o cliente
// tipado nao as conhece. Mesmo cast que o repo ja usa pra tabela fora do types
// (ver AquecimentoChips.tsx) -- a RLS por `painel_ceo` continua sendo quem decide.
const db = supabase as any;

type Frente = {
  id: string;
  slug: string;
  nome: string;
  status: string;
  descricao: string | null;
};
type Metrica = { frente_id: string; chave: string; rotulo: string; unidade: Unidade; ordem: number };
type Snap = { frente_id: string; chave: string; valor: number | null; coletado_em: string };

export default function Home({
  onAbrirFrente,
  onVerDecisoes,
}: {
  onAbrirFrente: (slug: string) => void;
  onVerDecisoes: () => void;
}) {
  const [frentes, setFrentes] = useState<Frente[]>([]);
  const [metricas, setMetricas] = useState<Metrica[]>([]);
  const [snaps, setSnaps] = useState<Snap[]>([]);
  const [pendentes, setPendentes] = useState(0);

  useEffect(() => {
    const hoje = new Date().toISOString().slice(0, 10);
    void (async () => {
      const [f, m, s, d] = await Promise.all([
        db.from('painel_frentes').select('*').order('ordem'),
        db.from('painel_metricas').select('*').order('ordem'),
        db.from('painel_snapshots').select('frente_id,chave,valor,coletado_em').eq('periodo', hoje),
        db.from('painel_decisoes').select('id', { count: 'exact', head: true }).eq('status', 'pendente'),
      ]);
      setFrentes((f.data as Frente[]) ?? []);
      setMetricas((m.data as Metrica[]) ?? []);
      setSnaps((s.data as Snap[]) ?? []);
      setPendentes(d.count ?? 0);
    })();
  }, []);

  return (
    <>
      <div className="mb-6 flex items-end justify-between">
        <h1 className="text-2xl font-semibold text-slate-100">Suas frentes</h1>
        {pendentes > 0 && (
          <button onClick={onVerDecisoes} className="text-sm text-amber-300 hover:underline">
            {pendentes} {pendentes === 1 ? 'decisão esperando você' : 'decisões esperando você'} →
          </button>
        )}
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {frentes.map((f) => {
          const minhas = metricas.filter((m) => m.frente_id === f.id);
          const valores = snaps.filter((s) => s.frente_id === f.id);
          const emMontagem = f.status === 'em_montagem';
          const coletado = valores[0]?.coletado_em ?? null;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => onAbrirFrente(f.slug)}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-5 text-left transition hover:border-amber-300/30"
            >
              <div className="mb-1 flex items-center gap-2">
                <h2 className="font-medium text-slate-100">{f.nome}</h2>
                {emMontagem && (
                  <span className="rounded-full bg-amber-400/15 px-2 py-0.5 text-[11px] text-amber-300">
                    em montagem
                  </span>
                )}
              </div>

              {emMontagem ? (
                // Enquanto nao vendeu, esta frente NUNCA aparece como faturamento R$ 0.
                <p className="mt-3 text-sm text-slate-400">
                  {f.descricao ?? 'Ainda não vendeu. Acompanhe as pendências dentro da frente.'}
                </p>
              ) : minhas.length === 0 ? (
                <p className="mt-3 text-sm text-slate-500">Coletor ainda não construído para esta frente.</p>
              ) : (
                <>
                  <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3">
                    {minhas.slice(0, 4).map((m) => {
                      const v = valores.find((s) => s.chave === m.chave);
                      return (
                        <div key={m.chave}>
                          <div className="text-[11px] uppercase tracking-wide text-slate-500">{m.rotulo}</div>
                          <div className="text-lg text-slate-100">
                            {formatar(v?.valor ?? null, m.unidade)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-4 text-[11px] text-slate-600">
                    atualizado {horaBrasilia(coletado)}
                  </div>
                </>
              )}
            </button>
          );
        })}
      </div>
    </>
  );
}
