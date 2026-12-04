import PageContainer from '@/components/layout/page-container';
import { BotaoAjuda } from '@/components/botao-ajuda';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardDescription, CardAction, CardFooter } from '@/components/ui/card';
import { Icons } from '@/components/icons';
import { carregarResumo, saudacao, type Resumo } from '@/features/overview/dados';
import { reais } from '@/lib/datas';
import React from 'react';

type Cartao = { titulo: string; valor: string; selo?: string; subiu?: boolean; linha1: string; linha2: string };

const CARTOES_DEMO: Cartao[] = [
  { titulo: 'Recebido no mês', valor: 'R$ 9.850', selo: '+8,6%', subiu: true, linha1: 'Acima do mês passado', linha2: 'Pix e cartão, já na sua conta' },
  { titulo: 'A receber', valor: 'R$ 640', selo: '3 cobranças', subiu: false, linha1: 'Link de cobrança enviado', linha2: 'Vencem nos próximos 7 dias' },
  { titulo: 'Sessões no mês', valor: '72', selo: '+4', subiu: true, linha1: 'Agenda mais cheia', linha2: 'Média de 18 por semana' },
  { titulo: 'Comparecimento', valor: '96%', selo: '+3 pts', subiu: true, linha1: 'Lembretes funcionando', linha2: 'Só 3 faltas no mês' }
];

function cartoesReais(r: Resumo): Cartao[] {
  const variacao =
    r.recebidoMesAnterior > 0 ? Math.round(((r.recebidoMes - r.recebidoMesAnterior) / r.recebidoMesAnterior) * 1000) / 10 : null;
  return [
    {
      titulo: 'Recebido no mês',
      valor: reais(r.recebidoMes),
      selo: variacao !== null ? `${variacao >= 0 ? '+' : ''}${variacao.toLocaleString('pt-BR')}%` : undefined,
      subiu: (variacao ?? 0) >= 0,
      linha1: `Mês passado: ${reais(r.recebidoMesAnterior)}`,
      linha2: 'Cobranças marcadas como pagas'
    },
    {
      titulo: 'A receber',
      valor: reais(r.aReceber.valor),
      selo: `${r.aReceber.qtd} ${r.aReceber.qtd === 1 ? 'cobrança' : 'cobranças'}`,
      subiu: false,
      linha1: r.aReceber.qtd === 0 ? 'Nada pendente' : 'Cobranças em aberto',
      linha2: 'Somando todas as datas'
    },
    {
      titulo: 'Sessões no mês',
      valor: String(r.sessoesMes),
      linha1: r.sessoesMes === 0 ? 'Nenhuma sessão ainda' : 'Sem contar as canceladas',
      linha2: `${r.hojeSessoes.length} hoje`
    },
    {
      titulo: 'Comparecimento',
      valor: r.comparecimento === null ? '—' : `${r.comparecimento}%`,
      linha1: r.comparecimento === null ? 'Aparece depois das primeiras sessões' : 'Realizadas sobre realizadas + faltas',
      linha2: `${r.faltasMes} ${r.faltasMes === 1 ? 'falta' : 'faltas'} no mês`
    }
  ];
}

export default async function OverViewLayout({
  sales,
  pie_stats,
  bar_stats,
  area_stats
}: {
  sales: React.ReactNode;
  pie_stats: React.ReactNode;
  bar_stats: React.ReactNode;
  area_stats: React.ReactNode;
}) {
  const resumo = await carregarResumo();
  const cartoes = resumo ? cartoesReais(resumo) : CARTOES_DEMO;
  const titulo = resumo ? `${saudacao()}${resumo.primeiroNome ? `, ${resumo.primeiroNome}` : ''}` : 'Bom dia, Ana';
  const subtitulo = resumo
    ? resumo.hojeSessoes.length === 0
      ? 'Nenhuma sessão marcada para hoje.'
      : `Você tem ${resumo.hojeSessoes.length} ${resumo.hojeSessoes.length === 1 ? 'sessão' : 'sessões'} hoje. A primeira é às ${resumo.hojeSessoes[0].hora}.`
    : 'Você tem 5 sessões hoje. A primeira é às 09:00.';

  return (
    <PageContainer>
      <div className='flex flex-1 flex-col gap-4'>
        <div className='flex flex-wrap items-end justify-between gap-3'>
          <div>
            <h2 className='text-2xl font-bold tracking-tight'>{titulo}</h2>
            <p className='text-muted-foreground text-sm'>{subtitulo}</p>
          </div>
          <BotaoAjuda artigo='primeiros-passos' rotulo='Primeiros passos' className='h-9' />
          {!resumo && (
            <Badge variant='secondary' className='h-7 px-3'>
              Dados de demonstração
            </Badge>
          )}
        </div>

        <div className='*:data-[slot=card]:from-primary/5 *:data-[slot=card]:to-card dark:*:data-[slot=card]:bg-card grid grid-cols-1 gap-4 *:data-[slot=card]:bg-gradient-to-t *:data-[slot=card]:shadow-xs md:grid-cols-2 lg:grid-cols-4'>
          {cartoes.map((c) => (
            <Card key={c.titulo} className='@container/card'>
              <CardHeader>
                <CardDescription>{c.titulo}</CardDescription>
                <CardTitle className='text-2xl font-semibold tabular-nums @[250px]/card:text-3xl'>{c.valor}</CardTitle>
                {c.selo && (
                  <CardAction>
                    <Badge variant='outline'>
                      {c.subiu ? <Icons.trendingUp /> : <Icons.trendingDown />}
                      {c.selo}
                    </Badge>
                  </CardAction>
                )}
              </CardHeader>
              <CardFooter className='flex-col items-start gap-1.5 text-sm'>
                <div className='line-clamp-1 flex gap-2 font-medium'>{c.linha1}</div>
                <div className='text-muted-foreground'>{c.linha2}</div>
              </CardFooter>
            </Card>
          ))}
        </div>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-7'>
          <div className='col-span-4'>{area_stats}</div>
          <div className='col-span-4 md:col-span-3'>{sales}</div>
          <div className='col-span-4'>{bar_stats}</div>
          <div className='col-span-4 min-h-0 md:col-span-3'>{pie_stats}</div>
        </div>
      </div>
    </PageContainer>
  );
}
