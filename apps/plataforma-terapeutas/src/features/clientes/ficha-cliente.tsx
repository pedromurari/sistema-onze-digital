'use client';

import { useEffect, useMemo, useState } from 'react';
import { BotaoAjuda } from '@/components/botao-ajuda';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  IconArrowLeft,
  IconBrandWhatsapp,
  IconCalendarPlus,
  IconCash,
  IconLink,
  IconLock,
  IconNotes,
  IconPencil,
  IconTrash
} from '@tabler/icons-react';
import PageContainer from '@/components/layout/page-container';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { dataSP, horaSP, reais } from '@/lib/datas';
import { criarClienteNavegador } from '@/lib/supabase/client';
import {
  FORMAS,
  ORIGENS,
  STATUS_CLIENTE,
  STATUS_COBRANCA,
  STATUS_SESSAO,
  linkWhatsapp,
  registrarAcesso,
  useExcluir,
  useExcluirCliente,
  useFicha,
  useSalvarAnotacao,
  useSalvarCobranca,
  type Cobranca,
  type Sessao
} from './dados';
import { DialogoCobranca, DialogoSessao } from './dialogos';
import { FormularioCliente } from './formulario-cliente';
import { corStatus, iniciais } from './lista-clientes';

const corSessao: Record<string, string> = {
  realizada: 'bg-emerald-500',
  confirmada: 'bg-sky-500',
  agendada: 'bg-sky-300',
  falta: 'bg-amber-500',
  cancelada: 'bg-muted-foreground/40'
};

type Evento =
  | { tipo: 'sessao'; quando: string; item: Sessao }
  | { tipo: 'cobranca'; quando: string; item: Cobranca }
  | { tipo: 'anotacao'; quando: string; item: { id: string; conteudo: string } };

