import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from '@/components/ui/sheet';
import { horaBrasilia } from './formato';
import {
  paraCampo,
  paraCentavos,
  quando,
  reais,
  rotuloDe,
  type Agente,
  type Evento,
  type Frente,
  type Tarefa,
} from './sala';

// Ver nota em Home.tsx: painel_* fora do types.ts gerado.
const db = supabase as any;

/**
 * A reunião de um departamento — entrar na sala.
 *
 * O Pedro não quis uma lista de agentes pra ler: ele quis parar em cada sala e
 * "fazer o que tem que fazer para eles fazer". Então a sala é onde ele mexe nas
 * três coisas que destravam o time: o mandato (o que o agente pode fazer
 * sozinho), o teto de gasto (sem teto, agente não roda) e a pauta — as ordens,
 * que viram tarefa no banco em vez de ficarem na cabeça dele.
 */
export default function Reuniao({
  frente,
  departamento,
  agentes,
  tarefas,
  eventos,
  gasto,
  onFechar,
  onMudou,
}: {
  frente: Frente;
  departamento: string;
  agentes: Agente[];
  tarefas: Tarefa[];
  eventos: Evento[];
  gasto: Record<string, number>;
  onFechar: () => void;
  onMudou: () => void;
}) {
  const [rascunho, setRascunho] = useState<Record<string, { mandato: string; teto: string }>>({});
  const [salvando, setSalvando] = useState<string | null>(null);
  const [pauta, setPauta] = useState('');
  const [paraQuem, setParaQuem] = useState('');
  const [novoNome, setNovoNome] = useState('');
  const [erro, setErro] = useState<string | null>(null);

  // O rascunho parte do que está no banco, e é recarregado quando a sala troca
  // de agentes — senão o texto de um agente vazaria pro campo de outro.
  useEffect(() => {
    const inicial: Record<string, { mandato: string; teto: string }> = {};
    for (const a of agentes) {
      inicial[a.id] = { mandato: a.mandato ?? '', teto: paraCampo(a.teto_mensal_centavos) };
    }
    setRascunho(inicial);
  }, [agentes]);

  async function salvarAgente(a: Agente) {
    const r = rascunho[a.id];
    if (!r) return;
    const centavos = paraCentavos(r.teto);
    if (centavos === null) {
      setErro(`Teto do ${a.nome} não deu pra entender. Escreva só o valor, por exemplo 1.500,00.`);
      return;
    }
    setErro(null);
    setSalvando(a.id);
    // O status acompanha o teto: liberar dinheiro tira o agente de "parado", e
    // zerar o teto o devolve pra lá. Sem isso a tela mentiria sobre quem roda.
    const status =
      centavos > 0 && a.status === 'parado'
        ? 'dormindo'
        : centavos === 0 && a.status !== 'erro'
          ? 'parado'
          : a.status;
    await db
      .from('painel_agentes')
      .update({ mandato: r.mandato.trim() || null, teto_mensal_centavos: centavos, status })
      .eq('id', a.id);
    setSalvando(null);
    onMudou();
  }

  async function gravarPauta() {
    const linhas = pauta
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (linhas.length === 0) return;
    setErro(null);
    const [titulo, ...resto] = linhas;
    // `dono` só aceita 'do_ceo'/'do_agente' (check da migration), então o
    // departamento fica no detalhe: é o time que recebe a ordem, e o executor
    // é o agente.
    const detalhe = [`Reunião · ${departamento}`, ...resto].join('\n');
    await db.from('painel_tarefas').insert({
      titulo,
      detalhe,
      dono: 'do_agente',
      frente_id: frente.id,
      agente_id: paraQuem || null,
    });
    // Fica registrado na linha do tempo do agente que a ordem veio de reunião.
    const alvos = paraQuem ? agentes.filter((a) => a.id === paraQuem) : agentes;
    if (alvos.length > 0) {
      await db.from('painel_eventos').insert(
        alvos.map((a) => ({
          agente_id: a.id,
          tipo: 'reuniao',
          mensagem: `Reunião do ${departamento}: ${titulo}`,
        })),
      );
    }
    setPauta('');
    setParaQuem('');
    onMudou();
  }

  async function concluir(id: string) {
    await db
      .from('painel_tarefas')
      .update({ status: 'feita', concluida_em: new Date().toISOString() })
      .eq('id', id);
    onMudou();
  }

  async function criarAgente() {
    const nome = novoNome.trim();
    if (!nome) return;
    setErro(null);
    // Nasce parado de propósito: teto zero é teto zero, e a sala precisa mostrar
    // que ele ainda não roda até o CEO liberar o dinheiro aqui mesmo.
    await db.from('painel_agentes').insert({
      nome,
      departamento,
      frente_id: frente.id,
      teto_mensal_centavos: 0,
      status: 'parado',
    });
    setNovoNome('');
    onMudou();
  }

  return (
    <Sheet open onOpenChange={(aberto) => !aberto && onFechar()}>
      <SheetContent
        side="right"
        className="w-full overflow-y-auto border-white/10 bg-[#0a1020] text-slate-300 sm:max-w-xl"
      >
        <SheetHeader>
          <SheetTitle className="text-slate-100">
            Reunião · {departamento} · {frente.nome}
          </SheetTitle>
          <SheetDescription className="text-slate-500">
            Aqui você dá o mandato, libera o teto e passa a pauta. O que você escrever na pauta vira
            tarefa do time.
          </SheetDescription>
        </SheetHeader>

        {erro && (
          <p className="mt-4 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs text-rose-200">
            {erro}
          </p>
        )}

        <section className="mt-6 space-y-4">
          {agentes.map((a) => {
            const r = rotuloDe(a.status);
            const esboco = rascunho[a.id] ?? { mandato: '', teto: '' };
            return (
              <div key={a.id} className="rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <div className="mb-3 flex items-center gap-2">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${r.bolinha}`} />
                  <p className="truncate text-sm font-medium text-slate-100">{a.nome}</p>
                  <span className={`ml-auto shrink-0 rounded px-1.5 py-0.5 text-[11px] ${r.classe}`}>
                    {r.texto}
                  </span>
                </div>

                <label className="block text-[11px] uppercase tracking-wide text-slate-500">
                  Mandato — o que ele pode fazer sozinho
                </label>
                <textarea
                  value={esboco.mandato}
                  onChange={(e) =>
                    setRascunho((x) => ({ ...x, [a.id]: { ...esboco, mandato: e.target.value } }))
                  }
                  rows={3}
                  placeholder="Ex: pode responder lead e marcar reunião; não pode dar desconto."
                  className="mt-1 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs leading-relaxed text-slate-100 outline-none placeholder:text-slate-600 focus:border-amber-300/50"
                />

                <div className="mt-3 flex flex-wrap items-end gap-3">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wide text-slate-500">
                      Teto do mês (R$)
                    </label>
                    <input
                      value={esboco.teto}
                      onChange={(e) =>
                        setRascunho((x) => ({ ...x, [a.id]: { ...esboco, teto: e.target.value } }))
                      }
                      placeholder="0,00"
                      className="mt-1 w-32 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-amber-300/50"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">
                    gastou {reais(gasto[a.id] ?? 0)} neste mês
                  </p>
                  <button
                    onClick={() => void salvarAgente(a)}
                    disabled={salvando === a.id}
                    className="ml-auto rounded-lg bg-amber-400 px-4 py-1.5 text-sm font-semibold text-[#0a1020] disabled:opacity-60"
                  >
                    {salvando === a.id ? 'Salvando…' : 'Salvar'}
                  </button>
                </div>

                {a.teto_mensal_centavos === 0 && (
                  <p className="mt-3 rounded border border-amber-500/20 bg-amber-500/5 px-2 py-1.5 text-[11px] text-amber-200/90">
                    Sem teto, este agente não roda. Defina o teto acima pra liberar.
                  </p>
                )}

                <dl className="mt-3 grid grid-cols-2 gap-y-1 border-t border-white/5 pt-2 text-[11px]">
                  <dt className="text-slate-600">Acorda</dt>
                  <dd className="text-right text-slate-400">{quando(a.cron)}</dd>
                  <dt className="text-slate-600">Rodou</dt>
                  <dd className="text-right text-slate-400">{horaBrasilia(a.ultima_execucao)}</dd>
                </dl>

                {a.status_detalhe && (
                  <p className="mt-2 text-[11px] text-slate-500">{a.status_detalhe}</p>
                )}
              </div>
            );
          })}

          <div className="rounded-xl border border-dashed border-white/10 p-4">
            <label className="block text-[11px] uppercase tracking-wide text-slate-500">
              Novo agente nesta sala
            </label>
            <div className="mt-2 flex gap-2">
              <input
                value={novoNome}
                onChange={(e) => setNovoNome(e.target.value)}
                placeholder={`Nome do agente de ${departamento}`}
                className="flex-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-amber-300/50"
              />
              <button
                onClick={() => void criarAgente()}
                className="rounded-lg border border-white/10 px-4 text-sm text-slate-300 hover:border-amber-300/40"
              >
                Contratar
              </button>
            </div>
          </div>
        </section>

        <section className="mt-7 border-t border-white/5 pt-5">
          <h3 className="text-sm font-semibold text-slate-200">Pauta da reunião</h3>
          <p className="mt-1 text-[11px] text-slate-500">
            Escreva o que eles têm que fazer. A primeira linha é o título da tarefa; o resto fica no
            detalhe.
          </p>
          <textarea
            value={pauta}
            onChange={(e) => setPauta(e.target.value)}
            rows={4}
            placeholder={'Ex: Fechar a semana do Mapa 2027\nRodar o relatório na sexta e me mandar'}
            className="mt-2 w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm leading-relaxed text-slate-100 outline-none placeholder:text-slate-600 focus:border-amber-300/50"
          />
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <select
              value={paraQuem}
              onChange={(e) => setParaQuem(e.target.value)}
              className="rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-200 outline-none focus:border-amber-300/50"
            >
              <option value="">Para o time todo</option>
              {agentes.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome}
                </option>
              ))}
            </select>
            <button
              onClick={() => void gravarPauta()}
              className="ml-auto rounded-lg bg-amber-400 px-4 py-2 text-sm font-semibold text-[#0a1020]"
            >
              Dar a ordem
            </button>
          </div>
        </section>

        <section className="mt-7 border-t border-white/5 pt-5">
          <h3 className="text-sm font-semibold text-slate-200">O que está aberto nesta sala</h3>
          {tarefas.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">Nada aberto. A sala está limpa.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {tarefas.map((t) => (
                <li
                  key={t.id}
                  className="flex items-start gap-3 rounded-lg border border-white/10 bg-white/[0.03] p-3"
                >
                  <button
                    onClick={() => void concluir(t.id)}
                    title="Marcar como concluída"
                    className="mt-0.5 h-4 w-4 shrink-0 rounded border border-slate-500 hover:border-amber-300 hover:bg-amber-300/20"
                  />
                  <div className="min-w-0">
                    <p className="text-sm text-slate-100">{t.titulo}</p>
                    {t.detalhe && (
                      <p className="mt-1 whitespace-pre-line text-[11px] text-slate-500">
                        {t.detalhe}
                      </p>
                    )}
                    <p className="mt-1 text-[11px] text-slate-600">
                      {agentes.find((a) => a.id === t.agente_id)?.nome ?? 'time todo'} ·{' '}
                      {horaBrasilia(t.criada_em).slice(0, -3)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="mt-7 border-t border-white/5 pb-4 pt-5">
          <h3 className="text-sm font-semibold text-slate-200">Últimos eventos</h3>
          {eventos.length === 0 ? (
            <p className="mt-2 text-xs text-slate-500">Esta sala ainda não registrou nada.</p>
          ) : (
            <ul className="mt-3 space-y-1">
              {eventos.map((e) => (
                <li key={e.id} className="text-[11px] text-slate-500">
                  <span className="text-slate-600">{horaBrasilia(e.criado_em).slice(0, -3)}</span>{' '}
                  <span className="text-slate-400">
                    {agentes.find((a) => a.id === e.agente_id)?.nome ?? 'agente'}
                  </span>{' '}
                  {e.mensagem}
                </li>
              ))}
            </ul>
          )}
        </section>
      </SheetContent>
    </Sheet>
  );
}
