'use client';

// Chamada do fim de cada artigo. Quem já está logado vê um atalho para a
// própria tela; quem não está, o convite para testar. A sessão é lida no
// navegador, por isso o componente é client e começa neutro.

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { IconArrowRight } from '@tabler/icons-react';
import { criarClienteNavegador } from '@/lib/supabase/client';
import { CTA_ARTIGO } from './artigos';

export function CtaArtigo({ slug }: { slug: string }) {
  const [logada, setLogada] = useState<boolean | null>(null);
  const destino = CTA_ARTIGO[slug];

  useEffect(() => {
    let vivo = true;
    criarClienteNavegador()
      .auth.getUser()
      .then(({ data }) => {
        if (vivo) setLogada(Boolean(data.user));
      })
      .catch(() => {
        if (vivo) setLogada(false);
      });
    return () => {
      vivo = false;
    };
  }, []);

  if (logada === null) return <div className='mt-12 h-36' aria-hidden />;

  if (logada && destino) {
    return (
      <div className='mt-12 max-w-3xl rounded-3xl border border-[#E6E0D6] bg-white p-6'>
        <div className='font-titulo text-2xl'>Quer fazer isso agora?</div>
        <p className='mt-1 text-sm text-[#5C6B8A]'>Você já está conectada à sua conta.</p>
        <Link
          href={destino.href}
          className='mt-4 inline-flex items-center gap-2 rounded-full bg-[#101B2D] px-6 py-3 text-sm font-semibold text-[#FBF7F2] transition hover:bg-[#1F3352]'
        >
          {destino.rotulo} <IconArrowRight className='size-4' />
        </Link>
      </div>
    );
  }

  return (
    <div className='mt-12 max-w-3xl rounded-3xl bg-[linear-gradient(150deg,#101B2D_0%,#1F3352_100%)] p-7 text-[#FBF7F2]'>
      <div className='font-titulo text-2xl md:text-3xl'>A Despertaweb cuida dessa parte com você</div>
      <p className='mt-2 max-w-xl text-sm text-[#FBF7F2]/80'>
        Agenda, ficha do cliente, link de pagamento, link da bio e o controle do que a lei pede em cada recebimento, num lugar só.
      </p>
      <div className='mt-5 flex flex-wrap gap-3'>
        <Link
          href='/criar-conta'
          className='inline-flex items-center gap-2 rounded-full bg-[#F2A68B] px-6 py-3 text-sm font-semibold text-[#101B2D] transition hover:bg-[#F6C667]'
        >
          Criar a minha conta <IconArrowRight className='size-4' />
        </Link>
        <Link href='/' className='inline-flex items-center rounded-full border border-[#FBF7F2]/30 px-6 py-3 text-sm font-semibold hover:bg-[#FBF7F2]/10'>
          Ver a plataforma
        </Link>
      </div>
    </div>
  );
}
