'use client';

/**
 * Site de vendas da plataforma (pré-lançamento).
 * Estrutura e nível de acabamento inspirados no mercado (referência: WebPsi),
 * com texto, cores e marca próprios. Sem números de resultado nem depoimentos
 * enquanto não existirem dados reais: a chamada é para a lista de espera.
 */

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { motion } from 'motion/react';
import {
  IconArrowRight,
  IconBrandWhatsapp,
  IconCalendarEvent,
  IconCash,
  IconCheck,
  IconChevronDown,
  IconFileText,
  IconHeartHandshake,
  IconLink,
  IconLock,
  IconPlugConnected,
  IconReceipt2,
  IconShieldCheck,
  IconSparkles,
  IconUsers,
  IconWorld,
  IconX
} from '@tabler/icons-react';
import { MARCA } from '@/config/marca';

/* ------------------------------------------------------------------ */
/* utilidades                                                          */
/* ------------------------------------------------------------------ */

function Revela({ children, atraso = 0, className = '' }: { children: ReactNode; atraso?: number; className?: string }) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-60px' }}
      transition={{ duration: 0.7, delay: atraso / 1000, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}

function Selo({ children }: { children: ReactNode }) {
  return (
    <span className='border-primary/20 bg-primary/5 text-primary inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold tracking-wide uppercase'>
      {children}
    </span>
  );
}

function irPara(id: string) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
}

