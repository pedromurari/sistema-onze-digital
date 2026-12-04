import { IconBrandWhatsapp, IconExternalLink } from '@tabler/icons-react';
import { cn } from '@/lib/utils';

export type LinkBio = { titulo: string; url: string };

export type DadosBio = {
  nome: string;
  descricao: string | null;
  foto_url: string | null;
  layout: 'classico' | 'cartao';
  links: LinkBio[];
  whatsapp: string | null;
};

export const LAYOUTS = {
  classico: { nome: 'Clássico', descricao: 'Fundo azul-noite, foto redonda no centro e botões cheios.' },
  cartao: { nome: 'Cartão', descricao: 'Fundo claro, faixa no topo, foto sobre um cartão e botões com contorno.' }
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
