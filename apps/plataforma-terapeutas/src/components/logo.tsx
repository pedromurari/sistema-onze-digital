import { MARCA } from '@/config/marca';
import { cn } from '@/lib/utils';

// Marca Aurora (02/12/2026): a noite virando dia. O símbolo é um sol
// nascendo sobre uma pálpebra que abre (o despertar), com três raios.
// Cores fixas da marca, não do tema: noite #101B2D, pêssego #F2A68B,
// sol #F6C667, papel #FBF7F2.
export function Simbolo({ className = 'size-9', semFundo = false }: { className?: string; semFundo?: boolean }) {
  return (
    <svg viewBox='0 0 64 64' className={className} role='img' aria-label={MARCA.nome}>
      <defs>
        <linearGradient id='dw-sol' x1='0' y1='1' x2='0' y2='0'>
          <stop offset='0' stopColor='#F2A68B' />
          <stop offset='1' stopColor='#F6C667' />
        </linearGradient>
      </defs>
      {!semFundo && <rect width='64' height='64' rx='16' fill='#101B2D' />}
      <path d='M17 39 A15 15 0 0 1 47 39 Z' fill='url(#dw-sol)' />
      <path d='M11 39 Q32 53 53 39' fill='none' stroke='#FBF7F2' strokeWidth='3.4' strokeLinecap='round' />
      <path d='M32 13 V18 M19.5 18.5 L22.8 21.8 M44.5 18.5 L41.2 21.8' stroke='#FBF7F2' strokeWidth='3.2' strokeLinecap='round' />
    </svg>
  );
}

/**
 * Logotipo: "desperta" + "web" em Instrument Serif, "web" em itálico pêssego,
 * e a assinatura BY IDM. Tamanho pelo `className` (ex.: text-3xl).
 * `sobreEscuro` = em cima do azul-noite (site, entrar, menu lateral).
 */
export function Logotipo({
  className = 'text-2xl',
  assinatura = true,
  sobreEscuro = false,
  comSimbolo = true
}: {
  className?: string;
  assinatura?: boolean;
  sobreEscuro?: boolean;
  comSimbolo?: boolean;
}) {
  return (
    <span className={cn('inline-flex items-center gap-[0.4em] leading-none', className)} aria-label={`${MARCA.nome} ${MARCA.assinatura}`} role='img'>
      {comSimbolo && <Simbolo className='size-[1.45em] shrink-0' />}
      <span className='flex flex-col'>
        <span className={cn('font-titulo tracking-[-0.01em]', sobreEscuro ? 'text-[#FBF7F2]' : 'text-foreground')}>
          desperta<em className='text-[#E58F70] italic dark:text-[#F2A68B]'>web</em>
        </span>
        {assinatura && (
          <span
            className={cn(
              'mt-[0.18em] font-sans text-[0.3em] font-semibold tracking-[0.22em] uppercase',
              sobreEscuro ? 'text-[#FBF7F2]/60' : 'text-muted-foreground'
            )}
          >
            {MARCA.assinatura}
          </span>
        )}
      </span>
    </span>
  );
}
