'use client';

import { useMemo, useState } from 'react';
import { BotaoAjuda } from '@/components/botao-ajuda';
import Link from 'next/link';
import { IconCalendarCheck, IconChevronLeft, IconChevronRight, IconPlugConnected, IconPlus, IconRefresh } from '@tabler/icons-react';
import PageContainer from '@/components/layout/page-container';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { diaSP, horaSP, reais } from '@/lib/datas';
import { supabaseConfigurado } from '@/lib/supabase/config';
import { STATUS_SESSAO, useClientes, useSessoesPeriodo, type SessaoAgenda } from '@/features/clientes/dados';
import { DialogoSessao } from '@/features/clientes/dialogos';
import { DialogoConectarDiva } from './conectar-diva';
import { LinkAgendamento } from './link-agendamento';
import { toast } from 'sonner';
import { DivaExpirou, useConexaoDiva, useDesconectarDiva, usePainelDiva, useSalvarDisponibilidadeDiva, type SessaoDiva } from './diva';

const HORA_INICIO = 7;
const HORA_FIM = 22;
const ALTURA_HORA = 52; // px
type Livre = { data: string; horario_inicio: string; horario_fim: string };

const DIAS_CURTOS = ['Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb', 'Dom'];

/** Soma dias numa data 'AAAA-MM-DD' sem depender do fuso do navegador. */
function somarDias(dia: string, n: number) {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function segundaDaSemana(dia: string) {
  const semana = new Date(`${dia}T12:00:00Z`).getUTCDay(); // 0 = domingo
  return somarDias(dia, semana === 0 ? -6 : 1 - semana);
}

const minutos = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3, 5));
const instanteSP = (dia: string) => new Date(`${dia}T00:00:00-03:00`).toISOString();

type Bloco = {
  chave: string;
  dia: string;
  ini: number;
  fim: number;
  titulo: string;
  detalhe: string;
  tipo: 'propria' | 'diva' | 'livre';
  status?: string;
  sessao?: SessaoAgenda;
  /** horário livre do Divã: chave 'AAAA-MM-DD|HH:MM' */
  livreChave?: string;
};

const estilo: Record<Bloco['tipo'], string> = {
  propria: 'bg-primary/15 border-primary text-foreground hover:bg-primary/25',
  diva: 'bg-orange-500/15 border-orange-500 text-foreground',
  livre: 'border-dashed border-emerald-500/60 bg-emerald-500/5 text-emerald-700 dark:text-emerald-300'
};

