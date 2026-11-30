'use client';

import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';

export default function NotFound() {
  const router = useRouter();

  return (
    <div className='absolute top-1/2 left-1/2 mb-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center text-center'>
      <span className='from-foreground bg-linear-to-b to-transparent bg-clip-text text-[10rem] leading-none font-extrabold text-transparent'>
        404
      </span>
      <h2 className='my-2 text-2xl font-bold'>Página não encontrada</h2>
      <p>O endereço pode ter mudado ou não existe mais.</p>
      <div className='mt-8 flex justify-center gap-2'>
        <Button onClick={() => router.back()} variant='default' size='lg'>
          Voltar
        </Button>
        <Button onClick={() => router.push('/dashboard')} variant='ghost' size='lg'>
          Ir para o painel
        </Button>
      </div>
    </div>
  );
}
