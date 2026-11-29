import { MARCA } from '@/config/marca';

// Símbolo provisório da Despertaweb (30/11/2026): sol nascendo no horizonte
// (o despertar), com raios, e três pontos abaixo (a rede, "web").
// Cores fixas da marca, não do tema.
export function Simbolo({ className = 'size-9' }: { className?: string }) {
  return (
    <svg viewBox='0 0 64 64' className={className} role='img' aria-label={MARCA.nome}>
      <rect width='64' height='64' rx='16' fill='#1F5C4A' />
      <clipPath id='dw-sol'>
        <rect x='0' y='0' width='64' height='38' />
      </clipPath>
      <circle cx='32' cy='38' r='12' fill='#E8875A' clipPath='url(#dw-sol)' />
      <line x1='16.5' y1='32.36' x2='11.33' y2='30.48' stroke='#F7F1E6' strokeWidth='3.4' strokeLinecap='round' />
      <line x1='22.54' y1='24.48' x2='19.38' y2='19.98' stroke='#F7F1E6' strokeWidth='3.4' strokeLinecap='round' />
      <line x1='32.0' y1='21.5' x2='32.0' y2='16.0' stroke='#F7F1E6' strokeWidth='3.4' strokeLinecap='round' />
      <line x1='41.46' y1='24.48' x2='44.62' y2='19.98' stroke='#F7F1E6' strokeWidth='3.4' strokeLinecap='round' />
      <line x1='47.5' y1='32.36' x2='52.67' y2='30.48' stroke='#F7F1E6' strokeWidth='3.4' strokeLinecap='round' />
      <path d='M12 38 H52' stroke='#F7F1E6' strokeWidth='3.4' strokeLinecap='round' />
      <circle cx='23' cy='47.5' r='2.3' fill='#F7F1E6' opacity='.5' />
      <circle cx='32' cy='47.5' r='2.3' fill='#F7F1E6' opacity='.85' />
      <circle cx='41' cy='47.5' r='2.3' fill='#F7F1E6' opacity='.5' />
    </svg>
  );
}

// Logotipo: símbolo + "desperta" + "web" (minúsculas, "web" na cor da marca).
export function Logotipo({ assinatura = true, tamanho = 'md' }: { assinatura?: boolean; tamanho?: 'sm' | 'md' | 'lg' }) {
  const s = { sm: ['size-8', 'text-base'], md: ['size-9', 'text-lg'], lg: ['size-14', 'text-3xl'] }[tamanho];
  return (
    <span className='flex items-center gap-2.5'>
      <Simbolo className={`${s[0]} shrink-0`} />
      <span className='leading-none'>
        <span className={`block font-bold tracking-tight ${s[1]}`}>
          desperta<span className='text-primary'>web</span>
        </span>
        {assinatura && <span className='text-muted-foreground mt-0.5 block text-[11px] tracking-wide'>{MARCA.assinatura}</span>}
      </span>
    </span>
  );
}