export function FichaCliente({ id }: { id: string }) {
  const router = useRouter();
  const { data, isLoading, isError } = useFicha(id);
  const [editar, setEditar] = useState(false);
  const [sessaoAberta, setSessaoAberta] = useState<Sessao | null | 'nova'>(null);
  const [cobrancaAberta, setCobrancaAberta] = useState<Cobranca | null | 'nova'>(null);
  const [nota, setNota] = useState('');
  const salvarNota = useSalvarAnotacao();
  const salvarCobranca = useSalvarCobranca();
  const excluirCliente = useExcluirCliente();
  const excluirSessao = useExcluir('sessoes');
  const excluirCobranca = useExcluir('cobrancas');
  const excluirNota = useExcluir('anotacoes');

  useEffect(() => {
    registrarAcesso(id, 'abriu_ficha').catch(() => undefined);
  }, [id]);

  const numeros = useMemo(() => {
    const s = data?.sessoes ?? [];
    const c = data?.cobrancas ?? [];
    return {
      realizadas: s.filter((x) => x.status === 'realizada').length,
      faltas: s.filter((x) => x.status === 'falta').length,
      pago: c.filter((x) => x.status === 'paga').reduce((t, x) => t + Number(x.valor), 0),
      aberto: c.filter((x) => x.status === 'aberta').reduce((t, x) => t + Number(x.valor), 0)
    };
  }, [data]);

  const historico = useMemo<Evento[]>(() => {
    if (!data) return [];
    return [
      ...data.sessoes.map((item) => ({ tipo: 'sessao' as const, quando: item.inicio, item })),
      ...data.cobrancas.map((item) => ({ tipo: 'cobranca' as const, quando: item.pago_em ?? item.criado_em, item })),
      ...data.anotacoes.map((item) => ({ tipo: 'anotacao' as const, quando: item.criado_em, item }))
    ].sort((a, b) => b.quando.localeCompare(a.quando));
  }, [data]);

  if (isLoading) {
    return (
      <PageContainer>
        <div className='space-y-4'>
          <Skeleton className='h-20 w-full rounded-xl' />
          <Skeleton className='h-24 w-full rounded-xl' />
          <Skeleton className='h-80 w-full rounded-xl' />
        </div>
      </PageContainer>
    );
  }

  const cliente = data?.cliente;
  if (isError || !cliente) {
    return (
      <PageContainer>
        <div className='flex flex-col items-start gap-3'>
          <p className='text-muted-foreground'>Cliente não encontrado.</p>
          <Link href='/dashboard/clientes' className='text-primary text-sm font-medium hover:underline'>
            Voltar para clientes
          </Link>
        </div>
      </PageContainer>
    );
  }

  const wa = linkWhatsapp(cliente.whatsapp);

  async function adicionarNota() {
    if (!nota.trim()) return;
    try {
      await salvarNota.mutateAsync({ cliente_id: id, conteudo: nota.trim() });
      setNota('');
      toast.success('Anotação salva.');
    } catch {
      toast.error('Não foi possível salvar a anotação.');
    }
  }

  async function apagar(acao: () => Promise<unknown>, pergunta: string) {
    if (!window.confirm(pergunta)) return;
    try {
      await acao();
      toast.success('Apagado.');
    } catch {
      toast.error('Não foi possível apagar.');
    }
  }

  async function copiarLinkPagamento(c: Cobranca) {
    const { data: pix } = await criarClienteNavegador().from('conectores_pix').select('terapeuta_id').maybeSingle();
    if (!pix) {
      toast.error('Conecte a sua chave Pix em Conectores para gerar links de pagamento.', {
        action: { label: 'Conectores', onClick: () => router.push('/dashboard/conectores') }
      });
      return;
    }
    const link = `${window.location.origin}/p/${c.id}`;
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Link de pagamento copiado. É só mandar para o cliente.');
    } catch {
      // Sem permissão de copiar (aba sem foco, navegador antigo): mostra o link.
      toast('Link de pagamento', { description: link, duration: 20000, action: { label: 'Abrir', onClick: () => window.open(link, '_blank') } });
    }
  }

  async function marcarPago(c: Cobranca) {
    try {
      await salvarCobranca.mutateAsync({ ...c, status: 'paga', forma: c.forma ?? 'pix_manual', pago_em: new Date().toISOString() });
      toast.success('Marcado como pago.');
    } catch {
      toast.error('Não foi possível atualizar.');
    }
  }

  const linhaSessao = (s: Sessao) => (
    <div key={s.id} className='group flex items-center gap-3 py-3'>
      <span className={`size-2.5 shrink-0 rounded-full ${corSessao[s.status]}`} />
      <div className='min-w-0 flex-1'>
        <div className='text-sm font-medium'>
          {dataSP(s.inicio, { weekday: 'short', day: '2-digit', month: 'short', year: 'numeric' })} · {horaSP(s.inicio)}
        </div>
        <div className='text-muted-foreground text-xs'>
          {STATUS_SESSAO[s.status]} · {s.modalidade === 'online' ? 'Online' : 'Presencial'}
          {s.valor ? ` · ${reais(s.valor, true)}` : ''}
        </div>
      </div>
      <div className='flex opacity-0 transition group-hover:opacity-100 max-md:opacity-100'>
        <Button variant='ghost' size='icon-sm' aria-label='Editar sessão' onClick={() => setSessaoAberta(s)}>
          <IconPencil />
        </Button>
        <Button
          variant='ghost'
          size='icon-sm'
          aria-label='Apagar sessão'
          onClick={() => apagar(() => excluirSessao.mutateAsync(s.id), 'Apagar esta sessão?')}
        >
          <IconTrash />
        </Button>
      </div>
    </div>
  );

  const linhaCobranca = (c: Cobranca) => (
    <div key={c.id} className='group flex items-center gap-3 py-3'>
      <div className='bg-muted grid size-8 shrink-0 place-items-center rounded-lg'>
        <IconCash className='size-4' />
      </div>
      <div className='min-w-0 flex-1'>
        <div className='text-sm font-medium'>{c.descricao}</div>
        <div className='text-muted-foreground text-xs'>
          {c.status === 'paga'
            ? `Pago em ${dataSP(c.pago_em ?? c.criado_em)}${c.forma ? ` · ${FORMAS[c.forma]}` : ''}`
            : c.vencimento
              ? `Vence em ${dataSP(c.vencimento)}`
              : 'Sem vencimento'}
        </div>
      </div>
      <div className='text-right'>
        <div className='text-sm font-semibold tabular-nums'>{reais(c.valor, true)}</div>
        <Badge variant={c.status === 'paga' ? 'secondary' : 'outline'} className='mt-1'>
          {STATUS_COBRANCA[c.status]}
        </Badge>
      </div>
      <div className='flex opacity-0 transition group-hover:opacity-100 max-md:opacity-100'>
        {c.status === 'aberta' && (
          <Button variant='ghost' size='sm' onClick={() => copiarLinkPagamento(c)} title='Copiar link de pagamento por Pix'>
            <IconLink /> Link
          </Button>
        )}
        {c.status === 'aberta' && (
          <Button variant='ghost' size='sm' onClick={() => marcarPago(c)}>
            Pago
          </Button>
        )}
        <Button variant='ghost' size='icon-sm' aria-label='Editar pagamento' onClick={() => setCobrancaAberta(c)}>
          <IconPencil />
        </Button>
        <Button
          variant='ghost'
          size='icon-sm'
          aria-label='Apagar pagamento'
          onClick={() => apagar(() => excluirCobranca.mutateAsync(c.id), 'Apagar este pagamento?')}
        >
          <IconTrash />
        </Button>
      </div>
    </div>
  );

  const vazio = (texto: string) => <p className='text-muted-foreground py-8 text-center text-sm'>{texto}</p>;

  return (
    <PageContainer>
      <div className='flex flex-col gap-5'>
        <Link href='/dashboard/clientes' className='text-muted-foreground hover:text-foreground flex w-fit items-center gap-1 text-sm'>
          <IconArrowLeft className='size-4' /> Clientes
        </Link>

        <div className='flex flex-wrap items-center gap-4'>
          <Avatar className='size-14'>
            <AvatarFallback className='bg-primary text-primary-foreground text-lg font-semibold'>{iniciais(cliente.nome)}</AvatarFallback>
          </Avatar>
          <div className='min-w-0 flex-1'>
            <div className='flex flex-wrap items-center gap-2'>
              <h2 className='text-2xl font-bold tracking-tight'>{cliente.nome}</h2>
              <Badge variant={corStatus[cliente.status]}>{STATUS_CLIENTE[cliente.status]}</Badge>
            </div>
            <p className='text-muted-foreground text-sm'>
              Cliente desde {dataSP(cliente.criado_em, { month: 'long', year: 'numeric' })}
              {cliente.origem ? ` · chegou por ${ORIGENS[cliente.origem].toLowerCase()}` : ''}
            </p>
          </div>
          <div className='flex flex-wrap gap-2'>
            <BotaoAjuda artigo='clientes' className='h-9' />
            {wa && (
              <Button variant='outline' render={<a href={wa} target='_blank' rel='noreferrer' />} nativeButton={false}>
                <IconBrandWhatsapp /> WhatsApp
              </Button>
            )}
            <Button variant='outline' onClick={() => setEditar(true)}>
              <IconPencil /> Editar
            </Button>
          </div>
        </div>

        <div className='grid grid-cols-2 gap-3 lg:grid-cols-4'>
          {[
            ['Sessões realizadas', String(numeros.realizadas)],
            ['Faltas', String(numeros.faltas)],
            ['Total pago', reais(numeros.pago, true)],
            ['Em aberto', reais(numeros.aberto, true)]
          ].map(([rotulo, valor]) => (
            <Card key={rotulo} className='gap-1 py-4'>
              <CardHeader className='px-4'>
                <CardDescription>{rotulo}</CardDescription>
                <CardTitle className='text-xl tabular-nums'>{valor}</CardTitle>
              </CardHeader>
            </Card>
          ))}
        </div>

        <div className='grid gap-5 lg:grid-cols-3'>
          <div className='lg:col-span-2'>
            <Tabs defaultValue='historico'>
              <div className='flex flex-wrap items-center justify-between gap-2'>
                <TabsList>
                  <TabsTrigger value='historico'>Histórico</TabsTrigger>
                  <TabsTrigger value='sessoes'>Sessões ({data.sessoes.length})</TabsTrigger>
                  <TabsTrigger value='pagamentos'>Pagamentos ({data.cobrancas.length})</TabsTrigger>
                  <TabsTrigger value='anotacoes'>Anotações ({data.anotacoes.length})</TabsTrigger>
                </TabsList>
                <div className='flex gap-2'>
                  <Button size='sm' variant='outline' onClick={() => setSessaoAberta('nova')}>
                    <IconCalendarPlus /> Sessão
                  </Button>
                  <Button size='sm' variant='outline' onClick={() => setCobrancaAberta('nova')}>
                    <IconCash /> Pagamento
                  </Button>
                </div>
              </div>

              <Card className='mt-3 py-2'>
                <CardContent className='px-4'>
                  <TabsContent value='historico'>
                    {historico.length === 0
                      ? vazio('Nada registrado ainda. Registre uma sessão, um pagamento ou uma anotação.')
                      : (
                        <div className='divide-y'>
                          {historico.map((ev) =>
                            ev.tipo === 'sessao' ? (
                              linhaSessao(ev.item)
                            ) : ev.tipo === 'cobranca' ? (
                              linhaCobranca(ev.item)
                            ) : (
                              <div key={ev.item.id} className='flex gap-3 py-3'>
                                <div className='bg-primary/10 text-primary grid size-8 shrink-0 place-items-center rounded-lg'>
                                  <IconNotes className='size-4' />
                                </div>
                                <div className='min-w-0 flex-1'>
                                  <div className='text-muted-foreground text-xs'>Anotação · {dataSP(ev.quando)}</div>
                                  <p className='line-clamp-2 text-sm whitespace-pre-wrap'>{ev.item.conteudo}</p>
                                </div>
                              </div>
                            )
                          )}
                        </div>
                      )}
                  </TabsContent>
                  <TabsContent value='sessoes'>
                    {data.sessoes.length === 0 ? vazio('Nenhuma sessão registrada.') : <div className='divide-y'>{data.sessoes.map(linhaSessao)}</div>}
                  </TabsContent>
                  <TabsContent value='pagamentos'>
                    {data.cobrancas.length === 0 ? vazio('Nenhum pagamento registrado.') : <div className='divide-y'>{data.cobrancas.map(linhaCobranca)}</div>}
                  </TabsContent>
                  <TabsContent value='anotacoes'>
                    <div className='space-y-3 py-3'>
                      <Textarea
                        value={nota}
                        onChange={(e) => setNota(e.target.value)}
                        placeholder='Escreva sobre a sessão de hoje...'
                        className='min-h-28'
                      />
                      <div className='flex items-center justify-between gap-3'>
                        <span className='text-muted-foreground flex items-center gap-1.5 text-xs'>
                          <IconLock className='size-3.5' /> Só você vê as anotações.
                        </span>
                        <Button size='sm' onClick={adicionarNota} disabled={!nota.trim() || salvarNota.isPending}>
                          {salvarNota.isPending ? 'Salvando...' : 'Salvar anotação'}
                        </Button>
                      </div>
                    </div>
                    <div className='divide-y'>
                      {data.anotacoes.map((a) => (
                        <div key={a.id} className='group py-3'>
                          <div className='flex items-center justify-between'>
                            <span className='text-muted-foreground text-xs'>
                              {dataSP(a.criado_em, { day: '2-digit', month: 'short', year: 'numeric' })} · {horaSP(a.criado_em)}
                            </span>
                            <Button
                              variant='ghost'
                              size='icon-xs'
                              aria-label='Apagar anotação'
                              className='opacity-0 group-hover:opacity-100 max-md:opacity-100'
                              onClick={() => apagar(() => excluirNota.mutateAsync(a.id), 'Apagar esta anotação? Não dá para desfazer.')}
                            >
                              <IconTrash />
                            </Button>
                          </div>
                          <p className='mt-1 text-sm whitespace-pre-wrap'>{a.conteudo}</p>
                        </div>
                      ))}
                    </div>
                  </TabsContent>
                </CardContent>
              </Card>
            </Tabs>
          </div>

          <Card className='h-fit'>
            <CardHeader>
              <CardTitle className='text-base'>Dados</CardTitle>
            </CardHeader>
            <CardContent className='space-y-3 text-sm'>
              {[
                ['WhatsApp', cliente.whatsapp],
                ['E-mail', cliente.email],
                ['CPF', cliente.cpf],
                ['Nascimento', cliente.data_nascimento ? dataSP(cliente.data_nascimento) : null],
                ['Valor da sessão', cliente.valor_sessao ? reais(cliente.valor_sessao, true) : null],
                ['LGPD', cliente.consentimento_lgpd_em ? `Autorizado em ${dataSP(cliente.consentimento_lgpd_em)}` : 'Sem registro de autorização']
              ].map(([rotulo, valor]) => (
                <div key={rotulo} className='flex justify-between gap-4'>
                  <span className='text-muted-foreground'>{rotulo}</span>
                  <span className='text-right font-medium break-all'>{valor ?? '—'}</span>
                </div>
              ))}
              <Button
                variant='ghost'
                size='sm'
                className='text-destructive hover:text-destructive mt-2 w-full'
                onClick={() =>
                  apagar(async () => {
                    await excluirCliente.mutateAsync(id);
                    router.push('/dashboard/clientes');
                  }, `Apagar ${cliente.nome} e todas as anotações? Sessões e pagamentos ficam sem cliente. Não dá para desfazer.`)
                }
              >
                <IconTrash /> Apagar cliente
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>

      <FormularioCliente aberto={editar} aoFechar={() => setEditar(false)} cliente={cliente} />
      <DialogoSessao
        aberto={sessaoAberta !== null}
        aoFechar={() => setSessaoAberta(null)}
        clienteId={id}
        valorPadrao={cliente.valor_sessao}
        sessao={sessaoAberta === 'nova' ? null : sessaoAberta}
      />
      <DialogoCobranca
        aberto={cobrancaAberta !== null}
        aoFechar={() => setCobrancaAberta(null)}
        clienteId={id}
        valorPadrao={cliente.valor_sessao}
        cobranca={cobrancaAberta === 'nova' ? null : cobrancaAberta}
      />
    </PageContainer>
  );
}
