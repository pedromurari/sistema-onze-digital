import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { horaBrasilia } from './formato';

/**
 * Time de agentes, agrupado por frente.
 *
 * 11/12/2026: o Pedro pediu pra enxergar "os agentes trabalhando em cada
 * departamento". O banco ja tinha painel_agentes desde o comeco, mas nenhuma
 * tela lia a tabela (so Decisoes, e so pra achar o nome de quem abriu a
 * decisao). Esta pagina e a vitrine: quem existe, em que frente, o que cada um
 * tem permissao de fazer sozinho, quando rodou e quanto gastou no mes.
 *
 * Regra do desenho (migration do painel): "sem teto, agente nao roda". Um
 * agente com teto zero aparece aqui como parado, e e isso que o CEO libera.
 */

// Ver nota em Home.tsx: painel_* fora do types.ts gerado.
const db = supabase as any;

type Frente = { id: string; slug: string; nome: string; status: string; cor: string | null };

type Agente = {
  id: string;
  nome: string;
  departamento: string;
  frente_id: string | null;
  mandato: string | null;
  teto_mensal_centavos: number;
  cron: string | null;
  status: string;
  status_detalhe: string | null;
  ultima_execucao: string | null;
  proxima_execucao: string | null;
};

type Evento = { id: string; agente_id: string | null; tipo: string; mensagem: string; criado_em: string };

const ROTULO: Record<string, { texto: string; classe: string }> = {
  trabalhando: { texto: 'trabalhando', classe: 'bg-emerald-500/15 text-emerald-300' },
  dormindo: { texto: 'dormindo', classe: 'bg-slate-500/15 text-slate-400' },
  em_reuniao: { texto: 'em reunião', classe: 'bg-sky-500/15 text-sky-300' },
  parado: { texto: 'parado', classe: 'bg-amber-500/15 text-amber-300' },
  erro: { texto: 'erro', classe: 'bg-rose-500/15 text-rose-300' },
};

