'use client';

import { Area, AreaChart, CartesianGrid, XAxis } from 'recharts';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import { Badge } from '@/components/ui/badge';
import { Icons } from '@/components/icons';
import React from 'react';

const demo = [
  { month: 'Jan', desktop: 6200, mobile: 900 },
  { month: 'Fev', desktop: 6800, mobile: 700 },
  { month: 'Mar', desktop: 7400, mobile: 1100 },
  { month: 'Abr', desktop: 7100, mobile: 600 },
  { month: 'Mai', desktop: 7900, mobile: 800 },
  { month: 'Jun', desktop: 8300, mobile: 500 },
  { month: 'Jul', desktop: 8100, mobile: 900 },
  { month: 'Ago', desktop: 8800, mobile: 700 },
  { month: 'Set', desktop: 9200, mobile: 600 },
  { month: 'Out', desktop: 9600, mobile: 800 },
  { month: 'Nov', desktop: 9850, mobile: 640 },
  { month: 'Dez', desktop: 10400, mobile: 1200 }
];

const chartConfig = {
  desktop: {
    label: 'Recebido',
    color: 'var(--chart-1)'
  },
  mobile: {
    label: 'A receber',
    color: 'var(--chart-2)'
  }
} satisfies ChartConfig;

type Ponto = { month: string; desktop: number; mobile: number };

export function AreaGraph({ dados }: { dados?: Ponto[] }) {
  const chartData = dados ?? demo;
  const atual = chartData[chartData.length - 1]?.desktop ?? 0;
  const anterior = chartData[chartData.length - 2]?.desktop ?? 0;
  const variacao = anterior > 0 ? Math.round(((atual - anterior) / anterior) * 1000) / 10 : null;
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          Faturamento
          {variacao !== null && (
            <Badge variant='outline'>
              {variacao >= 0 ? <Icons.trendingUp /> : <Icons.trendingDown />}
              {variacao >= 0 ? '+' : ''}
              {variacao.toLocaleString('pt-BR')}%
            </Badge>
          )}
        </CardTitle>
        <CardDescription>Recebido e a receber, mês a mês (R$)</CardDescription>
      </CardHeader>
      <CardContent>
        <ChartContainer config={chartConfig}>
          <AreaChart accessibilityLayer data={chartData}>
            <CartesianGrid vertical={false} strokeDasharray='3 3' />
            <XAxis
              dataKey='month'
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(value) => value.slice(0, 3)}
            />
            <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
            <defs>
              <DottedBackgroundPattern config={chartConfig} />
            </defs>
            <Area
              dataKey='mobile'
              type='natural'
              fill='url(#dotted-background-pattern-mobile)'
              fillOpacity={0.4}
              stroke='var(--color-mobile)'
              stackId='a'
              strokeWidth={0.8}
            />
            <Area
              dataKey='desktop'
              type='natural'
              fill='url(#dotted-background-pattern-desktop)'
              fillOpacity={0.4}
              stroke='var(--color-desktop)'
              stackId='a'
              strokeWidth={0.8}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}

const DottedBackgroundPattern = ({ config }: { config: ChartConfig }) => {
  const items = Object.fromEntries(
    Object.entries(config).map(([key, value]) => [key, value.color])
  );
  return (
    <>
      {Object.entries(items).map(([key, value]) => (
        <pattern
          key={key}
          id={`dotted-background-pattern-${key}`}
          x='0'
          y='0'
          width='7'
          height='7'
          patternUnits='userSpaceOnUse'
        >
          <circle cx='5' cy='5' r='1.5' fill={value} opacity={0.5}></circle>
        </pattern>
      ))}
    </>
  );
};