function BotaoPrincipal({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <button
      type='button'
      onClick={() => irPara('lista')}
      className={`group bg-primary text-primary-foreground shadow-primary/25 inline-flex items-center justify-center gap-2 rounded-full px-7 py-4 text-base font-semibold shadow-lg transition hover:-translate-y-0.5 hover:shadow-xl ${className}`}
    >
      {children}
      <IconArrowRight className='size-5 transition group-hover:translate-x-1' />
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* topo                                                                */
/* ------------------------------------------------------------------ */

function Topo() {
  const [rolou, setRolou] = useState(false);
  useEffect(() => {
    const f = () => setRolou(window.scrollY > 12);
    f();
    window.addEventListener('scroll', f, { passive: true });
    return () => window.removeEventListener('scroll', f);
  }, []);
  const links = [
    ['Funções', 'funcoes'],
    ['Para quem', 'para-quem'],
    ['Segurança', 'seguranca'],
    ['Planos', 'planos'],
    ['Dúvidas', 'duvidas']
  ];
  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 transition-all ${rolou ? 'bg-background/80 border-b backdrop-blur-xl' : 'bg-transparent'}`}
    >
      <div className='mx-auto flex h-16 max-w-6xl items-center justify-between px-5'>
        <a href='#' className='flex items-center gap-2.5'>
          <span className='bg-primary text-primary-foreground grid size-9 place-items-center rounded-xl text-base font-bold'>
            {MARCA.nome.slice(0, 1)}
          </span>
          <span className='leading-none'>
            <span className='block text-lg font-semibold'>{MARCA.nome}</span>
            <span className='text-muted-foreground block text-[11px]'>{MARCA.assinatura}</span>
          </span>
        </a>
        <nav className='hidden items-center gap-7 text-sm font-medium md:flex'>
          {links.map(([t, id]) => (
            <button key={id} type='button' onClick={() => irPara(id)} className='text-muted-foreground hover:text-foreground transition'>
              {t}
            </button>
          ))}
        </nav>
        <div className='flex items-center gap-2'>
          <a href='/dashboard/overview' className='text-muted-foreground hover:text-foreground hidden px-3 text-sm font-medium sm:block'>
            Ver o painel
          </a>
          <button
            type='button'
            onClick={() => irPara('lista')}
            className='bg-primary text-primary-foreground rounded-full px-4 py-2 text-sm font-semibold transition hover:opacity-90'
          >
            Entrar na lista
          </button>
        </div>
      </div>
    </header>
  );
}

/* ------------------------------------------------------------------ */
/* hero com o painel desenhado                                         */
/* ------------------------------------------------------------------ */

function MiniPainel() {
  const sessoes = [
    ['09:00', 'Marina A.', 'Confirmada', true],
    ['10:30', 'Beatriz S.', 'Online', true],
    ['13:00', 'Caio M.', 'Aguardando', false],
    ['15:30', 'Helena P.', 'Confirmada', true]
  ] as const;
  const barras = [38, 52, 46, 61, 58, 72, 69, 80];
  return (
    <div className='bg-card relative overflow-hidden rounded-2xl border shadow-2xl shadow-black/10'>
      <div className='flex items-center gap-1.5 border-b px-4 py-3'>
        <span className='size-2.5 rounded-full bg-red-400/70' />
        <span className='size-2.5 rounded-full bg-amber-400/70' />
        <span className='size-2.5 rounded-full bg-emerald-400/70' />
        <span className='text-muted-foreground ml-3 text-xs'>app.{MARCA.nome.toLowerCase()}.com.br</span>
      </div>
      <div className='grid grid-cols-[150px_1fr] max-sm:grid-cols-1'>
        <aside className='bg-muted/40 hidden space-y-1 border-r p-3 text-xs sm:block'>
          {['Início', 'Agenda', 'Clientes', 'Financeiro', 'Nota fiscal', 'Link da bio', 'Meu site'].map((m, i) => (
            <div key={m} className={`rounded-lg px-2.5 py-1.5 ${i === 0 ? 'bg-primary/10 text-primary font-semibold' : 'text-muted-foreground'}`}>
              {m}
            </div>
          ))}
        </aside>
        <div className='space-y-3 p-4'>
          <div className='grid grid-cols-3 gap-2'>
            {[
              ['Recebido', 'R$ 9.850'],
              ['Sessões', '72'],
              ['Presença', '96%']
            ].map(([a, b]) => (
              <div key={a} className='rounded-xl border p-2.5'>
                <div className='text-muted-foreground text-[10px]'>{a}</div>
                <div className='text-sm font-bold tabular-nums'>{b}</div>
              </div>
            ))}
          </div>
          <div className='rounded-xl border p-3'>
            <div className='text-muted-foreground mb-2 text-[10px]'>Faturamento</div>
            <div className='flex h-16 items-end gap-1.5'>
              {barras.map((h, i) => (
                <motion.div
                  key={i}
                  className='bg-primary/80 flex-1 rounded-t'
                  initial={{ height: 0 }}
                  animate={{ height: `${h}%` }}
                  transition={{ delay: 0.4 + i * 0.07, duration: 0.6, ease: 'easeOut' }}
                />
              ))}
            </div>
          </div>
          <div className='space-y-1.5'>
            {sessoes.map(([h, n, s, p]) => (
              <div key={h} className='flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-[11px]'>
                <span className='text-muted-foreground w-9 tabular-nums'>{h}</span>
                <span className='flex-1 font-medium'>{n}</span>
                <span className='text-muted-foreground hidden sm:inline'>{s}</span>
                <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${p ? 'bg-primary/10 text-primary' : 'bg-accent text-accent-foreground'}`}>
                  {p ? 'Pago' : 'A cobrar'}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function Flutuante({ children, className, atraso }: { children: ReactNode; className: string; atraso: number }) {
  return (
    <motion.div
      className={`bg-card absolute z-10 flex items-center gap-2.5 rounded-2xl border px-3.5 py-2.5 text-xs shadow-xl ${className}`}
      initial={{ opacity: 0, y: 16, scale: 0.95 }}
      animate={{ opacity: 1, y: [0, -6, 0], scale: 1 }}
      transition={{
        opacity: { delay: atraso, duration: 0.5 },
        scale: { delay: atraso, duration: 0.5 },
        y: { delay: atraso + 0.5, duration: 4, repeat: Infinity, ease: 'easeInOut' }
      }}
    >
      {children}
    </motion.div>
  );
}

function Hero() {
  return (
    <section className='relative overflow-hidden pt-32 pb-20 md:pt-40'>
      <div className='bg-primary/15 absolute -top-40 left-1/2 -z-10 size-[700px] -translate-x-1/2 rounded-full blur-3xl' />
      <div className='bg-accent absolute top-40 -right-40 -z-10 size-[420px] rounded-full opacity-70 blur-3xl' />
      <div className='mx-auto grid max-w-6xl items-center gap-14 px-5 lg:grid-cols-[1.05fr_1fr]'>
        <div>
          <Revela>
            <Selo>
              <IconSparkles className='size-3.5' /> Para psicanalistas, terapeutas e consteladores
            </Selo>
          </Revela>
          <Revela atraso={80}>
            <h1 className='mt-6 font-titulo text-4xl leading-[1.08] font-semibold tracking-tight md:text-6xl'>
              Seu consultório inteiro, <span className='text-primary italic'>num lugar só.</span>
            </h1>
          </Revela>
          <Revela atraso={160}>
            <p className='text-muted-foreground mt-6 max-w-xl text-lg leading-relaxed'>
              Agenda com link para o cliente marcar sozinho, cobrança por Pix e cartão no seu próprio checkout, nota fiscal
              automática, ficha completa de cada cliente e o seu site profissional pronto. Feito para quem atende com escuta,
              não com planilha.
            </p>
          </Revela>
          <Revela atraso={240} className='mt-9 flex flex-wrap items-center gap-4'>
            <BotaoPrincipal>Quero acesso antecipado</BotaoPrincipal>
            <span className='text-muted-foreground text-sm'>Lançamento em breve · preço de lançamento para a lista</span>
          </Revela>
          <Revela atraso={320} className='text-muted-foreground mt-10 flex flex-wrap gap-x-6 gap-y-2 text-sm'>
            {['Tudo liberado em um plano só', 'Dados protegidos pela LGPD', 'Cancele quando quiser'].map((t) => (
              <span key={t} className='flex items-center gap-1.5'>
                <IconCheck className='text-primary size-4' /> {t}
              </span>
            ))}
          </Revela>
        </div>
        <Revela atraso={200} className='relative'>
          <MiniPainel />
          <Flutuante className='-top-5 -left-4 md:-left-10' atraso={0.9}>
            <IconBrandWhatsapp className='size-5 text-emerald-500' />
            <span>
              <b className='block'>Lembrete enviado</b>
              <span className='text-muted-foreground'>Sessão de amanhã às 10:30</span>
            </span>
          </Flutuante>
          <Flutuante className='top-1/2 -right-3 md:-right-8' atraso={1.3}>
            <IconCash className='text-primary size-5' />
            <span>
              <b className='block'>Pix recebido · R$ 180</b>
              <span className='text-muted-foreground'>Direto na sua conta</span>
            </span>
          </Flutuante>
          <Flutuante className='-bottom-5 left-6' atraso={1.7}>
            <IconReceipt2 className='size-5 text-amber-600' />
            <span>
              <b className='block'>Nota fiscal emitida</b>
              <span className='text-muted-foreground'>Enviada ao cliente</span>
            </span>
          </Flutuante>
        </Revela>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* faixa de funções                                                    */
/* ------------------------------------------------------------------ */

function Faixa() {
  const itens = ['Agenda online', 'Link de agendamento', 'Checkout próprio', 'Pix e cartão', 'Nota fiscal automática', 'Ficha do cliente', 'Lembretes no WhatsApp', 'Link da bio', 'Site profissional', 'Painel financeiro', 'Guardião de dados'];
  const linha = [...itens, ...itens];
  return (
    <div className='bg-primary text-primary-foreground overflow-hidden py-4'>
      <motion.div
        className='flex w-max gap-10 text-sm font-semibold tracking-wide uppercase'
        animate={{ x: ['0%', '-50%'] }}
        transition={{ duration: 40, repeat: Infinity, ease: 'linear' }}
      >
        {linha.map((t, i) => (
          <span key={i} className='flex items-center gap-10'>
            {t} <span className='opacity-50'>✦</span>
          </span>
        ))}
      </motion.div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* a dor                                                               */
/* ------------------------------------------------------------------ */

function Dor() {
  const lista = [
    ['Confirmar sessão um por um no WhatsApp', 'toda semana'],
    ['Cobrar quem esqueceu de pagar', 'sem graça'],
    ['Emitir nota no portal da prefeitura', 'uma por uma'],
    ['Lembrar o que foi falado na última sessão', 'no caderno'],
    ['Montar o site e a página do Instagram', 'fica para depois']
  ];
  return (
    <section className='py-24'>
      <div className='mx-auto grid max-w-6xl items-center gap-14 px-5 lg:grid-cols-2'>
        <div>
          <Revela>
            <Selo>A parte que ninguém ensina na formação</Selo>
          </Revela>
          <Revela atraso={80}>
            <h2 className='mt-5 font-titulo text-3xl leading-tight font-semibold md:text-5xl'>
              Você se formou para atender. Não para ser secretária, cobradora e designer.
            </h2>
          </Revela>
          <Revela atraso={160}>
            <p className='text-muted-foreground mt-6 text-lg leading-relaxed'>
              A sessão acaba e começa o outro expediente: mensagem de confirmação, cobrança, recibo, nota, anotação. O
              cliente novo procura você no Instagram e não encontra um lugar para marcar. Não é falta de organização. É falta
              de uma ferramenta feita para o seu jeito de atender.
            </p>
          </Revela>
        </div>
        <Revela atraso={120}>
          <div className='bg-card rounded-3xl border p-7 shadow-xl shadow-black/5'>
            <div className='text-muted-foreground mb-5 text-xs font-semibold tracking-widest uppercase'>A semana que ninguém vê</div>
            <div className='divide-y'>
              {lista.map(([a, b]) => (
                <div key={a} className='flex items-center justify-between gap-4 py-3.5'>
                  <span className='flex items-center gap-3 text-sm font-medium'>
                    <IconX className='size-4 shrink-0 text-red-500' /> {a}
                  </span>
                  <span className='text-muted-foreground shrink-0 text-xs'>{b}</span>
                </div>
              ))}
            </div>
            <div className='bg-primary/5 mt-5 flex items-center justify-between rounded-2xl px-4 py-3.5'>
              <span className='text-sm font-semibold'>Com o {MARCA.nome}</span>
              <span className='text-primary text-sm font-bold'>tudo isso no automático</span>
            </div>
          </div>
        </Revela>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* funções                                                             */
/* ------------------------------------------------------------------ */

const FUNCOES = [
  {
    icone: IconCalendarEvent,
    titulo: 'Agenda com link de agendamento',
    texto: 'O cliente escolhe o horário livre e marca sozinho pelo seu link. Confirmação e lembrete saem pelo WhatsApp, sem você digitar nada.',
    grande: false
  },
  {
    icone: IconCash,
    titulo: 'Checkout próprio, com a sua marca',
    texto: 'Cobre sessão, pacote ou mensalidade por Pix ou cartão. O dinheiro cai direto na sua conta.',
    grande: false
  },
  {
    icone: IconReceipt2,
    titulo: 'Nota fiscal automática',
    texto: 'Pagou, a nota sai. Conecte o seu emissor uma vez e esqueça o portal da prefeitura.',
    grande: false
  },
  {
    icone: IconUsers,
    titulo: 'Ficha completa de cada cliente',
    texto: 'Histórico de sessões, faltas, pagamentos, saldo de pacote, documentos e anotações numa linha do tempo.',
    grande: false
  },
  {
    icone: IconLink,
    titulo: 'Link da bio pronto',
    texto: 'Uma página bonita para o Instagram, com botão de agendar, WhatsApp e site. Você escolhe as cores.',
    grande: false
  },
  {
    icone: IconWorld,
    titulo: 'Seu site profissional em minutos',
    texto: 'Responda algumas perguntas sobre o seu trabalho e receba o site pronto, já com o botão de agendamento. Sem código, sem designer.',
    grande: false
  }
];

function Funcoes() {
  return (
    <section id='funcoes' className='bg-muted/40 py-24'>
      <div className='mx-auto max-w-6xl px-5'>
        <div className='mx-auto max-w-2xl text-center'>
          <Revela>
            <Selo>Tudo liberado desde o primeiro dia</Selo>
          </Revela>
          <Revela atraso={80}>
            <h2 className='mt-5 font-titulo text-3xl font-semibold md:text-5xl'>Do primeiro contato à nota fiscal</h2>
          </Revela>
          <Revela atraso={140}>
            <p className='text-muted-foreground mt-5 text-lg'>
              Cada etapa da relação com o cliente num só sistema. Nada de funcionalidade travada em plano mais caro.
            </p>
          </Revela>
        </div>
        <div className='mt-14 grid gap-5 md:grid-cols-3'>
          {FUNCOES.map((f, i) => (
            <Revela key={f.titulo} atraso={i * 70} className={f.grande ? 'md:col-span-2' : ''}>
              <div className='group bg-card hover:border-primary/40 relative h-full overflow-hidden rounded-3xl border p-7 transition hover:-translate-y-1 hover:shadow-xl'>
                <div className='bg-primary/10 group-hover:bg-primary/20 absolute -top-16 -right-16 size-40 rounded-full blur-2xl transition' />
                <div className='bg-primary text-primary-foreground relative grid size-12 place-items-center rounded-2xl shadow-md'>
                  <f.icone className='size-6' />
                </div>
                <h3 className='relative mt-6 text-xl font-semibold'>{f.titulo}</h3>
                <p className='text-muted-foreground relative mt-3 leading-relaxed'>{f.texto}</p>
              </div>
            </Revela>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* conectores                                                          */
/* ------------------------------------------------------------------ */

function Conectores() {
  const pag = ['Mercado Pago', 'Asaas', 'PagBank', 'Pix direto'];
  const nota = ['Emissor integrado', 'Emissor Nacional (gov.br)', 'eNotas', 'NFE.io'];
  return (
    <section className='py-24'>
      <div className='mx-auto grid max-w-6xl items-center gap-14 px-5 lg:grid-cols-2'>
        <div>
          <Revela>
            <Selo>
              <IconPlugConnected className='size-3.5' /> Conectores
            </Selo>
          </Revela>
          <Revela atraso={80}>
            <h2 className='mt-5 font-titulo text-3xl leading-tight font-semibold md:text-5xl'>Conecte a sua conta em um clique</h2>
          </Revela>
          <Revela atraso={160}>
            <p className='text-muted-foreground mt-6 text-lg leading-relaxed'>
              Você escolhe onde quer receber e qual emissor de nota usar. Clica em conectar, autoriza na sua conta e pronto: o
              seu checkout passa a gerar Pix e cartão, e cada pagamento confirmado vira nota fiscal.
            </p>
          </Revela>
          <Revela atraso={220}>
            <p className='text-muted-foreground mt-4 text-sm'>Ainda não tem CNPJ ou certificado digital? A plataforma indica o caminho.</p>
          </Revela>
        </div>
        <Revela atraso={120}>
          <div className='grid gap-5 sm:grid-cols-2'>
            {[
              ['Receber pagamentos', pag, IconCash],
              ['Emitir nota fiscal', nota, IconFileText]
            ].map(([titulo, lista, Icone]) => {
              const I = Icone as typeof IconCash;
              return (
                <div key={titulo as string} className='bg-card rounded-3xl border p-6 shadow-lg shadow-black/5'>
                  <div className='flex items-center gap-2 text-sm font-semibold'>
                    <I className='text-primary size-5' /> {titulo as string}
                  </div>
                  <div className='mt-5 space-y-2.5'>
                    {(lista as string[]).map((n, i) => (
                      <div key={n} className='flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm'>
                        <span className='font-medium'>{n}</span>
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${i === 0 ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
                        >
                          {i === 0 ? 'Conectado' : 'Conectar'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </Revela>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* ecossistema IDM                                                     */
/* ------------------------------------------------------------------ */

function Ecossistema() {
  const cards = [
    {
      icone: IconWorld,
      titulo: 'Gestão do consultório',
      texto: 'Agenda, clientes, cobrança, nota e presença online. A base de tudo.'
    },
    {
      icone: IconHeartHandshake,
      titulo: 'Sociedade IDM',
      texto: 'Supervisão, aulas, cursos internos e uma rede de colegas para você não crescer sozinho.'
    },
    {
      icone: IconUsers,
      titulo: 'Atendimentos pelo Divã IDM',
      texto: 'Associados da Sociedade podem ser aprovados para atender clientes que chegam pelo Divã IDM.'
    }
  ];
  return (
    <section id='para-quem' className='bg-foreground text-background relative overflow-hidden py-24'>
      <div className='bg-primary/40 absolute -top-40 -left-40 size-[520px] rounded-full blur-3xl' />
      <div className='relative mx-auto max-w-6xl px-5'>
        <div className='max-w-2xl'>
          <Revela>
            <span className='inline-flex rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-semibold tracking-wide uppercase'>
              Mais que um sistema
            </span>
          </Revela>
          <Revela atraso={80}>
            <h2 className='mt-5 font-titulo text-3xl leading-tight font-semibold md:text-5xl'>
              Feito por quem forma terapeutas há anos
            </h2>
          </Revela>
          <Revela atraso={160}>
            <p className='mt-6 text-lg leading-relaxed opacity-75'>
              O {MARCA.nome} nasce dentro do IDM, o Instituto Despertamente. Por isso fala a língua da psicanálise, das
              terapias integrativas e da constelação, e não só da psicologia clínica. E se conecta ao que o IDM já oferece
              para a sua carreira.
            </p>
          </Revela>
        </div>
        <div className='mt-14 grid gap-5 md:grid-cols-3'>
          {cards.map((c, i) => (
            <Revela key={c.titulo} atraso={i * 90}>
              <div className='h-full rounded-3xl border border-white/10 bg-white/5 p-7 backdrop-blur transition hover:bg-white/10'>
                <c.icone className='text-primary size-8' />
                <h3 className='mt-5 text-xl font-semibold'>{c.titulo}</h3>
                <p className='mt-3 leading-relaxed opacity-70'>{c.texto}</p>
              </div>
            </Revela>
          ))}
        </div>
        <Revela atraso={200}>
          <p className='mt-10 text-sm opacity-60'>
            Atende como psicanalista, terapeuta integrativo, constelador, hipnoterapeuta ou numerólogo? O {MARCA.nome} foi
            pensado para você.
          </p>
        </Revela>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Guardião                                                            */
/* ------------------------------------------------------------------ */

function Guardiao() {
  const itens = [
    ['Anotações criptografadas', 'Só você lê o que escreve sobre cada cliente.'],
    ['Verificação em duas etapas', 'Login protegido mesmo se alguém descobrir a sua senha.'],
    ['Registro de acesso', 'Você vê quem abriu cada ficha e quando.'],
    ['Backup diário', 'Cópias de segurança automáticas, todos os dias.'],
    ['Termo de consentimento', 'O cliente aceita pelo link, e fica guardado na ficha.'],
    ['Declaração para o cliente', 'Um documento com as proteções ativas na sua conta, para você enviar.']
  ];
  return (
    <section id='seguranca' className='py-24'>
      <div className='mx-auto max-w-6xl px-5'>
        <div className='grid items-start gap-14 lg:grid-cols-[0.9fr_1.1fr]'>
          <div className='lg:sticky lg:top-28'>
            <Revela>
              <Selo>
                <IconShieldCheck className='size-3.5' /> Guardião
              </Selo>
            </Revela>
            <Revela atraso={80}>
              <h2 className='mt-5 font-titulo text-3xl leading-tight font-semibold md:text-5xl'>O sigilo dos seus clientes é inegociável</h2>
            </Revela>
            <Revela atraso={160}>
              <p className='text-muted-foreground mt-6 text-lg leading-relaxed'>
                O que o cliente conta para você é dado sensível. O Guardião é o conjunto de proteções do {MARCA.nome}, pensado
                a partir da LGPD, para você atender tranquilo e poder mostrar isso a quem confia em você.
              </p>
            </Revela>
          </div>
          <div className='grid gap-4 sm:grid-cols-2'>
            {itens.map(([t, d], i) => (
              <Revela key={t} atraso={i * 60}>
                <div className='bg-card h-full rounded-2xl border p-6'>
                  <IconLock className='text-primary size-6' />
                  <h3 className='mt-4 font-semibold'>{t}</h3>
                  <p className='text-muted-foreground mt-2 text-sm leading-relaxed'>{d}</p>
                </div>
              </Revela>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* comparativo                                                         */
/* ------------------------------------------------------------------ */

function Comparativo() {
  const linhas = [
    ['Confirmação de sessão', 'Mensagem uma a uma', 'Automática no WhatsApp'],
    ['Agendamento', 'Troca de mensagens', 'Link onde o cliente marca'],
    ['Cobrança', 'Chave Pix e constrangimento', 'Checkout com Pix e cartão'],
    ['Nota fiscal', 'Portal da prefeitura', 'Automática no pagamento'],
    ['Histórico do cliente', 'Caderno e arquivos soltos', 'Ficha completa e protegida'],
    ['Presença online', 'Fica para depois', 'Site e link da bio prontos']
  ];
  return (
    <section className='bg-muted/40 py-24'>
      <div className='mx-auto max-w-5xl px-5'>
        <Revela className='text-center'>
          <h2 className='font-titulo text-3xl font-semibold md:text-5xl'>O improviso serve para começar</h2>
          <p className='text-muted-foreground mt-5 text-lg'>Compare a rotina sem e com o {MARCA.nome}.</p>
        </Revela>
        <Revela atraso={120}>
          <div className='bg-card mt-12 overflow-hidden rounded-3xl border shadow-xl shadow-black/5'>
            <div className='grid grid-cols-[1.1fr_1fr_1fr] border-b text-sm font-semibold'>
              <div className='p-4' />
              <div className='text-muted-foreground p-4'>Do jeito de hoje</div>
              <div className='bg-primary/5 text-primary p-4'>Com o {MARCA.nome}</div>
            </div>
            {linhas.map(([a, b, c]) => (
              <div key={a} className='grid grid-cols-[1.1fr_1fr_1fr] border-b text-sm last:border-0'>
                <div className='p-4 font-medium'>{a}</div>
                <div className='text-muted-foreground flex items-center gap-2 p-4'>
                  <IconX className='size-4 shrink-0 text-red-500' /> {b}
                </div>
                <div className='bg-primary/5 flex items-center gap-2 p-4 font-medium'>
                  <IconCheck className='text-primary size-4 shrink-0' /> {c}
                </div>
              </div>
            ))}
          </div>
        </Revela>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* planos                                                              */
/* ------------------------------------------------------------------ */

function Planos() {
  const incluso = ['Agenda e link de agendamento', 'Checkout com Pix e cartão', 'Nota fiscal automática', 'Ficha e histórico de clientes', 'Lembretes no WhatsApp', 'Link da bio e site profissional', 'Guardião de dados'];
  return (
    <section id='planos' className='py-24'>
      <div className='mx-auto max-w-6xl px-5'>
        <div className='mx-auto max-w-2xl text-center'>
          <Revela>
            <Selo>Valores de lançamento</Selo>
          </Revela>
          <Revela atraso={80}>
            <h2 className='mt-5 font-titulo text-3xl font-semibold md:text-5xl'>Um plano. Tudo liberado.</h2>
          </Revela>
          <Revela atraso={140}>
            <p className='text-muted-foreground mt-5 text-lg'>Quem entra na lista de espera garante o preço de lançamento.</p>
          </Revela>
        </div>
        <div className='mt-14 grid gap-6 lg:grid-cols-3'>
          <Revela>
            <div className='bg-card flex h-full flex-col rounded-3xl border p-8'>
              <div className='text-muted-foreground text-sm font-semibold'>Mensal</div>
              <div className='mt-4 flex items-baseline gap-1'>
                <span className='text-4xl font-bold'>R$ 49,90</span>
                <span className='text-muted-foreground'>/mês</span>
              </div>
              <p className='text-muted-foreground mt-2 text-sm'>Sem fidelidade.</p>
              <ul className='mt-7 flex-1 space-y-3 text-sm'>
                {incluso.map((t) => (
                  <li key={t} className='flex gap-2.5'>
                    <IconCheck className='text-primary size-5 shrink-0' /> {t}
                  </li>
                ))}
              </ul>
              <button type='button' onClick={() => irPara('lista')} className='hover:bg-muted mt-8 rounded-full border py-3.5 font-semibold transition'>
                Entrar na lista
              </button>
            </div>
          </Revela>
          <Revela atraso={90}>
            <div className='bg-primary text-primary-foreground shadow-primary/30 relative flex h-full flex-col rounded-3xl p-8 shadow-2xl lg:-translate-y-4'>
              <span className='bg-background text-foreground absolute -top-3 left-8 rounded-full px-3 py-1 text-xs font-bold'>Mais escolhido</span>
              <div className='text-sm font-semibold opacity-80'>Anual</div>
              <div className='mt-4 flex items-baseline gap-1'>
                <span className='text-lg font-semibold'>12x</span>
                <span className='text-4xl font-bold'>R$ 39,90</span>
              </div>
              <p className='mt-2 text-sm opacity-80'>No cartão. Equivale a 2 meses grátis.</p>
              <ul className='mt-7 flex-1 space-y-3 text-sm'>
                {incluso.map((t) => (
                  <li key={t} className='flex gap-2.5'>
                    <IconCheck className='size-5 shrink-0' /> {t}
                  </li>
                ))}
              </ul>
              <button type='button' onClick={() => irPara('lista')} className='bg-background text-foreground mt-8 rounded-full py-3.5 font-semibold transition hover:opacity-90'>
                Quero o anual
              </button>
            </div>
          </Revela>
          <Revela atraso={180}>
            <div className='from-accent/60 to-card flex h-full flex-col rounded-3xl border bg-gradient-to-b p-8'>
              <div className='text-accent-foreground flex items-center gap-2 text-sm font-semibold'>
                <IconHeartHandshake className='size-5' /> Sociedade IDM
              </div>
              <div className='mt-4 flex items-baseline gap-1'>
                <span className='text-4xl font-bold'>R$ 150</span>
                <span className='text-muted-foreground'>/mês</span>
              </div>
              <p className='text-muted-foreground mt-2 text-sm'>A plataforma completa já inclusa.</p>
              <ul className='mt-7 flex-1 space-y-3 text-sm'>
                {['Tudo do plano anual', 'Supervisão e acompanhamento', 'Aulas e cursos internos', 'Rede de colegas terapeutas', 'Pode ser aprovado para atender pelo Divã IDM'].map((t) => (
                  <li key={t} className='flex gap-2.5'>
                    <IconCheck className='text-primary size-5 shrink-0' /> {t}
                  </li>
                ))}
              </ul>
              <button type='button' onClick={() => irPara('lista')} className='hover:bg-muted mt-8 rounded-full border py-3.5 font-semibold transition'>
                Quero a Sociedade
              </button>
            </div>
          </Revela>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* dúvidas                                                             */
/* ------------------------------------------------------------------ */

const DUVIDAS = [
  ['Para quem é o ' + MARCA.nome + '?', 'Para terapeutas que atendem por sessão: psicanalistas, terapeutas integrativos, consteladores, hipnoterapeutas, numerólogos e outras abordagens. Também serve para quem está começando a atender.'],
  ['Quando a plataforma fica pronta?', 'Estamos em fase final de construção. Quem está na lista de espera recebe o acesso primeiro, com o preço de lançamento.'],
  ['O dinheiro do cliente passa pela plataforma?', 'Não. Você conecta a sua própria conta de pagamento e o valor cai direto nela. A plataforma só gera a cobrança e dá baixa quando o pagamento é confirmado.'],
  ['Preciso ter CNPJ para usar?', 'Não para usar a agenda, a ficha dos clientes e a cobrança. A nota fiscal automática exige CNPJ e certificado digital; sem eles, a plataforma gera recibos.'],
  ['Meus dados e os dos meus clientes ficam seguros?', 'Sim. As anotações são criptografadas, o login tem verificação em duas etapas, há backup diário e registro de acesso, e o tratamento dos dados segue a LGPD.'],
  ['Qual a diferença entre o plano e a Sociedade IDM?', 'O plano é o sistema completo. A Sociedade IDM inclui o sistema e soma supervisão, aulas, rede de colegas e a possibilidade de atender pelo Divã IDM.']
];

function Duvidas() {
  const [aberta, setAberta] = useState(0);
  return (
    <section id='duvidas' className='bg-muted/40 py-24'>
      <div className='mx-auto max-w-3xl px-5'>
        <Revela className='text-center'>
          <h2 className='font-titulo text-3xl font-semibold md:text-5xl'>Dúvidas frequentes</h2>
        </Revela>
        <div className='mt-12 space-y-3'>
          {DUVIDAS.map(([p, r], i) => (
            <Revela key={p} atraso={i * 50}>
              <div className='bg-card overflow-hidden rounded-2xl border'>
                <button
                  type='button'
                  onClick={() => setAberta(aberta === i ? -1 : i)}
                  className='flex w-full items-center justify-between gap-4 px-6 py-5 text-left font-semibold'
                >
                  {p}
                  <IconChevronDown className={`size-5 shrink-0 transition ${aberta === i ? 'rotate-180' : ''}`} />
                </button>
                <motion.div
                  initial={false}
                  animate={{ height: aberta === i ? 'auto' : 0, opacity: aberta === i ? 1 : 0 }}
                  transition={{ duration: 0.3 }}
                  className='overflow-hidden'
                >
                  <p className='text-muted-foreground px-6 pb-5 leading-relaxed'>{r}</p>
                </motion.div>
              </div>
            </Revela>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* lista de espera                                                     */
/* ------------------------------------------------------------------ */

function formatarZap(v: string) {
  const d = v.replace(/\D/g, '').replace(/^55(?=\d{10,11}$)/, '').slice(0, 11);
  if (d.length <= 2) return d;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

function ListaEspera() {
  const [nome, setNome] = useState('');
  const [zap, setZap] = useState('');
  const [perfil, setPerfil] = useState('Psicanalista');
  const [estado, setEstado] = useState<'livre' | 'enviando' | 'ok' | 'erro'>('livre');
  const [erro, setErro] = useState('');
  const isca = useRef<HTMLInputElement>(null);

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    setEstado('enviando');
    setErro('');
    const qs = new URLSearchParams(window.location.search);
    const res = await fetch('/api/lista-espera', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nome,
        whatsapp: zap.replace(/\D/g, ''),
        perfil,
        website: isca.current?.value ?? '',
        utm_source: qs.get('utm_source') ?? '',
        utm_campaign: qs.get('utm_campaign') ?? ''
      })
    }).catch(() => null);
    const json = res ? await res.json().catch(() => ({})) : {};
    if (res?.ok) setEstado('ok');
    else {
      setEstado('erro');
      setErro(json.error ?? 'Não foi possível registrar agora. Tente de novo.');
    }
  }

  return (
    <section id='lista' className='relative overflow-hidden py-24'>
      <div className='bg-primary/15 absolute -bottom-40 left-1/2 -z-10 size-[700px] -translate-x-1/2 rounded-full blur-3xl' />
      <div className='mx-auto max-w-5xl px-5'>
        <Revela>
          <div className='bg-card grid overflow-hidden rounded-[2rem] border shadow-2xl shadow-black/10 lg:grid-cols-2'>
            <div className='bg-primary text-primary-foreground relative p-10'>
              <div className='absolute -right-20 -bottom-20 size-64 rounded-full bg-white/10 blur-2xl' />
              <h2 className='relative font-titulo text-3xl leading-tight font-semibold md:text-4xl'>Entre na lista e garanta o preço de lançamento</h2>
              <p className='relative mt-5 leading-relaxed opacity-85'>
                Os primeiros terapeutas da lista recebem acesso antes de todo mundo e ajudam a definir as próximas funções.
              </p>
              <ul className='relative mt-8 space-y-3 text-sm'>
                {['Acesso antecipado', 'Preço de lançamento garantido', 'Ajuda para configurar tudo'].map((t) => (
                  <li key={t} className='flex items-center gap-2.5'>
                    <IconCheck className='size-5' /> {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className='p-10'>
              {estado === 'ok' ? (
                <div className='flex h-full flex-col items-center justify-center text-center'>
                  <div className='bg-primary text-primary-foreground grid size-16 place-items-center rounded-full'>
                    <IconCheck className='size-8' />
                  </div>
                  <h3 className='mt-6 text-2xl font-semibold'>Você está na lista</h3>
                  <p className='text-muted-foreground mt-3'>Vamos avisar pelo WhatsApp assim que o seu acesso estiver liberado.</p>
                </div>
              ) : (
                <form onSubmit={enviar} className='space-y-5'>
                  <div>
                    <label className='text-sm font-semibold' htmlFor='nome'>
                      Seu nome
                    </label>
                    <input
                      id='nome'
                      required
                      value={nome}
                      onChange={(e) => setNome(e.target.value)}
                      className='bg-background focus:border-primary focus:ring-primary/20 mt-2 w-full rounded-xl border px-4 py-3.5 outline-none focus:ring-4'
                      placeholder='Como você quer ser chamado'
                    />
                  </div>
                  <div>
                    <label className='text-sm font-semibold' htmlFor='zap'>
                      WhatsApp com DDD
                    </label>
                    <input
                      id='zap'
                      required
                      inputMode='tel'
                      value={zap}
                      onChange={(e) => setZap(formatarZap(e.target.value))}
                      className='bg-background focus:border-primary focus:ring-primary/20 mt-2 w-full rounded-xl border px-4 py-3.5 outline-none focus:ring-4'
                      placeholder='(11) 91234-5678'
                    />
                  </div>
                  <div>
                    <label className='text-sm font-semibold' htmlFor='perfil'>
                      Como você atende
                    </label>
                    <select
                      id='perfil'
                      value={perfil}
                      onChange={(e) => setPerfil(e.target.value)}
                      className='bg-background focus:border-primary focus:ring-primary/20 mt-2 w-full rounded-xl border px-4 py-3.5 outline-none focus:ring-4'
                    >
                      {['Psicanalista', 'Terapeuta integrativo', 'Constelador', 'Hipnoterapeuta', 'Numerólogo', 'Psicólogo', 'Outra abordagem'].map((p) => (
                        <option key={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  <input ref={isca} name='website' tabIndex={-1} autoComplete='off' className='hidden' aria-hidden />
                  {estado === 'erro' && <p className='text-sm text-red-600'>{erro}</p>}
                  <button
                    type='submit'
                    disabled={estado === 'enviando'}
                    className='bg-primary text-primary-foreground shadow-primary/25 w-full rounded-full py-4 font-semibold shadow-lg transition hover:opacity-90 disabled:opacity-60'
                  >
                    {estado === 'enviando' ? 'Enviando…' : 'Quero acesso antecipado'}
                  </button>
                  <p className='text-muted-foreground text-center text-xs'>Seus dados ficam protegidos e você pode sair da lista quando quiser.</p>
                </form>
              )}
            </div>
          </div>
        </Revela>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* rodapé                                                              */
/* ------------------------------------------------------------------ */

function Rodape() {
  return (
    <footer className='border-t py-12'>
      <div className='mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-6 px-5 text-sm'>
        <div className='flex items-center gap-2.5'>
          <span className='bg-primary text-primary-foreground grid size-8 place-items-center rounded-lg font-bold'>{MARCA.nome.slice(0, 1)}</span>
          <span>
            <b>{MARCA.nome}</b> <span className='text-muted-foreground'>{MARCA.assinatura} · Instituto Despertamente</span>
          </span>
        </div>
        <span className='text-muted-foreground'>© {new Date().getFullYear()} · Feito para quem cuida de pessoas</span>
      </div>
    </footer>
  );
}

export function Landing() {
  return (
    <div className='bg-background text-foreground min-h-screen overflow-x-hidden'>
      <Topo />
      <main>
        <Hero />
        <Faixa />
        <Dor />
        <Funcoes />
        <Conectores />
        <Ecossistema />
        <Guardiao />
        <Comparativo />
        <Planos />
        <Duvidas />
        <ListaEspera />
      </main>
      <Rodape />
    </div>
  );
}
