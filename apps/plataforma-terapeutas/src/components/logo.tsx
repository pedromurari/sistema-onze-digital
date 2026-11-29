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

// Logotipo desenhado à mão (30/11/2026): letras em traço contínuo com pontas
// arredondadas, "Desperta" separado de "Web" (W maiúsculo) e o sol nascendo
// dentro do W. Gerado por um script de desenho (não é fonte digitada).
// As cores seguem o tema: "Desperta" na cor da marca, "Web" no laranja do sol.
const VIEWBOX = '0 0 701 150';
const DESPERTA = 'M34,10 V80 M34,10 H46 A35,35 0 0 1 46,80 H34 M94,55 H144 A25,25 0 1 0 136.7,72.7 M179.1,34.5 A12.5,12.5 0 1 0 169.5,55 A12.5,12.5 0 1 1 159.9,75.5 M195,30 V102 M195,55 A25,25 0 1 1 245,55 A25,25 0 1 1 195,55 M258,55 H308 A25,25 0 1 0 300.7,72.7 M321,30 V80 M321,55 A25,25 0 0 1 346,30 M367,14 V68 A12,12 0 0 0 379,80 M357,32 H381 M445,30 V80 M445,55 A25,25 0 1 0 395,55 A25,25 0 1 0 445,55';
const WEB = 'M475,10 L491,80 L508,34 L525,80 L541,10 M554,55 H604 A25,25 0 1 0 596.7,72.7 M617,10 V80 M617,55 A25,25 0 1 1 667,55 A25,25 0 1 1 617,55';
const SOL = 'M497,24 A11,11 0 0 1 519,24 Z';
const RAIOS = 'M508,7 V1 M494,13 L489.5,8.5 M522,13 L526.5,8.5';

export function Logotipo({
  className = 'h-9',
  assinatura = true,
  sobreVerde = false
}: {
  className?: string;
  assinatura?: boolean;
  sobreVerde?: boolean;
}) {
  const corDesperta = sobreVerde ? 'stroke-[#F7F1E6]' : 'stroke-primary';
  const corWeb = sobreVerde ? 'stroke-[#E8875A]' : 'stroke-[#D9683A] dark:stroke-[#EE9A72]';
  return (
    <svg viewBox={assinatura ? VIEWBOX : '0 0 701 122'} className={`${className} w-auto`} role='img' aria-label={`${MARCA.nome} ${MARCA.assinatura}`}>
      <g transform='translate(0,14)' fill='none' strokeWidth='11' strokeLinecap='round' strokeLinejoin='round'>
        <path d={DESPERTA} className={corDesperta} />
        <path d={WEB} className={corWeb} />
        <path d={SOL} className='fill-[#E8875A] dark:fill-[#EE9A72]' stroke='none' />
        <path d={RAIOS} className={corDesperta} strokeWidth='4.5' />
      </g>
      {assinatura && (
        <text x='667' y='136' textAnchor='end' className={sobreVerde ? 'fill-[#BFE0D2]' : 'fill-muted-foreground'} fontFamily='Inter, Arial, sans-serif' fontSize='15' fontWeight='600' letterSpacing='2.5'>
          BY IDM
        </text>
      )}
    </svg>
  );
}
