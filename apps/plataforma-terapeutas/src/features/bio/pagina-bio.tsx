import { IconBrandWhatsapp, IconCalendarHeart, IconExternalLink, IconSparkles } from '@tabler/icons-react';
import { cn } from '@/lib/utils';

export type LinkBio = { titulo: string; url: string; subtitulo?: string; etiqueta?: string };

export type DadosBio = {
  nome: string;
  descricao: string | null;
  foto_url: string | null;
  layout: 'classico' | 'cartao' | 'acolhedor';
  tema?: TemaId | null;
  subtitulo?: string | null;
  links: LinkBio[];
  whatsapp: string | null;
};

export type TemaId = 'dourado' | 'rosa' | 'salvia' | 'lavanda' | 'terracota' | 'oceano';

/** Paletas do modelo Acolhedor. */
export const TEMAS: Record<TemaId, { nome: string; fundo: string; texto: string; acento: string; de: string; ate: string; mancha: string }> = {
  dourado: { nome: 'Dourado', fundo: '#FAF3E8', texto: '#1B2A4A', acento: '#B7852F', de: '#E2B866', ate: '#C8963A', mancha: '#F3D9A4' },
  rosa: { nome: 'Rosa', fundo: '#FBF1F1', texto: '#4A2030', acento: '#B95E68', de: '#E9A3A8', ate: '#C97078', mancha: '#F4C9CC' },
  salvia: { nome: 'Sálvia', fundo: '#F2F5EE', texto: '#23382A', acento: '#5E7F53', de: '#A9BF9E', ate: '#6F8F64', mancha: '#CFDDC6' },
  lavanda: { nome: 'Lavanda', fundo: '#F5F2FA', texto: '#2E2547', acento: '#7A5FB0', de: '#B9A6DA', ate: '#8A6FBF', mancha: '#DCD0EF' },
  terracota: { nome: 'Terracota', fundo: '#FBF2EC', texto: '#3D2418', acento: '#B05C38', de: '#E3A07E', ate: '#C06A45', mancha: '#F1C9B2' },
  oceano: { nome: 'Oceano', fundo: '#EEF4F7', texto: '#15303D', acento: '#356F89', de: '#8DBBCF', ate: '#3F7F9C', mancha: '#C4DDE8' }
};

export const LAYOUTS = {
  classico: { nome: 'Clássico', descricao: 'Fundo azul-noite, foto redonda no centro e botões cheios.' },
  cartao: { nome: 'Cartão', descricao: 'Fundo claro, faixa no topo, foto sobre um cartão e botões com contorno.' },
  acolhedor: { nome: 'Acolhedor', descricao: 'Fundo claro com manchas de luz, cartões com subtítulo e preço, e a cor que você escolher.' }
} as const;

