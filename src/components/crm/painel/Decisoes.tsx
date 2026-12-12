import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { horaBrasilia } from './formato';

// Ver nota em Home.tsx: painel_* fora do types.ts gerado.
const db = supabase as any;

type Decisao = {
  id: string;
  titulo: string;
  contexto: string;
  opcoes: string[] | null;
  recomendacao: string | null;
  urgencia: string;
  criada_em: string;
  agente_id: string | null;
};
type Agente = { id: string; nome: string };

export default function Decisoes() {
  const [itens, setItens] = useState<Decisao[]>([]);
  const [agentes, setAgentes] = useState<Agente[]>([]);
  const [resposta, setResposta] = useState<Record<string, string>>({});

  async function carregar() {
    const [d, a] = await Promise.all([
      db
        .from('painel_decisoes')
        .select('id,titulo,contexto,opcoes,recomendacao,urgencia,criada_em,agente_id')
        .eq('status', 'pendente')
        .order('urgencia')
        .order('criada_em'),
      db.from('painel_agentes').select('id,nome'),
    ]);
    setItens((d.data as Decisao[]) ?? []);
    setAgentes((a.data as Agente[]) ?? []);
  }

  useEffect(() => {
    void carregar();
  }, []);

  async function decidir(id: string, texto: string) {
    if (!texto.trim()) return;
    setItens((xs) => xs.filter((x) => x.id !== id));
    await db
      .from('painel_decisoes')
      .update({ status: 'decidida', resposta: texto.trim(), decidida_em: new Date().toISOString() })
      .eq('id', id);
  }

  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold text-slate-100">Decisões</h1>
      <p className="mb-6 text-sm text-slate-500">
        O que os agentes não podem decidir sozinhos. Enquanto estiver aqui, eles estão parados nisso.
      </p>

      {itens.length === 0 ? (
        <p className="text-sm text-slate-500">Nenhuma decisão esperando você.</p>
      ) : (
        <ul className="space-y-4">
          {itens.map((d) => (
            <li key={d.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-5">
              <div className="flex items-center gap-2">
                {d.urgencia === 'alta' && (
                  <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[11px] text-rose-300">
                    urgente
                  </span>
                )}
                <h2 className="font-medium text-slate-100">{d.titulo}</h2>
              </div>
              <p className="mt-2 whitespace-pre-line text-sm text-slate-400">{d.contexto}</p>

              {d.opcoes && d.opcoes.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {d.opcoes.map((o) => (
                    <button
                      key={o}
                      onClick={() => decidir(d.id, o)}
                      className="rounded-lg border border-white/10 px-3 py-1.5 text-sm text-slate-200 hover:border-amber-300/50"
                    >
                      {o}
                    </button>
                  ))}
                </div>
              )}

              {d.recomendacao && (
                <p className="mt-3 text-sm text-amber-200/80">Recomendação: {d.recomendacao}</p>
              )}

              <div className="mt-4 flex gap-2">
                <input
                  value={resposta[d.id] ?? ''}
                  onChange={(e) => setResposta((r) => ({ ...r, [d.id]: e.target.value }))}
                  placeholder="Ou responde com suas palavras…"
                  className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-amber-300/50"
                />
                <button
                  onClick={() => decidir(d.id, resposta[d.id] ?? '')}
                  className="rounded-lg bg-amber-400 px-4 text-sm font-semibold text-[#0a1020]"
                >
                  Decidir
                </button>
              </div>

              <div className="mt-3 text-[11px] text-slate-600">
                {agentes.find((a) => a.id === d.agente_id)?.nome ?? 'sem agente'} ·{' '}
                {horaBrasilia(d.criada_em)}
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
