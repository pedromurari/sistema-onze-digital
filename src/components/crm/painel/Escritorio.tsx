import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import Reuniao from './Reuniao';
import { reais, rotuloDe, type Agente, type Evento, type Frente, type Tarefa } from './sala';

// Ver nota em Home.tsx: painel_* fora do types.ts gerado.
const db = supabase as any;

/**
 * O escritório dos agentes — a planta, não a lista.
 *
 * 11/12/2026: a aba Agentes era uma lista chapada e o Pedro reclamou exatamente
 * disso ("cadê os squads visualmente? eu vendo o escritório deles?"). Então o
 * desenho virou prédio: cada frente é um andar (faixa), cada departamento dentro
 * dela é uma sala, e cada agente é um crachá na parede da sala. O detalhe de
 * cada agente, que antes ficava espalhado na lista, mudou pra dentro da reunião
 * — porque é lá que ele mexe, e não só lê.
 *
 * Regra do desenho (migration do painel): "sem teto, agente não roda". Sala sem
 * nenhum teto liberado aparece visivelmente parada; liberar o teto é a ação
 * principal da reunião.
 */

type Sala = { departamento: string; agentes: Agente[] };

export default function Escritorio() {
  const [frentes, setFrentes] = useState<Frente[]>([]);
  const [agentes, setAgentes] = useState<Agente[]>([]);
  const [tarefas, setTarefas] = useState<Tarefa[]>([]);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [gasto, setGasto] = useState<Record<string, number>>({});
  const [carregando, setCarregando] = useState(true);
  const [aberta, setAberta] = useState<{ frenteId: string; departamento: string } | null>(null);
  const [novaSala, setNovaSala] = useState<string | null>(null);
  const [formNova, setFormNova] = useState({ departamento: '', nome: '' });

  const carregar = useCallback(async () => {
    const mes = new Date().toISOString().slice(0, 7);
    const [f, a, t, e, g] = await Promise.all([
      db.from('painel_frentes').select('id,slug,nome,status,descricao,cor').order('ordem'),
      db
        .from('painel_agentes')
        .select(
          'id,nome,departamento,frente_id,mandato,teto_mensal_centavos,cron,status,status_detalhe,ultima_execucao,proxima_execucao',
        )
        .order('departamento')
        .order('nome'),
      db
        .from('painel_tarefas')
        .select('id,agente_id,frente_id,titulo,detalhe,status,prioridade,prazo,criada_em')
        .eq('dono', 'do_agente')
        .in('status', ['aberta', 'fazendo'])
        .order('prioridade')
        .order('criada_em'),
      db
        .from('painel_eventos')
        .select('id,agente_id,tipo,mensagem,criado_em')
        .order('criado_em', { ascending: false })
        .limit(200),
      db.from('painel_gastos').select('agente_id,centavos').gte('dia', `${mes}-01`),
    ]);
    setFrentes((f.data as Frente[]) ?? []);
    setAgentes((a.data as Agente[]) ?? []);
    setTarefas((t.data as Tarefa[]) ?? []);
    setEventos((e.data as Evento[]) ?? []);
    const soma: Record<string, number> = {};
    for (const linha of (g.data as { agente_id: string | null; centavos: number }[]) ?? []) {
      if (linha.agente_id) soma[linha.agente_id] = (soma[linha.agente_id] ?? 0) + linha.centavos;
    }
    setGasto(soma);
    setCarregando(false);
  }, []);

  useEffect(() => {
    void carregar();
  }, [carregar]);

  /** Agrupa o time da frente por departamento — é isso que desenha as salas. */
  function salasDa(frenteId: string | null): Sala[] {
    const time = agentes.filter((a) => a.frente_id === frenteId);
    const mapa = new Map<string, Agente[]>();
    for (const a of time) {
      const atual = mapa.get(a.departamento) ?? [];
      atual.push(a);
      mapa.set(a.departamento, atual);
    }
    return [...mapa.entries()]
      .map(([departamento, lista]) => ({ departamento, agentes: lista }))
      .sort((x, y) => x.departamento.localeCompare(y.departamento, 'pt-BR'));
  }

  async function criarSala(frenteId: string) {
    const departamento = formNova.departamento.trim();
    const nome = formNova.nome.trim();
    if (!departamento || !nome) return;
    // Departamento é texto livre no agente: não existe tabela de departamento,
    // então a sala nasce junto com o primeiro agente que mora nela.
    await db.from('painel_agentes').insert({
      nome,
      departamento,
      frente_id: frenteId,
      teto_mensal_centavos: 0,
      status: 'parado',
    });
    setFormNova({ departamento: '', nome: '' });
    setNovaSala(null);
    await carregar();
  }

  /**
   * As tarefas da sala.
   *
   * `painel_tarefas.dono` só aceita 'do_ceo'/'do_agente' (check da migration),
   * então não existe coluna de departamento: a sala se reconhece de duas formas
   * — a tarefa é de um agente que mora nela, ou veio da pauta daquela reunião,
   * que marca o departamento na primeira linha do detalhe.
   */
  function tarefasDa(frenteId: string, departamento: string, time: Agente[]): Tarefa[] {
    return tarefas.filter(
      (t) =>
        (t.agente_id && time.some((a) => a.id === t.agente_id)) ||
        (t.frente_id === frenteId && (t.detalhe ?? '').startsWith(`Reunião · ${departamento}`)),
    );
  }

  if (carregando) return <p className="text-sm text-slate-500">Carregando…</p>;

  const semTeto = agentes.filter((a) => a.teto_mensal_centavos === 0).length;
  const semFrente = agentes.filter((a) => a.frente_id === null);
  const frenteAberta = aberta ? frentes.find((f) => f.id === aberta.frenteId) : null;
  const agentesAbertos = aberta
    ? agentes.filter((a) => a.frente_id === aberta.frenteId && a.departamento === aberta.departamento)
    : [];

  return (
    <>
      <h1 className="mb-1 text-2xl font-semibold text-slate-100">Escritório</h1>
      <p className="mb-6 text-sm text-slate-500">
        Cada faixa é uma frente, cada sala é um departamento. Clique na sala pra fazer a reunião:
        dar o mandato, liberar o teto e passar a pauta.
        {semTeto > 0 && (
          <>
            {' '}
            <span className="text-amber-300">
              {semTeto} {semTeto === 1 ? 'agente está' : 'agentes estão'} sem teto, então{' '}
              {semTeto === 1 ? 'não roda' : 'não rodam'}.
            </span>
          </>
        )}
      </p>

      <div className="space-y-6">
        {frentes.map((f) => {
          const salas = salasDa(f.id);
          return (
            <section
              key={f.id}
              className="overflow-hidden rounded-xl border border-white/10 bg-white/[0.02]"
            >
              <header
                className="flex flex-wrap items-center gap-2 border-b border-white/5 px-4 py-3"
                style={{ background: `${f.cor ?? '#64748b'}14` }}
              >
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: f.cor ?? '#64748b' }}
                />
                <h2 className="text-sm font-semibold text-slate-100">{f.nome}</h2>
                {f.status !== 'ativa' && (
                  <span className="rounded bg-white/5 px-1.5 py-0.5 text-[11px] text-slate-400">
                    {f.status.replace('_', ' ')}
                  </span>
                )}
                <span className="text-[11px] text-slate-500">
                  {salas.length === 0
                    ? 'nenhuma sala'
                    : `${salas.length} ${salas.length === 1 ? 'sala' : 'salas'}`}
                </span>
                <button
                  onClick={() => setNovaSala(novaSala === f.id ? null : f.id)}
                  className="ml-auto rounded-lg border border-white/10 px-3 py-1 text-xs text-slate-300 hover:border-amber-300/40"
                >
                  Novo departamento
                </button>
              </header>

              {novaSala === f.id && (
                <div className="flex flex-wrap gap-2 border-b border-white/5 bg-white/[0.02] px-4 py-3">
                  <input
                    value={formNova.departamento}
                    onChange={(e) => setFormNova((x) => ({ ...x, departamento: e.target.value }))}
                    placeholder="Nome do departamento"
                    className="min-w-[10rem] flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-amber-300/50"
                  />
                  <input
                    value={formNova.nome}
                    onChange={(e) => setFormNova((x) => ({ ...x, nome: e.target.value }))}
                    placeholder="Primeiro agente da sala"
                    className="min-w-[10rem] flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-amber-300/50"
                  />
                  <button
                    onClick={() => void criarSala(f.id)}
                    className="rounded-lg bg-amber-400 px-4 text-sm font-semibold text-[#0a1020]"
                  >
                    Abrir sala
                  </button>
                </div>
              )}

              {salas.length === 0 ? (
                <p className="px-4 py-5 text-xs text-slate-500">
                  Nenhuma sala nesta frente ainda. Abra um departamento e contrate o primeiro agente.
                </p>
              ) : (
                <div className="grid gap-3 p-4 md:grid-cols-2">
                  {salas.map((s) => (
                    <SalaCard
                      key={s.departamento}
                      sala={s}
                      gasto={gasto}
                      abertas={tarefasDa(f.id, s.departamento, s.agentes).length}
                      onEntrar={() => setAberta({ frenteId: f.id, departamento: s.departamento })}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })}

        {/* Agente sem frente não desaparece do escritório: ele fica num andar
            próprio, pra ficar claro que falta decidir de quem ele é. */}
        {semFrente.length > 0 && (
          <section className="overflow-hidden rounded-xl border border-dashed border-white/10">
            <header className="border-b border-white/5 px-4 py-3">
              <h2 className="text-sm font-semibold text-slate-300">Sem frente definida</h2>
              <p className="text-[11px] text-slate-500">
                Estes agentes não estão em nenhuma frente. Decida de quem são.
              </p>
            </header>
            <div className="grid gap-3 p-4 md:grid-cols-2">
              {salasDa(null).map((s) => (
                <SalaCard key={s.departamento} sala={s} gasto={gasto} abertas={0} onEntrar={null} />
              ))}
            </div>
          </section>
        )}
      </div>

      {aberta && frenteAberta && (
        <Reuniao
          frente={frenteAberta}
          departamento={aberta.departamento}
          agentes={agentesAbertos}
          tarefas={tarefasDa(frenteAberta.id, aberta.departamento, agentesAbertos)}
          eventos={eventos
            .filter((e) => agentesAbertos.some((a) => a.id === e.agente_id))
            .slice(0, 12)}
          gasto={gasto}
          onFechar={() => setAberta(null)}
          onMudou={() => void carregar()}
        />
      )}
    </>
  );
}

/** A sala: o squad do departamento, com um crachá por agente. */
function SalaCard({
  sala,
  gasto,
  abertas,
  onEntrar,
}: {
  sala: Sala;
  gasto: Record<string, number>;
  abertas: number;
  onEntrar: (() => void) | null;
}) {
  const liberados = sala.agentes.filter((a) => a.teto_mensal_centavos > 0).length;
  const parada = liberados === 0;
  return (
    <div
      role={onEntrar ? 'button' : undefined}
      tabIndex={onEntrar ? 0 : undefined}
      onClick={onEntrar ?? undefined}
      onKeyDown={(e) => {
        if (onEntrar && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          onEntrar();
        }
      }}
      className={`rounded-xl border p-4 text-left transition ${
        parada
          ? 'border-amber-300/25 bg-amber-400/[0.04]'
          : 'border-white/10 bg-white/[0.03]'
      } ${onEntrar ? 'cursor-pointer hover:border-amber-300/50' : ''}`}
    >
      <div className="mb-3 flex items-center gap-2">
        <h3 className="truncate text-sm font-medium text-slate-100">{sala.departamento}</h3>
        {parada && (
          <span className="shrink-0 rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] text-amber-300">
            sala parada
          </span>
        )}
        <span className="ml-auto shrink-0 text-[11px] text-slate-500">
          {sala.agentes.length} {sala.agentes.length === 1 ? 'agente' : 'agentes'}
        </span>
      </div>

      <ul className="space-y-2">
        {sala.agentes.map((a) => {
          const r = rotuloDe(a.status);
          return (
            <li
              key={a.id}
              className="flex items-center gap-2 rounded-lg border border-white/5 bg-white/[0.03] px-3 py-2"
            >
              <span className={`h-2 w-2 shrink-0 rounded-full ${r.bolinha}`} />
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-slate-100">{a.nome}</p>
                <p className="text-[11px] text-slate-600">{r.texto}</p>
              </div>
              <p className="ml-auto shrink-0 text-right text-[11px] text-slate-500">
                {reais(gasto[a.id] ?? 0)}
                <span className="text-slate-600">
                  {' / '}
                  {a.teto_mensal_centavos === 0 ? 'sem teto' : reais(a.teto_mensal_centavos)}
                </span>
              </p>
            </li>
          );
        })}
      </ul>

      {onEntrar && (
        <p className="mt-3 text-[11px] text-slate-500">
          {parada
            ? 'Entre na sala pra liberar o teto — sem teto ninguém roda.'
            : abertas > 0
              ? `${abertas} ${abertas === 1 ? 'tarefa aberta' : 'tarefas abertas'} · entre pra fazer a reunião`
              : 'Entre pra fazer a reunião'}
        </p>
      )}
    </div>
  );
}
