import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardContent, CardTitle, CardDescription } from '@/components/ui/card';

// Dados de demonstração até a agenda real existir.
const sessoesHoje = [
  { hora: '09:00', nome: 'Marina Alcântara', tipo: 'Presencial', status: 'Confirmada', pago: true },
  { hora: '10:30', nome: 'Beatriz Souza', tipo: 'Online', status: 'Confirmada', pago: true },
  { hora: '13:00', nome: 'Caio Martins', tipo: 'Presencial', status: 'Aguardando', pago: false },
  { hora: '15:30', nome: 'Helena Prado', tipo: 'Online', status: 'Confirmada', pago: false },
  { hora: '18:00', nome: 'Rafael Costa', tipo: 'Presencial', status: 'Confirmada', pago: true }
];

function iniciais(nome: string) {
  return nome.split(' ').map((p) => p[0]).slice(0, 2).join('');
}

export function RecentSales() {
  return (
    <Card className='h-full'>
      <CardHeader>
        <CardTitle>Agenda de hoje</CardTitle>
        <CardDescription>5 sessões · lembretes enviados pelo WhatsApp</CardDescription>
      </CardHeader>
      <CardContent>
        <div className='space-y-5'>
          {sessoesHoje.map((s) => (
            <div key={s.hora} className='flex items-center gap-3'>
              <div className='text-muted-foreground w-11 shrink-0 text-sm font-medium tabular-nums'>{s.hora}</div>
              <Avatar className='h-9 w-9'>
                <AvatarFallback className='bg-secondary text-secondary-foreground text-xs font-semibold'>
                  {iniciais(s.nome)}
                </AvatarFallback>
              </Avatar>
              <div className='min-w-0 flex-1 space-y-1'>
                <p className='truncate text-sm leading-none font-medium'>{s.nome}</p>
                <p className='text-muted-foreground text-xs'>
                  {s.tipo} · {s.status}
                </p>
              </div>
              <Badge variant={s.pago ? 'secondary' : 'outline'} className='shrink-0'>
                {s.pago ? 'Pago' : 'A cobrar'}
              </Badge>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
