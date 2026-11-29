import PageContainer from '@/components/layout/page-container';
import { Icons } from '@/components/icons';
import { Badge } from '@/components/ui/badge';

type Props = { titulo: string; descricao: string; icone: keyof typeof Icons };

// Página provisória de cada módulo enquanto ele é construído.
export function ModuloEmBreve({ titulo, descricao, icone }: Props) {
  const Icone = Icons[icone];
  return (
    <PageContainer>
      <div className='flex flex-1 flex-col gap-6'>
        <div>
          <h2 className='text-2xl font-bold tracking-tight'>{titulo}</h2>
          <p className='text-muted-foreground text-sm'>{descricao}</p>
        </div>
        <div className='from-primary/10 via-card to-accent/40 relative grid min-h-[360px] place-items-center overflow-hidden rounded-2xl border bg-gradient-to-br p-10 text-center'>
          <div className='bg-primary/10 absolute -top-24 -right-24 size-72 rounded-full blur-3xl' />
          <div className='bg-accent absolute -bottom-24 -left-24 size-72 rounded-full opacity-60 blur-3xl' />
          <div className='relative flex max-w-md flex-col items-center gap-4'>
            <div className='bg-primary text-primary-foreground grid size-16 place-items-center rounded-2xl shadow-lg'>
              <Icone className='size-8' />
            </div>
            <Badge variant='secondary'>Em construção</Badge>
            <h3 className='text-xl font-semibold'>{titulo}</h3>
            <p className='text-muted-foreground text-sm'>{descricao}</p>
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
