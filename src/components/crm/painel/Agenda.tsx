import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

// Ver nota em Home.tsx: painel_* fora do types.ts gerado.
const db = supabase as any;

type Tarefa = {
  id: string;
  titulo: string;
  detalhe: string | null;
  status: string;
  prioridade: number;
  prazo: string | null;
  frente_id: string | null;
};
type Frente = { id: string; nome: string };

export default function Agenda() {
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [frentes, setFrentes] = useState<Frente[]>([]);
  const [novo, setNovo] = useState('');

  async function carregar() {
    const [t, f] = await Promise.all([
      db
        .from('painel_tarefas')
        .select('id,titulo,detalhe,status,prioridade,prazo,frente_id')
        .eq('dono', 'do_ceo')
        .in('status', ['aberta', 'fazendo'])
        .order('prioridade')
        .order('criada_em'),
      db.from('painel_frentes').select('id,nome').order('ordem'),
    ]);
    setTarefas((t.data as Tarefa[]) ?? []);
    setFrentes((f.data as Frente[]) ?? []);
  }

  useEffect(() => {
    void carregar();
  }, []);

  async function concluir(id: string) {
    setTarefas((xs) => xs.filter((x) => x.id !== id));
    await db
      .from('painel_tarefas')
      .update({ status: 'feita', concluida_em: new Date().toISOString() })
      .eq('id', id);
  }

  async function adicionar(e: React.FormEvent) {
    e.preventDefault();
    const titulo = novo.trim();
    if (!titulo) return;
    setNovo('');
    await db.from('painel_tarefas').insert({ titulo, dono: 'do_ceo' });
    void carregar();
  }

  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold text-slate-100">Minha agenda</h1>
      <p className="mb-6 text-sm text-slate-500">
        O que depende de você. Os agentes também escrevem aqui quando precisam da sua mão.
      </p>

      <form onSubmit={adicionar} className="mb-6 flex gap-2">
        <input
          value={novo}
          onChange={(e) => setNovo(e.target.value)}
          placeholder="Anotar uma coisa pra fazer…"
          className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-amber-300/50"
        />
        <button className="rounded-lg border border-white/10 px-4 text-sm text-slate-300 hover:border-amber-300/40">
          Anotar
        </button>
      </form>

      {tarefas.length === 0 ? (
        <p className="text-sm text-slate-500">Nada pendente. Aproveita.</p>
      ) : (
        <ul className="space-y-2">
          {tarefas.map((t) => (
            <li
              key={t.id}
              className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4"
            >
              <button
                onClick={() => concluir(t.id)}
                title="Marcar como feita"
                className="mt-0.5 h-4 w-4 shrink-0 rounded border border-slate-500 hover:border-amber-300 hover:bg-amber-300/20"
              />
              <div className="min-w-0">
                <div className="text-sm text-slate-100">{t.titulo}</div>
                {t.detalhe && <div className="mt-1 text-xs text-slate-500">{t.detalhe}</div>}
                <div className="mt-1 flex gap-3 text-[11px] text-slate-600">
                  {t.frente_id && <span>{frentes.find((f) => f.id === t.frente_id)?.nome}</span>}
                  {t.prazo && <span>até {new Date(t.prazo + 'T12:00:00').toLocaleDateString('pt-BR')}</span>}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
