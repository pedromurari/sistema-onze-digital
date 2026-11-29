'use client';

import { LabelList, Pie, PieChart } from 'recharts';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent
} from '@/components/ui/chart';
import { Badge } from '@/components/ui/badge';
import { Icons } from '@/components/icons';

const chartData = [
  { browser: 'chrome', visitors: 14, fill: 'var(--color-chrome)' },
  { browser: 'safari', visitors: 11, fill: 'var(--color-safari)' },
  { browser: 'firefox', visitors: 9, fill: 'var(--color-firefox)' },
  { browser: 'edge', visitors: 6, fill: 'var(--color-edge)' },
  { browser: 'other', visitors: 4, fill: 'var(--color-other)' }
];

const chartConfig = {
  visitors: {
    label: 'Clientes'
  },
  chrome: {
    label: 'Indicação',
    color: 'var(--chart-1)'
  },
  safari: {
    label: 'Link da bio',
    color: 'var(--chart-2)'
  },
  firefox: {
    label: 'Divã IDM',
    color: 'var(--chart-3)'
  },
  edge: {
    label: 'Meu site',
    color: 'var(--chart-4)'
  },
  other: {
    label: 'Outros',
    color: 'var(--chart-5)'
  }
} satisfies ChartConfig;

export function PieGraph() {
  return (
    <Card className='flex h-full flex-col'>
      <CardHeader className='items-center pb-0'>
        <CardTitle>
          De onde vêm seus clientes
          <Badge variant='outline'>
            <Icons.trendingUp />
            44 ativos
          </Badge>
        </CardTitle>
        <CardDescription>Origem dos clientes ativos</CardDescription>
      </CardHeader>
      <CardContent className='flex flex-1 items-center justify-center pb-0'>
        <ChartContainer
          config={chartConfig}
          className='[&_.recharts-text]:fill-background mx-auto aspect-square max-h-[300px] min-h-[250px]'
        >
          <PieChart>
            <ChartTooltip content={<ChartTooltipContent nameKey='visitors' hideLabel />} />
            <Pie
              data={chartData}
              innerRadius={30}
              dataKey='visitors'
              radius={10}
              cornerRadius={8}
              paddingAngle={4}
            >
              <LabelList
                dataKey='visitors'
                stroke='none'
                fontSize={12}
                fontWeight={500}
                fill='currentColor'
                formatter={(value) => String(value ?? '')}
              />
            </Pie>
          </PieChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