export function urlSegura(url: string) {
  const u = url.trim();
  if (!u) return '#';
  if (/^https?:\/\//i.test(u)) return u;
  if (/^(mailto:|tel:)/i.test(u)) return u;
  return `https://${u}`;
}

function linkWhatsapp(numero: string | null) {
  const d = (numero ?? '').replace(/\D/g, '');
  if (d.length < 10) return null;
  return `https://wa.me/${d.length <= 11 ? `55${d}` : d}`;
}

function iniciais(nome: string) {
  return (
    nome
      .split(' ')
      .filter(Boolean)
      .map((p) => p[0])
      .slice(0, 2)
      .join('')
      .toUpperCase() || '?'
  );
}

function Foto({ dados, className }: { dados: DadosBio; className: string }) {
  return dados.foto_url ? (
    <img src={dados.foto_url} alt={dados.nome} className={cn('object-cover', className)} />
  ) : (
    <div className={cn('grid place-items-center bg-[#F2A68B] text-2xl font-semibold text-[#101B2D]', className)}>{iniciais(dados.nome)}</div>
  );
}

/** Página do link da bio. Mesmo componente no preview do painel e na página pública. */
export function PaginaBio({ dados, preview = false }: { dados: DadosBio; preview?: boolean }) {
  const wa = linkWhatsapp(dados.whatsapp);
  const links = dados.links.filter((l) => l.titulo.trim() && l.url.trim());
  const alvo = preview ? undefined : '_blank';

  if (dados.layout === 'acolhedor') return <Acolhedor dados={dados} preview={preview} wa={wa} links={links} />;

  if (dados.layout === 'cartao') {
    return (
      <div className={cn('bg-[#FBF7F2] pb-10 text-[#101B2D]', preview ? 'min-h-full' : 'min-h-dvh')}>
        <div className='h-32 bg-gradient-to-br from-[#101B2D] to-[#2F4A6D]' />
        <div className='mx-auto -mt-16 max-w-md px-5'>
          <div className='rounded-3xl bg-white p-6 text-center shadow-lg'>
            <Foto dados={dados} className='mx-auto -mt-16 size-24 rounded-2xl border-4 border-white shadow' />
            <h1 className='mt-3 font-titulo text-3xl'>{dados.nome || 'Seu nome'}</h1>
            {dados.descricao && <p className='mt-1.5 text-sm text-[#5C6B8A]'>{dados.descricao}</p>}
            <div className='mt-6 flex flex-col gap-3'>
              {wa && (
                <a
                  href={preview ? undefined : wa}
                  target={alvo}
                  rel='noreferrer'
                  className='flex items-center justify-center gap-2 rounded-2xl bg-[#101B2D] px-4 py-3.5 text-sm font-semibold text-white'
                >
                  <IconBrandWhatsapp className='size-5' /> Falar no WhatsApp
                </a>
              )}
              {links.map((l, i) => (
                <a
                  key={i}
                  href={preview ? undefined : urlSegura(l.url)}
                  target={alvo}
                  rel='noreferrer'
                  className='flex items-center justify-between gap-2 rounded-2xl border-2 border-[#101B2D]/20 px-4 py-3.5 text-sm font-semibold transition hover:border-[#101B2D]'
                >
                  <span className='truncate'>{l.titulo}</span>
                  <IconExternalLink className='size-4 shrink-0 opacity-50' />
                </a>
              ))}
            </div>
          </div>
          <Rodape claro />
        </div>
      </div>
    );
  }

  return (
    <div className={cn('bg-[linear-gradient(175deg,#101B2D_0%,#1F3352_60%,#2F4A6D_100%)] px-5 pt-12 pb-10 text-[#FBF7F2]', preview ? 'min-h-full' : 'min-h-dvh')}>
      <div className='mx-auto flex max-w-md flex-col items-center text-center'>
        <Foto dados={dados} className='size-28 rounded-full ring-4 ring-[#FBF7F2]/30' />
        <h1 className='mt-4 font-titulo text-3xl'>{dados.nome || 'Seu nome'}</h1>
        {dados.descricao && <p className='mt-1.5 text-sm text-[#FBF7F2]/80'>{dados.descricao}</p>}
        <div className='mt-7 flex w-full flex-col gap-3'>
          {wa && (
            <a
              href={preview ? undefined : wa}
              target={alvo}
              rel='noreferrer'
              className='flex items-center justify-center gap-2 rounded-full bg-[#F6C667] px-4 py-3.5 text-sm font-semibold text-[#101B2D]'
            >
              <IconBrandWhatsapp className='size-5' /> Falar no WhatsApp
            </a>
          )}
          {links.map((l, i) => (
            <a
              key={i}
              href={preview ? undefined : urlSegura(l.url)}
              target={alvo}
              rel='noreferrer'
              className='rounded-full bg-[#FBF7F2] px-4 py-3.5 text-sm font-semibold text-[#101B2D] transition hover:bg-white'
            >
              {l.titulo}
            </a>
          ))}
        </div>
        <Rodape />
      </div>
    </div>
  );
}

function Rodape({ claro = false }: { claro?: boolean }) {
  return (
    <p className={cn('mt-10 text-center text-xs', claro ? 'text-[#5C6B8A]' : 'text-[#FBF7F2]/60')}>
      Feito com <span className='font-semibold'>Despertaweb</span> by IDM
    </p>
  );
}

function Acolhedor({ dados, preview, wa, links }: { dados: DadosBio; preview: boolean; wa: string | null; links: LinkBio[] }) {
  const t = TEMAS[dados.tema ?? 'dourado'] ?? TEMAS.dourado;
  const alvo = preview ? undefined : '_blank';
  const primeiroNome = (dados.nome || '').split(' ')[0];
  const zap = wa ? `${wa}?text=${encodeURIComponent(`Olá! Gostaria de agendar uma sessão${primeiroNome ? ` com a ${primeiroNome}` : ''}.`)}` : null;
  return (
    <div className={cn('relative overflow-hidden px-5 pt-12 pb-10', preview ? 'min-h-full' : 'min-h-dvh')} style={{ background: t.fundo, color: t.texto }}>
      <div className='pointer-events-none absolute -top-24 -left-24 size-72 rounded-full opacity-70 blur-3xl' style={{ background: t.mancha }} />
      <div className='pointer-events-none absolute top-1/3 -right-28 size-64 rounded-full opacity-60 blur-3xl' style={{ background: t.mancha }} />
      <div className='pointer-events-none absolute -bottom-28 -left-10 size-72 rounded-full opacity-40 blur-3xl' style={{ background: t.de }} />
      <div className='relative mx-auto flex max-w-md flex-col items-center text-center'>
        <div className='rounded-full p-1' style={{ background: `linear-gradient(135deg, ${t.de}, ${t.ate})` }}>
          <Foto dados={dados} className='size-28 rounded-full border-4 border-white' />
        </div>
        <h1 className='font-titulo mt-4 text-4xl leading-tight'>{dados.nome || 'Seu nome'}</h1>
        {dados.subtitulo && (
          <p className='font-titulo mt-1 text-xl italic' style={{ color: t.acento }}>
            {dados.subtitulo}
          </p>
        )}
        {dados.descricao && <p className='mt-2 max-w-sm text-sm leading-relaxed opacity-75'>{dados.descricao}</p>}
        <div className='mt-7 flex w-full flex-col gap-3 text-left'>
          {zap && (
            <a
              href={preview ? undefined : zap}
              target={alvo}
              rel='noreferrer'
              className='flex items-center gap-4 rounded-2xl px-4 py-4 text-white shadow-md transition hover:brightness-105'
              style={{ background: `linear-gradient(135deg, ${t.de}, ${t.ate})` }}
            >
              <span className='grid size-10 shrink-0 place-items-center rounded-full bg-white/25'>
                <IconCalendarHeart className='size-5' />
              </span>
              <span className='min-w-0'>
                <span className='block font-semibold'>Agendar minha sessão</span>
                <span className='block text-sm opacity-90'>Atendimento individual comigo</span>
              </span>
            </a>
          )}
          {links.map((l, i) => (
            <a
              key={i}
              href={preview ? undefined : urlSegura(l.url)}
              target={alvo}
              rel='noreferrer'
              className='flex items-center gap-4 rounded-2xl bg-white/80 px-4 py-4 shadow-sm backdrop-blur transition hover:bg-white'
            >
              <span className='grid size-10 shrink-0 place-items-center rounded-full' style={{ background: `${t.mancha}`, color: t.acento }}>
                <IconSparkles className='size-5' />
              </span>
              <span className='min-w-0 flex-1'>
                <span className='block font-semibold'>{l.titulo}</span>
                {l.subtitulo && <span className='block text-sm opacity-65'>{l.subtitulo}</span>}
              </span>
              {l.etiqueta && (
                <span className='shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold' style={{ background: t.mancha, color: t.acento }}>
                  {l.etiqueta}
                </span>
              )}
            </a>
          ))}
        </div>
        <p className='mt-10 text-xs opacity-60'>
          Feito com <span className='font-semibold'>Despertaweb</span> by IDM
        </p>
      </div>
    </div>
  );
}
