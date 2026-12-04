import Link from 'next/link';
import { BotaoAjuda } from '@/components/botao-ajuda';
import { IconArrowRight, IconCheck, IconClock } from '@tabler/icons-react';
import PageContainer from '@/components/layout/page-container';
import { Icons } from '@/components/icons';

type Props = {
  titulo: string;
  descricao: string;
  icone: keyof typeof Icons;
  /** O que a função vai fazer quando chegar. */
  itens?: string[];
  /** O que já dá para usar enquanto isso. */
  enquanto?: { texto: string; href: string; rotulo: string };
  /** Artigo da central de ajuda que explica o assunto. */
  artigo?: string;
};

// Prévia de uma função que ainda está em construção: mostra o que vem, sem
// data prometida, e aponta o que já funciona hoje.
export function ModuloEmBreve({ titulo, descricao, icone, itens = [], enquanto, artigo }: Props) {
  const Icone = Icons[icone];
  return (
    <PageContainer>
      <div className='grid gap-6 lg:grid-cols-[1.3fr_1fr]'>
        <section className='relative overflow-hidden rounded-3xl bg-[linear-gradient(170deg,#101B2D_0%,#1F3352_65%,#2F4A6D_100%)] p-8 text-[#FBF7F2] md:p-10'>
          <div className='absolute -right-24 -bottom-40 size-[380px] rounded-full bg-[radial-gradient(circle,#F6C667_0%,#F2A68B_35%,transparent_65%)] opacity-35 blur-2xl' />
          <div className='relative'>
            <div className='flex items-center gap-3'>
              <span className='grid size-12 place-items-center rounded-2xl bg-[#FBF7F2]/10'>
                <Icone className='size-6 text-[#F6C667]' />
              </span>
              <span className='inline-flex items-center gap-1.5 rounded-full bg-[#F6C667] px-3 py-1 text-xs font-semibold text-[#101B2D]'>
                <IconClock className='size-3.5' /> Em breve
              </span>
            </div>
            <h2 className='font-titulo mt-6 text-4xl md:text-5xl'>{titulo}</h2>
            <p className='mt-3 max-w-lg text-[#FBF7F2]/75'>{descricao}</p>
            {itens.length > 0 && (
              <ul className='mt-8 grid gap-3 sm:grid-cols-2'>
                {itens.map((i) => (
                  <li key={i} className='flex gap-2.5 text-sm text-[#FBF7F2]/85'>
                    <IconCheck className='mt-0.5 size-4 shrink-0 text-[#F6C667]' /> {i}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <aside className='bg-card flex flex-col justify-between gap-6 rounded-3xl border p-8'>
          <div>
            <div className='text-muted-foreground text-xs font-semibold tracking-[0.18em] uppercase'>Sem custo extra</div>
            <p className='mt-3 text-sm leading-relaxed'>
              Esta função está sendo construída e entra no seu plano quando ficar pronta. Você recebe o aviso no painel.
            </p>
          </div>
          {enquanto && (
            <div className='bg-muted/60 rounded-2xl p-5'>
              <div className='text-sm font-semibold'>Enquanto isso</div>
              <p className='text-muted-foreground mt-1 text-sm'>{enquanto.texto}</p>
              <Link href={enquanto.href} className='text-primary mt-3 inline-flex items-center gap-1.5 text-sm font-semibold hover:underline'>
                {enquanto.rotulo} <IconArrowRight className='size-4' />
              </Link>
            </div>
          )}
          {artigo && <BotaoAjuda artigo={artigo} rotulo='Entenda o assunto' className='w-fit' />}
        </aside>
      </div>
    </PageContainer>
  );
}