export function Agenda() {
  const hoje = diaSP(new Date());
  const [semana, setSemana] = useState(() => segundaDaSemana(hoje));
  const dias = useMemo(() => Array.from({ length: 7 }, (_, i) => somarDias(semana, i)), [semana]);
  const [diaMovel, setDiaMovel] = useState(hoje);

  const proprias = useSessoesPeriodo(instanteSP(semana), instanteSP(somarDias(semana, 7)));
  const { data: clientes } = useClientes();
  const conexao = useConexaoDiva();
  const painel = usePainelDiva(conexao.data);
  const desconectar = useDesconectarDiva();

  const [conectarAberto, setConectarAberto] = useState(false);
  const [dialogo, setDialogo] = useState<{ sessao?: SessaoAgenda; sugestao?: { data: string; hora: string } } | null>(null);
  const salvarHorarios = useSalvarDisponibilidadeDiva(conexao.data);

  // Edição dos horários livres do Divã: rascunho com todos os horários livres
  // da janela de 30 dias do Divã; salvar manda a lista inteira.
  const [rascunho, setRascunho] = useState<Map<string, Livre> | null>(null);
  const editando = rascunho !== null;
  const janela = painel.data?.janela;

  function comecarEdicao() {
    const mapa = new Map<string, Livre>();
    for (const h of painel.data?.disponibilidade ?? []) {
      if (h.status !== 'livre') continue;
      const l = { data: h.data, horario_inicio: h.horario_inicio.slice(0, 5), horario_fim: h.horario_fim.slice(0, 5) };
      mapa.set(`${l.data}|${l.horario_inicio}`, l);
    }
    setRascunho(mapa);
  }

  function alternarHora(dia: string, hora: number) {
    if (!rascunho || !janela) return;
    if (dia < janela.hoje || dia > janela.limite) {
      toast.info('O Divã aceita horários a partir de hoje e até 30 dias para frente.');
      return;
    }
    const ini = `${String(hora).padStart(2, '0')}:00`;
    if (dia === janela.hoje && minutos(ini) <= minutos(horaSP(new Date()))) {
      toast.info('Esse horário já passou.');
      return;
    }
    const chave = `${dia}|${ini}`;
    const novo = new Map(rascunho);
    if (novo.has(chave)) novo.delete(chave);
    else novo.set(chave, { data: dia, horario_inicio: ini, horario_fim: `${String(hora + 1).padStart(2, '0')}:00` });
    setRascunho(novo);
  }

  async function salvarEdicao() {
    if (!rascunho) return;
    try {
      await salvarHorarios.mutateAsync([...rascunho.values()]);
      toast.success(`Horários salvos no Divã (${rascunho.size}).`);
      setRascunho(null);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : 'Não foi possível salvar no Divã.');
    }
  }

  const blocos = useMemo<Bloco[]>(() => {
    const lista: Bloco[] = [];
    for (const s of proprias.data ?? []) {
      if (s.status === 'cancelada') continue;
      const ini = minutos(horaSP(s.inicio));
      lista.push({
        chave: s.id,
        dia: diaSP(s.inicio),
        ini,
        fim: Math.max(ini + 20, minutos(horaSP(s.fim))),
        titulo: s.clientes?.nome ?? 'Compromisso',
        detalhe: `${horaSP(s.inicio)} · ${STATUS_SESSAO[s.status]}${(s as { origem?: string }).origem === 'link' ? ' · pelo link' : ''}`,
        tipo: 'propria',
        status: s.status,
        sessao: s
      });
    }
    for (const [i, s] of (painel.data?.sessoes ?? []).entries()) {
      if (!s.data_sessao || !s.horario_inicio || !dias.includes(s.data_sessao)) continue;
      const ini = minutos(s.horario_inicio);
      lista.push({
        chave: `diva-${i}`,
        dia: s.data_sessao,
        ini,
        fim: Math.max(ini + 20, s.horario_fim ? minutos(s.horario_fim) : ini + 50),
        titulo: s.cliente_nome,
        detalhe: `${s.horario_inicio.slice(0, 5)} · Divã${s.status_pagamento === 'pago' ? ' · pago' : ''}`,
        tipo: 'diva'
      });
    }
    const livres: Livre[] = rascunho
      ? [...rascunho.values()]
      : (painel.data?.disponibilidade ?? []).filter((h) => h.status === 'livre');
    for (const h of livres) {
      if (!dias.includes(h.data)) continue;
      const chave = `${h.data}|${h.horario_inicio.slice(0, 5)}`;
      lista.push({
        chave: `livre-${chave}`,
        dia: h.data,
        ini: minutos(h.horario_inicio),
        fim: minutos(h.horario_fim),
        titulo: 'Livre no Divã',
        detalhe: `${h.horario_inicio.slice(0, 5)}–${h.horario_fim.slice(0, 5)}`,
        tipo: 'livre',
        livreChave: chave
      });
    }
    return lista.sort((a, b) => a.ini - b.ini);
  }, [proprias.data, painel.data, dias, rascunho]);

  const aCombinar = (painel.data?.sessoes ?? []).filter((s) => !s.data_sessao);
  const proximasDiva = (painel.data?.sessoes ?? [])
    .filter((s): s is SessaoDiva & { data_sessao: string } => Boolean(s.data_sessao) && s.data_sessao! >= hoje)
    .sort((a, b) => (a.data_sessao + a.horario_inicio).localeCompare(b.data_sessao + b.horario_inicio))
    .slice(0, 5);

  const rotuloSemana = `${new Date(`${dias[0]}T12:00:00Z`).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', timeZone: 'UTC' }).replace(' de ', ' ').replace('.', '')} – ${new Date(
    `${dias[6]}T12:00:00Z`
  ).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'UTC' }).replace(' de ', ' ').replace('.', '')}`;

  const horas = Array.from({ length: HORA_FIM - HORA_INICIO }, (_, i) => HORA_INICIO + i);
  const expirou = painel.error instanceof DivaExpirou;

  function abrirBloco(b: Bloco) {
    if (editando) {
      if (b.tipo === 'livre' && b.livreChave && rascunho) {
        const novo = new Map(rascunho);
        novo.delete(b.livreChave);
        setRascunho(novo);
      }
      return;
    }
    if (b.tipo === 'propria' && b.sessao) setDialogo({ sessao: b.sessao });
  }

  const blocoVisual = (b: Bloco, posicionado: boolean) => (
    <button
      key={b.chave}
      type='button'
      onClick={(e) => {
        e.stopPropagation();
        abrirBloco(b);
      }}
      className={cn(
        'overflow-hidden rounded-md border-l-[3px] px-1.5 py-1 text-left text-[11px] leading-tight transition',
        estilo[b.tipo],
        b.tipo !== 'propria' && !(editando && b.tipo === 'livre') && 'cursor-default',
        editando && b.tipo === 'livre' && 'hover:border-destructive hover:bg-destructive/10',
        editando && b.tipo !== 'livre' && 'opacity-50',
        b.status === 'falta' && 'opacity-60',
        posicionado ? 'absolute right-0.5 left-0.5' : 'w-full'
      )}
      style={
        posicionado
          ? {
              top: ((Math.max(b.ini, HORA_INICIO * 60) - HORA_INICIO * 60) / 60) * ALTURA_HORA,
              height: Math.max(18, ((Math.min(b.fim, HORA_FIM * 60) - Math.max(b.ini, HORA_INICIO * 60)) / 60) * ALTURA_HORA - 2),
              zIndex: b.tipo === 'livre' ? 1 : 2
            }
          : undefined
      }
    >
      <div className='truncate font-semibold'>{b.titulo}</div>
      <div className='text-muted-foreground truncate'>{b.detalhe}</div>
    </button>
  );

  return (
    <PageContainer
      pageTitle='Agenda'
      pageDescription='Suas sessões e as do Divã IDM na mesma semana.'
      pageHeaderAction={
        <>
          <BotaoAjuda artigo='agenda' className='h-9' />
          <Button onClick={() => setDialogo({})} disabled={!supabaseConfigurado}>
            <IconPlus /> Nova sessão
          </Button>
        </>
      }
    >
      <div className='grid gap-4 xl:grid-cols-[1fr_300px]'>
        <Card className='min-w-0 gap-0 py-0'>
          <div className='flex flex-wrap items-center justify-between gap-2 border-b p-3'>
            <div className='flex items-center gap-1'>
              <Button variant='outline' size='icon-sm' aria-label='Semana anterior' onClick={() => setSemana(somarDias(semana, -7))}>
                <IconChevronLeft />
              </Button>
              <Button
                variant='outline'
                size='sm'
                onClick={() => {
                  setSemana(segundaDaSemana(hoje));
                  setDiaMovel(hoje);
                }}
              >
                Hoje
              </Button>
              <Button variant='outline' size='icon-sm' aria-label='Próxima semana' onClick={() => setSemana(somarDias(semana, 7))}>
                <IconChevronRight />
              </Button>
              <span className='ml-2 text-sm font-medium'>{rotuloSemana}</span>
            </div>
            <div className='text-muted-foreground flex flex-wrap items-center gap-3 text-xs'>
              <span className='flex items-center gap-1.5'>
                <span className='bg-primary size-2.5 rounded-sm' /> Suas sessões
              </span>
              {conexao.data && (
                <>
                  <span className='flex items-center gap-1.5'>
                    <span className='size-2.5 rounded-sm bg-orange-500' /> Divã
                  </span>
                  <span className='flex items-center gap-1.5'>
                    <span className='size-2.5 rounded-sm border border-dashed border-emerald-500' /> Livre no Divã
                  </span>
                </>
              )}
            </div>
          </div>

          {editando && (
            <div className='flex flex-wrap items-center justify-between gap-2 border-b bg-emerald-500/10 px-3 py-2 text-sm'>
              <span>
                <strong>Editando seus horários do Divã.</strong> Clique numa hora vazia para abrir, ou num horário verde para fechar. Vale de
                hoje até 30 dias.
              </span>
              <div className='flex gap-2'>
                <Button size='sm' variant='outline' onClick={() => setRascunho(null)}>
                  Cancelar
                </Button>
                <Button size='sm' onClick={salvarEdicao} disabled={salvarHorarios.isPending}>
                  {salvarHorarios.isPending ? 'Salvando...' : `Salvar no Divã (${rascunho?.size ?? 0})`}
                </Button>
              </div>
            </div>
          )}

          {/* Semana (tela média para cima) */}
          <div className='hidden overflow-x-auto md:block'>
            <div className='min-w-[720px]'>
              <div className='grid grid-cols-[48px_repeat(7,1fr)] border-b'>
                <div />
                {dias.map((d, i) => (
                  <div key={d} className={cn('border-l py-2 text-center', d === hoje && 'bg-primary/5')}>
                    <div className='text-muted-foreground text-[11px] uppercase'>{DIAS_CURTOS[i]}</div>
                    <div className={cn('text-lg font-semibold tabular-nums', d === hoje && 'text-primary')}>{d.slice(8, 10)}</div>
                  </div>
                ))}
              </div>
              <div className='grid grid-cols-[48px_repeat(7,1fr)]'>
                <div>
                  {horas.map((h) => (
                    <div key={h} className='text-muted-foreground pr-2 text-right text-[10px] tabular-nums' style={{ height: ALTURA_HORA }}>
                      {String(h).padStart(2, '0')}:00
                    </div>
                  ))}
                </div>
                {dias.map((d) => (
                  <div key={d} className={cn('relative border-l', d === hoje && 'bg-primary/[0.03]')}>
                    {horas.map((h) => (
                      <div
                        key={h}
                        className='hover:bg-muted/60 cursor-pointer border-b border-dashed'
                        style={{ height: ALTURA_HORA }}
                        onClick={() =>
                          editando ? alternarHora(d, h) : setDialogo({ sugestao: { data: d, hora: `${String(h).padStart(2, '0')}:00` } })
                        }
                      />
                    ))}
                    {blocos.filter((b) => b.dia === d && b.fim > HORA_INICIO * 60 && b.ini < HORA_FIM * 60).map((b) => blocoVisual(b, true))}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Lista por dia (celular) */}
          <div className='md:hidden'>
            <div className='flex gap-1 overflow-x-auto border-b p-2'>
              {dias.map((d, i) => (
                <button
                  key={d}
                  type='button'
                  onClick={() => setDiaMovel(d)}
                  className={cn(
                    'flex min-w-11 flex-col items-center rounded-lg px-2 py-1.5 text-xs',
                    diaMovel === d ? 'bg-primary text-primary-foreground' : 'hover:bg-muted'
                  )}
                >
                  <span>{DIAS_CURTOS[i]}</span>
                  <span className='text-base font-semibold'>{d.slice(8, 10)}</span>
                </button>
              ))}
            </div>
            <div className='space-y-2 p-3'>
              {blocos.filter((b) => b.dia === diaMovel).length === 0 ? (
                <p className='text-muted-foreground py-8 text-center text-sm'>Nada marcado neste dia.</p>
              ) : (
                blocos.filter((b) => b.dia === diaMovel).map((b) => blocoVisual(b, false))
              )}
            </div>
          </div>
        </Card>

        <div className='flex flex-col gap-4'>
          <LinkAgendamento />
          <Card>
            <CardHeader>
              <CardTitle className='flex items-center gap-2 text-base'>
                Divã IDM
                {conexao.data && !expirou && <Badge variant='secondary'>Conectado</Badge>}
              </CardTitle>
              <CardDescription>
                {conexao.data
                  ? `Agenda do Divã de ${conexao.data.nome_diva ?? 'sua conta'}.`
                  : 'Atende pelo Divã? Conecte para ver as sessões vendidas pelo IDM aqui.'}
              </CardDescription>
            </CardHeader>
            <CardContent className='space-y-3 text-sm'>
              {!conexao.data || expirou ? (
                <>
                  {expirou && <p className='text-amber-600 dark:text-amber-400'>A conexão expirou. Conecte de novo com o PIN.</p>}
                  <Button className='w-full' onClick={() => setConectarAberto(true)} disabled={!supabaseConfigurado}>
                    <IconPlugConnected /> Conectar com o PIN do Divã
                  </Button>
                </>
              ) : painel.isLoading ? (
                <p className='text-muted-foreground'>Carregando agenda do Divã...</p>
              ) : painel.isError ? (
                <div className='space-y-2'>
                  <p className='text-destructive'>Não foi possível carregar a agenda do Divã agora.</p>
                  <Button size='sm' variant='outline' onClick={() => painel.refetch()}>
                    <IconRefresh /> Tentar de novo
                  </Button>
                </div>
              ) : (
                <>
                  <div>
                    <div className='text-muted-foreground mb-1.5 text-xs font-medium uppercase'>Próximas do Divã</div>
                    {proximasDiva.length === 0 ? (
                      <p className='text-muted-foreground'>Nenhuma sessão marcada.</p>
                    ) : (
                      <ul className='space-y-1.5'>
                        {proximasDiva.map((s, i) => (
                          <li key={i} className='flex justify-between gap-2'>
                            <span className='truncate'>{s.cliente_nome}</span>
                            <span className='text-muted-foreground shrink-0 tabular-nums'>
                              {s.data_sessao.slice(8, 10)}/{s.data_sessao.slice(5, 7)} {s.horario_inicio?.slice(0, 5)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {aCombinar.length > 0 && (
                    <div>
                      <div className='text-muted-foreground mb-1.5 text-xs font-medium uppercase'>Sem horário combinado</div>
                      <ul className='space-y-1.5'>
                        {aCombinar.map((s, i) => (
                          <li key={i} className='flex justify-between gap-2'>
                            <span className='truncate'>{s.cliente_nome}</span>
                            <span className='text-muted-foreground shrink-0'>
                              {s.quantidade_sessoes} {s.quantidade_sessoes === 1 ? 'sessão' : 'sessões'}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {!editando && (
                    <Button className='w-full' variant='outline' onClick={comecarEdicao}>
                      <IconCalendarCheck /> Editar meus horários livres
                    </Button>
                  )}
                  <div className='flex items-center justify-between pt-1'>
                    <Button size='sm' variant='ghost' onClick={() => painel.refetch()}>
                      <IconRefresh /> Atualizar
                    </Button>
                    <Button
                      size='sm'
                      variant='ghost'
                      className='text-muted-foreground'
                      onClick={() => window.confirm('Desconectar a agenda do Divã?') && desconectar.mutate()}
                    >
                      Desconectar
                    </Button>
                  </div>
                </>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className='text-base'>Esta semana</CardTitle>
            </CardHeader>
            <CardContent className='space-y-2 text-sm'>
              {(() => {
                const minhas = (proprias.data ?? []).filter((s) => s.status !== 'cancelada');
                const valor = minhas.reduce((t, s) => t + Number(s.valor ?? 0), 0);
                const divaSemana = blocos.filter((b) => b.tipo === 'diva').length;
                return (
                  <>
                    <div className='flex justify-between'>
                      <span className='text-muted-foreground'>Suas sessões</span>
                      <span className='font-medium tabular-nums'>{minhas.length}</span>
                    </div>
                    {conexao.data && (
                      <div className='flex justify-between'>
                        <span className='text-muted-foreground'>Sessões do Divã</span>
                        <span className='font-medium tabular-nums'>{divaSemana}</span>
                      </div>
                    )}
                    <div className='flex justify-between'>
                      <span className='text-muted-foreground'>Valor das suas sessões</span>
                      <span className='font-medium tabular-nums'>{reais(valor)}</span>
                    </div>
                    {(clientes ?? []).length === 0 && (
                      <p className='text-muted-foreground pt-2 text-xs'>
                        <Link href='/dashboard/clientes' className='text-primary font-medium hover:underline'>
                          Cadastre seus clientes
                        </Link>{' '}
                        para escolher na hora de marcar.
                      </p>
                    )}
                  </>
                );
              })()}
            </CardContent>
          </Card>
        </div>
      </div>

      <DialogoSessao
        aberto={dialogo !== null}
        aoFechar={() => setDialogo(null)}
        sessao={dialogo?.sessao ?? null}
        inicioSugerido={dialogo?.sugestao ?? null}
        clientes={(clientes ?? []).filter((c) => c.status !== 'inativo' || c.id === dialogo?.sessao?.cliente_id)}
      />
      <DialogoConectarDiva aberto={conectarAberto} aoFechar={() => setConectarAberto(false)} />
    </PageContainer>
  );
}
