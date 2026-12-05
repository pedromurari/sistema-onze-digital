import Link from 'next/link';
import { IconAlertCircle, IconArrowLeft, IconChevronRight, IconLifebuoy } from '@tabler/icons-react';
import { Logotipo } from '@/components/logo';
import { ARTIGOS, CATEGORIAS, IMAGEM_ARTIGO, type Artigo } from './artigos';
import { CtaArtigo } from './cta';

function Moldura({ children }: { children: React.ReactNode }) {
  return (
    <div className='min-h-dvh bg-[#FBF7F2] text-[#101B2D]'>
      <header className='bg-[linear-gradient(170deg,#101B2D_0%,#1F3352_100%)]'>
        <div className='mx-auto flex h-16 max-w-4xl items-center justify-between px-5'>
          <Link href='/' aria-label='Voltar para o site'>
            <Logotipo sobreEscuro className='text-[26px]' />
          </Link>
          <Link href='/ajuda' className='flex items-center gap-1.5 text-sm text-[#FBF7F2]/80 hover:text-[#FBF7F2]'>
            <IconLifebuoy className='size-4' /> Central de ajuda
          </Link>
        </div>
      </header>
      <main className='mx-auto max-w-4xl px-5 py-12'>{children}</main>
    </div>
  );
}

export function IndiceAjuda() {
  return (
    <Moldura>
      <h1 className='font-titulo text-4xl md:text-5xl'>Como podemos ajudar?</h1>
      <p className='mt-2 max-w-2xl text-[#5C6B8A]'>Explicações curtas de cada parte da Despertaweb, em linguagem simples. Se faltar algo, fale com a equipe do IDM.</p>
      <div className='mt-10 grid gap-8'>
        {CATEGORIAS.map((cat) => {
          const lista = ARTIGOS.filter((a) => a.categoria === cat);
          if (!lista.length) return null;
          return (
            <section key={cat}>
              <h2 className='text-xs font-semibold tracking-[0.18em] text-[#5C6B8A] uppercase'>{cat}</h2>
              <div className='mt-3 grid gap-3 sm:grid-cols-2'>
                {lista.map((a) => (
                  <Link key={a.slug} href={`/ajuda/${a.slug}`} className='group rounded-2xl border border-[#E6E0D6] bg-white p-5 transition hover:border-[#9FB3CF] hover:shadow-md'>
                    <div className='flex items-start justify-between gap-3'>
                      <div className='font-semibold'>{a.titulo}</div>
                      <IconChevronRight className='mt-0.5 size-4 shrink-0 text-[#9FB3CF] transition group-hover:translate-x-0.5' />
                    </div>
                    <p className='mt-1 text-sm text-[#5C6B8A]'>{a.resumo}</p>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>
    </Moldura>
  );
}

export function PaginaArtigo({ artigo }: { artigo: Artigo }) {
  const relacionados = ARTIGOS.filter((a) => a.categoria === artigo.categoria && a.slug !== artigo.slug);
  const print_ = IMAGEM_ARTIGO[artigo.slug];
  return (
    <Moldura>
      <Link href='/ajuda' className='inline-flex items-center gap-1 text-sm text-[#5C6B8A] hover:text-[#101B2D]'>
        <IconArrowLeft className='size-4' /> Central de ajuda
      </Link>
      <div className='mt-4 text-xs font-semibold tracking-[0.18em] text-[#E58F70] uppercase'>{artigo.categoria}</div>
      <h1 className='font-titulo mt-2 text-4xl md:text-5xl'>{artigo.titulo}</h1>
      <p className='mt-2 text-[#5C6B8A]'>{artigo.resumo}</p>
      {print_ && (
        <figure className='mt-8 max-w-3xl overflow-hidden rounded-2xl border border-[#E6E0D6] bg-white shadow-sm'>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={print_.src} alt={print_.alt} width={1568} height={705} loading='lazy' className='w-full' />
          <figcaption className='border-t border-[#E6E0D6] px-4 py-2 text-xs text-[#5C6B8A]'>{print_.alt}</figcaption>
        </figure>
      )}
      <article className='mt-10 grid max-w-3xl gap-9 leading-relaxed'>
        {artigo.secoes.map((s, i) => (
          <section key={i} className='grid gap-3'>
            {s.titulo && <h2 className='text-xl font-semibold'>{s.titulo}</h2>}
            {s.texto?.map((t, j) => <p key={j}>{t}</p>)}
            {s.passos && (
              <ol className='grid gap-3'>
                {s.passos.map((p, j) => (
                  <li key={j} className='flex gap-3'>
                    <span className='grid size-7 shrink-0 place-items-center rounded-full bg-[#101B2D] text-sm font-semibold text-[#FBF7F2]'>{j + 1}</span>
                    <span className='pt-0.5'>{p}</span>
                  </li>
                ))}
              </ol>
            )}
            {s.lista && (
              <ul className='grid gap-2'>
                {s.lista.map((l, j) => (
                  <li key={j} className='flex gap-2.5'>
                    <span className='mt-2.5 size-1.5 shrink-0 rounded-full bg-[#F2A68B]' />
                    <span>{l}</span>
                  </li>
                ))}
              </ul>
            )}
            {s.aviso && (
              <p className='flex gap-2.5 rounded-2xl bg-[#F6C667]/20 px-4 py-3 text-sm text-[#5A430F]'>
                <IconAlertCircle className='mt-0.5 size-4 shrink-0' /> {s.aviso}
              </p>
            )}
          </section>
        ))}
      </article>
      {artigo.fontes && artigo.fontes.length > 0 && (
        <div className='mt-10 max-w-3xl rounded-2xl border border-[#E6E0D6] bg-white p-5'>
          <div className='text-sm font-semibold'>Fontes oficiais</div>
          <ul className='mt-2 grid gap-1.5 text-sm'>
            {artigo.fontes.map((f) => (
              <li key={f.url}>
                <a href={f.url} target='_blank' rel='noreferrer' className='text-[#2F4A6D] underline underline-offset-2'>
                  {f.rotulo}
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className='mt-10 text-xs text-[#5C6B8A]'>Atualizado em {artigo.atualizado}.</p>
      <CtaArtigo slug={artigo.slug} />
      {relacionados.length > 0 && (
        <div className='mt-10 border-t border-[#E6E0D6] pt-8'>
          <div className='text-sm font-semibold'>Leia também</div>
          <div className='mt-3 flex flex-wrap gap-2'>
            {relacionados.map((a) => (
              <Link key={a.slug} href={`/ajuda/${a.slug}`} className='rounded-full border border-[#E6E0D6] bg-white px-4 py-2 text-sm hover:border-[#9FB3CF]'>
                {a.titulo}
              </Link>
            ))}
          </div>
        </div>
      )}
    </Moldura>
  );
}
