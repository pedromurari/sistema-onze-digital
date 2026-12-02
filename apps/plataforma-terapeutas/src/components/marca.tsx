import { Logotipo, Simbolo } from '@/components/logo';

// Marca no topo do menu lateral (fundo azul-noite).
export function Marca() {
  return (
    <div className='flex items-center px-1 py-1.5'>
      <Simbolo className='hidden size-8 shrink-0 group-data-[collapsible=icon]:block' />
      <Logotipo sobreEscuro className='text-[26px] group-data-[collapsible=icon]:hidden' />
    </div>
  );
}