/** Traduz o cron pra uma frase, pro painel nao exigir ler "0 11 * * *". */
function quando(cron: string | null): string {
  if (!cron) return 'sem horário (só quando você chamar)';
  const p = cron.trim().split(/\s+/);
  if (p.length !== 5) return cron;
  const [min, hora, , , semana] = p;
  const h = Number(hora);
  const m = Number(min);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return cron;
  // O banco guarda em UTC; o painel mostra Brasília (UTC-3).
  const hBr = (h - 3 + 24) % 24;
  const relogio = `${String(hBr).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const dias = ['domingo', 'segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado'];
  if (semana === '*') return `todo dia às ${relogio}`;
  const d = Number(semana);
  return Number.isFinite(d) ? `toda ${dias[d % 7]} às ${relogio}` : `${relogio} (${semana})`;
}

export default function Agentes() {
  const [frentes, setFrentes] = useState<Frente[]>([]);
  const [agentes, setAgentes] = useState<Agente[]>([]);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [gasto, setGasto] = useState<Record<string, number>>({});
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    void (async () => {
      const mes = new Date().toISOString().slice(0, 7);
      const [f, a, e, g] = await Promise.all([
        db.from('painel_frentes').select('id,slug,nome,status,cor').order('ordem'),
        db
          .from('painel_agentes')
          .select(
            'id,nome,departamento,frente_id,mandato,teto_mensal_centavos,cron,status,status_detalhe,ultima_execucao,proxima_execucao',
          )
          .order('departamento'),
        db
          .from('painel_eventos')
          .select('id,agente_id,tipo,mensagem,criado_em')
          .order('criado_em', { ascending: false })
          .limit(60),
        db.from('painel_gastos').select('agente_id,centavos').gte('dia', `${mes}-01`),
      ]);
      setFrentes((f.data as Frente[]) ?? []);
      setAgentes((a.data as Agente[]) ?? []);
      setEventos((e.data as Evento[]) ?? []);
      const soma: Record<string, number> = {};
      for (const linha of (g.data as { agente_id: string | null; centavos: number }[]) ?? []) {
        if (linha.agente_id) soma[linha.agente_id] = (soma[linha.agente_id] ?? 0) + linha.centavos;
      }
      setGasto(soma);
      setCarregando(false);
    })();
  }, []);

  if (carregando) return <p className="text-sm text-slate-500">Carregando…</p>;

  const semTeto = agentes.filter((a) => a.teto_mensal_centavos === 0).length;

  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold text-slate-100">Agentes</h1>
      <p className="mb-6 text-sm text-slate-500">
        Quem trabalha em cada frente, o que cada um pode fazer sozinho e quando acorda.
        {semTeto > 0 && (
          <>
            {' '}
            <span className="text-amber-300">
              {semTeto} {semTeto === 1 ? 'agente está' : 'agentes estão'} sem teto de gasto, então{' '}
              {semTeto === 1 ? 'não roda' : 'não rodam'}.
            </span>
          </>
        )}
      </p>

      <div className="space-y-8">
        {frentes.map((f) => {
          const time = agentes.filter((a) => a.frente_id === f.id);
          return (
            <section key={f.id}>
              <div className="mb-3 flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: f.cor ?? '#64748b' }}
                />
                <h2 className="text-sm font-semibold text-slate-200">{f.nome}</h2>
                {f.status !== 'ativa' && (
                  <span className="rounded bg-white/5 px-1.5 py-0.5 text-[11px] text-slate-400">
                    {f.status.replace('_', ' ')}
                  </span>
                )}
                <span className="text-[11px] text-slate-600">
                  {time.length === 0
                    ? 'nenhum agente'
                    : `${time.length} ${time.length === 1 ? 'agente' : 'agentes'}`}
                </span>
              </div>

              {time.length === 0 ? (
                <p className="rounded-lg border border-white/5 bg-white/[0.02] px-4 py-3 text-xs text-slate-500">
                  Nenhum agente nesta frente ainda.
                </p>
              ) : (
                <ul className="grid gap-3 md:grid-cols-2">
                  {time.map((a) => {
                    const r = ROTULO[a.status] ?? ROTULO.dormindo;
                    const gastoMes = gasto[a.id] ?? 0;
                    const meus = eventos.filter((e) => e.agente_id === a.id).slice(0, 3);
                    return (
                      <li
                        key={a.id}
                        className="rounded-lg border border-white/5 bg-white/[0.02] p-4"
                      >
                        <div className="mb-2 flex items-start gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-slate-100">{a.nome}</p>
                            <p className="text-[11px] text-slate-500">{a.departamento}</p>
                          </div>
                          <span
                            className={`ml-auto shrink-0 rounded px-1.5 py-0.5 text-[11px] ${r.classe}`}
                          >
                            {r.texto}
                          </span>
                        </div>

                        {a.mandato && (
                          <p className="mb-3 text-xs leading-relaxed text-slate-400">{a.mandato}</p>
                        )}

                        {a.status_detalhe && (
                          <p className="mb-3 rounded border border-amber-500/20 bg-amber-500/5 px-2 py-1.5 text-[11px] text-amber-200/90">
                            {a.status_detalhe}
                          </p>
                        )}

                        <dl className="grid grid-cols-2 gap-y-1 text-[11px]">
                          <dt className="text-slate-600">Acorda</dt>
                          <dd className="text-right text-slate-400">{quando(a.cron)}</dd>
                          <dt className="text-slate-600">Rodou</dt>
                          <dd className="text-right text-slate-400">
                            {horaBrasilia(a.ultima_execucao)}
                          </dd>
                          <dt className="text-slate-600">Gasto no mês</dt>
                          <dd className="text-right text-slate-400">
                            {(gastoMes / 100).toLocaleString('pt-BR', {
                              style: 'currency',
                              currency: 'BRL',
                            })}
                            <span className="text-slate-600">
                              {' '}
                              /{' '}
                              {a.teto_mensal_centavos === 0
                                ? 'sem teto'
                                : (a.teto_mensal_centavos / 100).toLocaleString('pt-BR', {
                                    style: 'currency',
                                    currency: 'BRL',
                                  })}
                            </span>
                          </dd>
                        </dl>

                        {meus.length > 0 && (
                          <ul className="mt-3 space-y-1 border-t border-white/5 pt-2">
                            {meus.map((e) => (
                              <li key={e.id} className="text-[11px] text-slate-500">
                                <span className="text-slate-600">
                                  {horaBrasilia(e.criado_em).slice(0, -3)}
                                </span>{' '}
                                {e.mensagem}
                              </li>
                            ))}
                          </ul>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </>
  );
}
