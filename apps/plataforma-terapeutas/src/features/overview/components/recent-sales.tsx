import Link from 'next/link';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from '@/components/ui/card';
import type { SessaoHoje } from '@/features/overview/dados';

// Usado só no modo demonstração (sem banco ligado).
const demo: SessaoHoje[] = [
  { id: '1', hora: '09:00', nome: 'Marina Alcântara', modalidade: 'Presencial', status: 'Confirmada', pago: true },
  { id: '2', hora: '10:30', nome: 'Beatriz Souza', modalidade: 'Online', status: 'Confirmada', pago: true },
  { id: '3', hora: '13:00', nome: 'Caio Martins', modalidade: 'Presencial', status: 'Agendada', pago: false },
  { id: '4', hora: '15:30', nome: 'Helena Prado', modalidade: 'Online', status: 'Confirmada', pago: false },
  { id: '5', hora: '18:00', nome: 'Rafael Costa', modalidade: 'Presencial', status: 'Confirmada', pago: true }
];

function iniciais(nome: string) {
  return nome
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('');
}

export function RecentSales({ sessoes }: { sessoes?: SessaoHoje[] }) {
  const lista = sessoes ?? demo;
  return (
    <Card className='h-full'>
      <CardHeader>
        <CardTitle>Agenda de hoje</CardTitle>
        <CardDescription>
          {lista.length === 0 ? 'Nenhuma sessão marcada para hoje' : `${lista.length} ${lista.length === 1 ? 'sessão' : 'sessões'}`}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {lista.length === 0 ? (
          <div className='text-muted-foreground flex flex-col items-start gap-3 py-6 text-sm'>
            <p>Quando você marcar sessões, elas aparecem aqui com quem já pagou.</p>
            <Link href='/dashboard/clientes' className='text-primary font-medium hover:underline'>
              Cadastrar um cliente
            </Link>
          </div>
        ) : (
          <div className='space-y-5'>
            {lista.map((s) => (
              <div key={s.id} className='flex items-center gap-3'>
                <div className='text-muted-foreground w-11 shrink-0 text-sm font-medium tabular-nums'>{s.hora}</div>
                <Avatar className='h-9 w-9'>
                  <AvatarFallback className='bg-secondary text-secondary-foreground text-xs font-semibold'>{iniciais(s.nome)}</AvatarFallback>
                </Avatar>
                <div className='min-w-0 flex-1 space-y-1'>
                  <p className='truncate text-sm leading-none font-medium'>{s.nome}</p>
                  <p className='text-muted-foreground text-xs'>
                    {s.modalidade} · {s.status}
                  </p>
                </div>
                <Badge variant={s.pago ? 'secondary' : 'outline'} className='shrink-0'>
                  {s.pago ? 'Pago' : 'A cobrar'}
                </Badge>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
