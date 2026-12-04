'use client';

import Link from 'next/link';
import { BotaoAjuda } from '@/components/botao-ajuda';
import { IconArrowRight, IconBook2, IconCheck, IconHeartHandshake, IconMessages, IconPlayerPlay, IconSparkles } from '@tabler/icons-react';
import PageContainer from '@/components/layout/page-container';
import { Skeleton } from '@/components/ui/skeleton';
import { AREA_MEMBROS_URL, reais, useAcesso } from '@/lib/assinaturas';

const BENEFICIOS = [
  { icone: IconPlayerPlay, titulo: 'Aulas e gravações', texto: 'Aulas da Sociedade e os encontros gravados, para assistir quando quiser.' },
  { icone: IconMessages, titulo: 'Supervisão e colegas', texto: 'Encontros com colegas terapeutas para trocar casos e tirar dúvidas.' },
  { icone: IconBook2, titulo: 'Materiais', texto: 'Apostilas, modelos e documentos prontos para o consultório.' },
  { icone: IconHeartHandshake, titulo: 'Divã IDM', texto: 'Sócios aprovados podem atender pelo Divã, e as sessões vendidas aparecem na sua agenda.' }
];

function dataCurta(iso: string | null | undefined) {
  return iso ? new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: 'long' }) : '';
}

export function Sociedade() {
  const { data, isLoading } = useAcesso();
  const socio = data?.sociedade;

  if (isLoading) {
    return (
      <PageContainer>
        <Skeleton className='h-80 w-full rounded-3xl' />
      </PageContainer>
    );
  }

  // Sócio com acesso em dia: atalho para a área de membros.
  if (socio?.ativa) {
    return (
      <PageContainer>
        <div className='flex flex-col gap-6'>
          <section className='relative overflow-hidden rounded-3xl bg-[linear-gradient(170deg,#101B2D_0%,#1F3352_65%,#2F4A6D_100%)] p-8 text-[#FBF7F2] md:p-12'>
            <div className='absolute -right-24 -bottom-40 size-[420px] rounded-full bg-[radial-gradient(circle,#F6C667_0%,#F2A68B_35%,transparent_65%)] opacity-40 blur-2xl' />
            <div className='relative max-w-xl'>
              <span className='inline-flex items-center gap-1.5 rounded-full bg-[#F6C667] px-3 py-1 text-xs font-semibold text-[#101B2D]'>
                <IconCheck className='size-3.5' /> Você é sócio
              </span>
              <h2 className='font-titulo mt-5 text-4xl md:text-5xl'>Bem-vindo à Sociedade IDM.</h2>
              <p className='mt-3 text-[#FBF7F2]/75'>
                Aulas, gravações e materiais ficam na área de membros, no mesmo e-mail desta conta.
                {socio.periodo_fim && ` Sua assinatura está paga até ${dataCurta(socio.periodo_fim)}.`}
              </p>
              <a
                href={AREA_MEMBROS_URL}
                target='_blank'
                rel='noreferrer'
                className='mt-7 inline-flex items-center gap-2 rounded-full bg-[#F6C667] px-6 py-3.5 font-semibold text-[#101B2D] transition hover:bg-[#F8D284]'
              >
                Abrir a área de membros <IconArrowRight className='size-4' />
              </a>
            </div>
          </section>
          <div className='grid gap-4 sm:grid-cols-2 lg:grid-cols-4'>
            {BENEFICIOS.map((b) => (
              <div key={b.titulo} className='bg-card rounded-2xl border p-5'>
                <b.icone className='text-primary size-6' />
                <div className='mt-3 font-semibold'>{b.titulo}</div>
                <p className='text-muted-foreground mt-1 text-sm'>{b.texto}</p>
              </div>
            ))}
          </div>
        </div>
      </PageContainer>
    );
  }

  // Ainda não é sócio (ou a mensalidade venceu): a oferta.
  const venceu = socio && !socio.ativa && socio.acesso_ate;
  const link = `/assinar?plano=sociedade-idm${data?.email ? `&email=${encodeURIComponent(data.email)}` : ''}`;
  return (
    <PageContainer pageHeaderAction={<BotaoAjuda artigo='assinatura' rotulo='Como funciona a assinatura' className='h-9' />}>
      <div className='grid gap-6 lg:grid-cols-[1.4fr_1fr]'>
        <section className='relative overflow-hidden rounded-3xl bg-[linear-gradient(170deg,#101B2D_0%,#1F3352_65%,#2F4A6D_100%)] p-8 text-[#FBF7F2] md:p-12'>
          <div className='absolute -right-24 -bottom-40 size-[420px] rounded-full bg-[radial-gradient(circle,#F6C667_0%,#F2A68B_35%,transparent_65%)] opacity-35 blur-2xl' />
          <div className='relative'>
            <span className='inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.2em] text-[#F2A68B] uppercase'>
              <IconSparkles className='size-3.5' /> Sociedade IDM
            </span>
            <h2 className='font-titulo mt-4 text-4xl leading-tight md:text-5xl'>
              Você não precisa atender <em className='text-[#F6C667]'>sozinho</em>.
            </h2>
            <p className='mt-4 max-w-lg text-[#FBF7F2]/75'>
              A comunidade de terapeutas do Instituto Despertamente: aulas, supervisão, colegas para trocar e a chance de receber clientes pelo Divã IDM. A
              Despertaweb já vem junto.
            </p>
            {venceu && (
              <p className='mt-4 rounded-xl bg-[#F2A68B]/20 px-4 py-3 text-sm'>
                Sua mensalidade da Sociedade ficou em aberto e o acesso foi pausado. Pague a mensalidade para voltar.
              </p>
            )}
            <div className='mt-8 grid gap-4 sm:grid-cols-2'>
              {BENEFICIOS.map((b) => (
                <div key={b.titulo} className='flex gap-3'>
                  <b.icone className='mt-0.5 size-5 shrink-0 text-[#F6C667]' />
                  <div>
                    <div className='font-semibold'>{b.titulo}</div>
                    <p className='text-sm text-[#FBF7F2]/65'>{b.texto}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <aside className='bg-card flex flex-col rounded-3xl border p-8'>
          <div className='text-muted-foreground text-sm'>Sociedade IDM</div>
          <div className='mt-2 text-4xl font-bold tabular-nums'>
            {reais(150)}
            <span className='text-muted-foreground text-base font-normal'> por mês</span>
          </div>
          <ul className='text-muted-foreground mt-6 space-y-2.5 text-sm'>
            {['Tudo da Despertaweb incluso', 'Área de membros com aulas e materiais', 'Supervisão e encontros', 'Pode ser aprovado no Divã IDM', 'Pix ou boleto, sem fidelidade'].map((t) => (
              <li key={t} className='flex gap-2'>
                <IconCheck className='text-primary mt-0.5 size-4 shrink-0' /> {t}
              </li>
            ))}
          </ul>
          <Link
            href={link}
            className='mt-8 inline-flex items-center justify-center gap-2 rounded-full bg-[#101B2D] px-6 py-4 font-semibold text-[#FBF7F2] transition hover:bg-[#1F3352] dark:bg-[#F6C667] dark:text-[#101B2D]'
          >
            {venceu ? 'Pagar a mensalidade' : 'Quero ser sócio'} <IconArrowRight className='size-4' />
          </Link>
          <p className='text-muted-foreground mt-3 text-center text-xs'>Use o mesmo e-mail desta conta para a área de membros ser liberada.</p>
        </aside>
      </div>
    </PageContainer>
  );
}
