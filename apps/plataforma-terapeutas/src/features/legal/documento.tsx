import Link from 'next/link';
import type { ReactNode } from 'react';
import { Logotipo } from '@/components/logo';

// Moldura das páginas legais (termos e privacidade).
export function Documento({ titulo, atualizado, children }: { titulo: string; atualizado: string; children: ReactNode }) {
  return (
    <div className='min-h-dvh bg-[#FBF7F2] text-[#101B2D]'>
      <header className='bg-[linear-gradient(170deg,#101B2D_0%,#1F3352_100%)]'>
        <div className='mx-auto flex h-16 max-w-3xl items-center justify-between px-5'>
          <Link href='/' aria-label='Voltar para o site'>
            <Logotipo sobreEscuro className='text-[26px]' />
          </Link>
          <nav className='flex gap-4 text-sm text-[#FBF7F2]/75'>
            <Link href='/termos' className='hover:text-[#FBF7F2]'>
              Termos
            </Link>
            <Link href='/privacidade' className='hover:text-[#FBF7F2]'>
              Privacidade
            </Link>
          </nav>
        </div>
      </header>
      <main className='mx-auto max-w-3xl px-5 py-12'>
        <h1 className='font-titulo text-4xl md:text-5xl'>{titulo}</h1>
        <p className='mt-2 text-sm text-[#5C6B8A]'>Atualizado em {atualizado}</p>
        <article className='mt-10 space-y-8 leading-relaxed [&_h2]:text-xl [&_h2]:font-semibold [&_li]:ml-5 [&_li]:list-disc [&_p]:mt-3 [&_section]:space-y-2 [&_ul]:mt-3 [&_ul]:space-y-1.5'>
          {children}
        </article>
      </main>
    </div>
  );
}
