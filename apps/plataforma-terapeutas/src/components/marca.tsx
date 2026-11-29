import { Simbolo } from '@/components/logo';
import { MARCA } from '@/config/marca';

export function Marca() {
  return (
    <div className='flex items-center gap-2.5 px-1 py-1.5'>
      <Simbolo className='size-8 shrink-0' />
      <div className='grid leading-tight group-data-[collapsible=icon]:hidden'>
        <span className='truncate text-sm font-bold tracking-tight'>
          desperta<span className='text-primary'>web</span>
        </span>
        <span className='text-muted-foreground truncate text-[11px]'>{MARCA.assinatura}</span>
      </div>
    </div>
  );
}
