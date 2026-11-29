import { MARCA } from '@/config/marca';

export function Marca() {
  return (
    <div className='flex items-center gap-2.5 px-1 py-1.5'>
      <div className='bg-primary text-primary-foreground grid size-8 shrink-0 place-items-center rounded-lg text-sm font-bold shadow-sm'>
        {MARCA.nome.slice(0, 1)}
      </div>
      <div className='grid leading-tight group-data-[collapsible=icon]:hidden'>
        <span className='truncate text-sm font-semibold'>{MARCA.nome}</span>
        <span className='text-muted-foreground truncate text-[11px]'>{MARCA.assinatura}</span>
      </div>
    </div>
  );
}
