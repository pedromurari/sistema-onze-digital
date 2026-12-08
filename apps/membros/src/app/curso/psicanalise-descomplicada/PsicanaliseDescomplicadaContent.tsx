'use client'

/**
 * Curso online ao vivo "Psicanálise Descomplicada" (IDM pelo Brasil Online),
 * com Rodrygo Murari e Jocimara Anjos.
 *
 * Decisão do Pedro e do Rodrygo (08/12/2026): o workshop pago não pegou;
 * a porta de entrada passa a ser o formato do IDM pelo Brasil (ingresso
 * barato, 3 horas, grupo de WhatsApp aquecendo, fechamento na Formação),
 * só que online. O conteúdo é o do IDM pelo Brasil de Psicanálise que
 * rodou em Curitiba (#20, set/2026): três pilares, O Despertar, A Cura e
 * A Revelação. "Atos suicidas" ficou fora da página e do anúncio de
 * propósito (tema sensível para página de venda e política da Meta).
 *
 * Mesmo desenho da página do Cicatrizes que Curam / Seu Ano 2027 (design
 * system `fds`, animações de ../../workshop/seu-ano-2027/animacoes).
 * Checkout: edição `psicanalise-descomplicada-01` em workshop_edicoes (CRM).
 *
 * Copy: sem gíria, sem prometer resultado terapêutico, sem afirmar condição
 * da pessoa no título (política de atributos pessoais da Meta).
 */

import Image from 'next/image'
import {
  ArrowRight,
  Brain,
  CalendarDays,
  CheckCircle,
  Clock,
  FileText,
  HeartHandshake,
  MessageCircle,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { FaixaLetreiro } from '@/components/marketing/FaixaLetreiro'
import {
  AnimacoesSempre, BotaoBrilho, CartaoHolofote, Reveal, TextoDourado, TituloRevelado,
} from '../../workshop/seu-ano-2027/animacoes'

const CHECKOUT_URL = 'https://sistema.institutodespertamente.com.br/workshop/psicanalise-descomplicada-01/inscricao'
const DATA_CURTA = 'Domingo, 20 de dezembro'
const HORARIO = '14h às 17h (Brasília)'
const PRECO = 'R$ 26'
const TEXTO_CTA = `Quero meu lugar · ${PRECO}`

/* ── Dados ─────────────────────────────────────────────────────────────── */

const FAIXA_TOPO = ['IDM pelo Brasil Online', 'Curso ao vivo de 3 horas', `${DATA_CURTA}, às 14h`, 'Com Rodrygo Murari e Jocimara Anjos', `Ingresso ${PRECO}`]
const FAIXA_PRECO = [`Ingresso ${PRECO} no Pix`, 'Certificado de participação', 'Material de apoio', 'Grupo da turma no WhatsApp']
const FAIXA_FIM = ['Psicanálise sem complicação', `${DATA_CURTA}, 14h`, 'Ao vivo com Rodrygo Murari e Jocimara Anjos']

const DESTAQUES = [
  { icone: Video, titulo: 'Ao vivo e online', texto: 'Três horas pelo Google Meet, com espaço para perguntas. Não é aula gravada.' },
  { icone: Clock, titulo: 'Três horas', texto: `${DATA_CURTA}, ${HORARIO}.` },
  { icone: Users, titulo: 'Dois professores', texto: 'Rodrygo Murari e a psicanalista Jocimara Anjos, juntos no mesmo encontro.' },
  { icone: Brain, titulo: 'Do zero', texto: 'Não precisa saber nada de psicanálise. A teoria vem em linguagem simples, com exemplo.' },
]

const PILARES = [
  {
    numero: '01',
    titulo: 'O Despertar',
    subtitulo: 'Como a mente funciona',
    itens: [
      'Consciente, pré-consciente e inconsciente, e como eles pesam nas decisões',
      'Id, ego e superego por trás dos comportamentos do dia a dia',
      'Os sinais que o inconsciente usa para se comunicar',
    ],
  },
  {
    numero: '02',
    titulo: 'A Cura',
    subtitulo: 'Os padrões que se repetem',
    itens: [
      'Heranças emocionais: o que a gente carrega sem perceber',
      'Narcisismo, a falta e o excesso, e o efeito nos relacionamentos',
      'Psicanálise aplicada à autoestima',
    ],
  },
  {
    numero: '03',
    titulo: 'A Revelação',
    subtitulo: 'O que a mente evita olhar',
    itens: [
      'Pulsão de morte, explicada sem misticismo',
      'Como o estresse se instala na mente e no corpo',
      'Os três pilares juntos numa visão completa de si',
    ],
  },
]

const INCLUSO = [
  { icone: Video, titulo: 'Curso ao vivo de 3 horas', texto: 'Com Rodrygo Murari e Jocimara Anjos, pelo Google Meet.' },
  { icone: FileText, titulo: 'Material de apoio', texto: 'O resumo dos três pilares em PDF, para revisar depois do encontro.' },
  { icone: Sparkles, titulo: 'Certificado de participação', texto: 'Emitido pelo Instituto Despertamente para quem participar ao vivo.' },
  { icone: MessageCircle, titulo: 'Grupo da turma no WhatsApp', texto: 'Onde chegam o link do encontro, os lembretes e o material.' },
]

const PARA_QUEM = [
  'Quem tem curiosidade por psicanálise e quer entender o básico de forma clara',
  'Quem percebe padrões que se repetem na própria vida e quer entender de onde vêm',
  'Quem pensa em fazer uma formação em psicanálise e quer conhecer o assunto antes',
  'Terapeutas de outras abordagens que querem a visão da psicanálise integrativa',
]

const PASSOS = [
  { numero: '1', titulo: 'Faça a sua inscrição', texto: `${PRECO} no Pix.` },
  { numero: '2', titulo: 'Entre no grupo da turma', texto: 'O link do grupo chega na confirmação, por e-mail e WhatsApp.' },
  { numero: '3', titulo: 'Participe ao vivo', texto: `${DATA_CURTA}, ${HORARIO}.` },
]

const FAQ = [
  { q: 'Preciso saber alguma coisa de psicanálise?', a: 'Não. O curso começa do zero e explica cada conceito com exemplo do dia a dia.' },
  { q: 'Como é o acesso?', a: 'Pelo Google Meet. O link chega no grupo da turma no WhatsApp e por e-mail antes do encontro.' },
  { q: 'E se eu não puder no domingo?', a: 'O curso é ao vivo, e é ao vivo que dá para perguntar. Se não puder participar, fale com a gente pelo WhatsApp antes do encontro.' },
  { q: 'O curso substitui terapia?', a: 'Não. É um curso de introdução à psicanálise, de estudo e autoconhecimento. Não substitui acompanhamento profissional.' },
  { q: 'Por que só R$ 26?', a: 'É a porta de entrada do Instituto: um encontro para você conhecer a psicanálise integrativa e a forma como ensinamos, antes de qualquer decisão maior.' },
  { q: 'Tem certificado?', a: 'Sim, certificado de participação do Instituto Despertamente para quem participar ao vivo.' },
]

/* ── Utilidades visuais ────────────────────────────────────────────────── */

function Cta({ largo = false }: { largo?: boolean }) {
  return (
    <BotaoBrilho href={CHECKOUT_URL} largo={largo}>
      {TEXTO_CTA} <ArrowRight className="h-4 w-4" />
    </BotaoBrilho>
  )
}

/* ── Página ────────────────────────────────────────────────────────────── */

export function PsicanaliseDescomplicadaContent() {
  return (
    <AnimacoesSempre>
    <div className="fds">
      <FaixaLetreiro itens={FAIXA_TOPO} selo="PSICANÁLISE DESCOMPLICADA" abaixoDoMenu />

      {/* ══ ABERTURA + OFERTA ══════════════════════════════════════════ */}
      <section className="fds-band--deep relative overflow-hidden" style={{ paddingTop: 'var(--fds-16)', paddingBottom: 'var(--fds-24)' }}>
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse 60% 45% at 50% 0%, rgba(255,184,0,0.08), transparent 70%)' }} />
        <div className="fds-wrap relative">
          <Reveal className="text-center">
            <Image src="/despertamente-simbolo-branco.png" alt="Instituto Despertamente" width={48} height={48} className="mx-auto object-contain" />
            <p className="fds-eyebrow mt-5 block">IDM pelo Brasil Online · Curso ao vivo · Psicanálise</p>
            <TituloRevelado texto="Psicanálise" destaque="Descomplicada" className="fds-display mx-auto mt-4 max-w-5xl" />
            <p className="fds-lead mx-auto mt-5 text-center" style={{ maxWidth: 720 }}>
              Como a mente funciona, de onde vêm os padrões que se repetem e o que a gente evita olhar. Três horas ao vivo
              com Rodrygo Murari e a psicanalista Jocimara Anjos, em linguagem simples e com exemplo do dia a dia.
            </p>
            <p className="fds-meta mt-5">{DATA_CURTA} · {HORARIO} · online pelo Google Meet</p>
          </Reveal>

          <div className="mt-16 grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-start lg:gap-16">
            <Reveal>
              <hr className="fds-rule" style={{ width: 64 }} />
              <p className="fds-h3 mt-6" style={{ fontWeight: 400, color: 'var(--fds-ink-2)' }}>
                A psicanálise parece difícil porque quase sempre é explicada de um jeito difícil.{' '}
                <span style={{ color: 'var(--fds-ink)' }}>Neste curso ela vem do jeito que dá para usar no mesmo dia.</span>
              </p>
              <ul className="mt-8 space-y-3">
                {[
                  'Curso ao vivo de 3 horas, com espaço para perguntas',
                  'Os três pilares do IDM pelo Brasil de Psicanálise',
                  'Certificado de participação e material de apoio',
                  'Grupo da turma no WhatsApp',
                ].map(i => (
                  <li key={i} className="fds-small flex items-start gap-3">
                    <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--fds-accent)' }} />
                    {i}
                  </li>
                ))}
              </ul>
            </Reveal>

            <Reveal>
              <div className="fds-card" style={{ padding: 'var(--fds-8)' }}>
                <p className="fds-eyebrow">Inscrição</p>
                <div className="mt-3 flex items-end gap-3">
                  <span className="fds-h1" style={{ lineHeight: 1 }}>{PRECO}</span>
                </div>
                <p className="fds-small mt-2">no Pix, com garantia de 7 dias.</p>
                <div className="mt-6 flex items-center gap-3" style={{ borderTop: '1px solid var(--fds-line)', paddingTop: 'var(--fds-6)' }}>
                  <CalendarDays className="h-4 w-4 shrink-0" style={{ color: 'var(--fds-accent)' }} />
                  <p className="fds-small" style={{ color: 'var(--fds-ink)' }}>{DATA_CURTA} · {HORARIO}</p>
                </div>
                <div className="mt-6"><Cta largo /></div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ══ O CURSO ════════════════════════════════════════════════════ */}
      <section className="fds-section">
        <div className="fds-wrap">
          <Reveal>
            <p className="fds-eyebrow block">O curso</p>
            <h2 className="fds-h2 mt-4 max-w-4xl">
              O IDM pelo Brasil de Psicanálise, <span className="fds-accent">agora online</span>
            </h2>
            <p className="fds-lead mt-6">
              O mesmo conteúdo da imersão presencial que o Instituto leva para as cidades, condensado em três horas ao vivo,
              para quem está em qualquer lugar do Brasil.
            </p>
          </Reveal>

          <div className="mt-16 grid gap-px sm:grid-cols-2 lg:grid-cols-4" style={{ background: 'var(--fds-line)' }}>
            {DESTAQUES.map(({ icone: Icone, titulo, texto }) => (
              <CartaoHolofote key={titulo} style={{ background: 'var(--fds-bg)', padding: 'var(--fds-8)' }}>
                <Icone className="h-5 w-5" style={{ color: 'var(--fds-accent)' }} />
                <h3 className="fds-h3 mt-6" style={{ fontSize: '1.25rem' }}>{titulo}</h3>
                <p className="fds-small mt-3">{texto}</p>
              </CartaoHolofote>
            ))}
          </div>
        </div>
      </section>

      {/* ══ OS TRÊS PILARES ════════════════════════════════════════════ */}
      <section className="fds-band fds-section">
        <div className="fds-wrap">
          <Reveal>
            <p className="fds-eyebrow block">O que você vai aprender</p>
            <h2 className="fds-h2 mt-4 max-w-3xl">
              Três horas, <TextoDourado>três pilares</TextoDourado>
            </h2>
          </Reveal>
          <div className="mt-16 grid gap-px md:grid-cols-3" style={{ background: 'var(--fds-line)' }}>
            {PILARES.map(({ numero, titulo, subtitulo, itens }) => (
              <CartaoHolofote key={numero} style={{ background: 'var(--fds-surface)', padding: 'var(--fds-12)' }}>
                <span className="fds-meta" style={{ color: 'var(--fds-accent)' }}>{numero}</span>
                <h3 className="fds-h3 mt-6">{titulo}</h3>
                <p className="fds-small mt-2" style={{ color: 'var(--fds-ink-3)' }}>{subtitulo}</p>
                <ul className="mt-6 space-y-3">
                  {itens.map(t => (
                    <li key={t} className="fds-small flex items-start gap-3">
                      <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--fds-accent)' }} />
                      {t}
                    </li>
                  ))}
                </ul>
              </CartaoHolofote>
            ))}
          </div>
          <Reveal className="mt-16"><Cta /></Reveal>
        </div>
      </section>

      {/* ══ INCLUSO ════════════════════════════════════════════════════ */}
      <section className="fds-section">
        <div className="fds-wrap">
          <Reveal>
            <p className="fds-eyebrow block">Incluso no ingresso</p>
            <h2 className="fds-h2 mt-4 max-w-3xl">
              O encontro e o que vem <span className="fds-accent">junto com ele</span>
            </h2>
          </Reveal>
          <div className="fds-list mt-16" style={{ maxWidth: 900 }}>
            {INCLUSO.map(({ icone: Icone, titulo, texto }) => (
              <div key={titulo} className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-8">
                <Icone className="h-5 w-5 shrink-0 sm:mt-1" style={{ color: 'var(--fds-accent)' }} />
                <div className="flex-1">
                  <h3 className="fds-h3" style={{ fontSize: '1.125rem' }}>{titulo}</h3>
                  <p className="fds-small mt-2">{texto}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ QUEM CONDUZ ════════════════════════════════════════════════ */}
      <section className="fds-band fds-section">
        <div className="fds-wrap">
          <Reveal>
            <p className="fds-eyebrow block">Quem conduz</p>
            <h2 className="fds-h2 mt-4">Rodrygo Murari e Jocimara Anjos</h2>
          </Reveal>
          <div className="mt-16 grid gap-16 md:grid-cols-2">
            {[
              {
                foto: '/images/rodrygo-murari.jpg',
                nome: 'Rodrygo Murari',
                papel: 'Fundador do Instituto Despertamente',
                texto: 'Criador da metodologia de psicanálise integrativa do Instituto, une psicanálise, PNL e numerologia. É quem leva o IDM pelo Brasil para as cidades, com a proposta de uma psicanálise descomplicada.',
                selos: ['Psicanálise integrativa', 'PNL', 'IDM pelo Brasil'],
              },
              {
                foto: '/jocimara-anjos.jpg',
                nome: 'Jocimara Anjos',
                papel: 'Psicanalista e coordenadora pedagógica',
                texto: 'Coordena a Formação em Psicanálise do Instituto Despertamente e atende em prática clínica, com foco em luto e depressão. Traz para o curso a escuta de quem está no setting todos os dias.',
                selos: ['Psicanálise clínica', 'Formação em Psicanálise do IDM'],
              },
            ].map(p => (
              <Reveal key={p.nome}>
                <div className="relative w-full overflow-hidden" style={{ borderRadius: 8, aspectRatio: '4 / 5', maxWidth: 420 }}>
                  <Image src={p.foto} alt={p.nome} fill className="object-cover" sizes="(max-width: 768px) 100vw, 420px" />
                </div>
                <h3 className="fds-h3 mt-8">{p.nome}</h3>
                <p className="fds-small mt-1" style={{ color: 'var(--fds-accent)' }}>{p.papel}</p>
                <p className="fds-body mt-4">{p.texto}</p>
                <div className="mt-6 flex flex-wrap gap-2">
                  {p.selos.map(t => <span key={t} className="fds-badge">{t}</span>)}
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ══ PARA QUEM ══════════════════════════════════════════════════ */}
      <section className="fds-section">
        <div className="fds-wrap">
          <div className="grid gap-px md:grid-cols-2" style={{ background: 'var(--fds-line)' }}>
            <div style={{ background: 'var(--fds-bg)', padding: 'var(--fds-12)' }}>
              <p className="fds-eyebrow block">Para quem é</p>
              <ul className="mt-8 space-y-4">
                {PARA_QUEM.map(t => (
                  <li key={t} className="flex items-start gap-3">
                    <CheckCircle className="mt-1 h-4 w-4 shrink-0" style={{ color: 'var(--fds-accent)' }} />
                    <span className="fds-body" style={{ margin: 0 }}>{t}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div style={{ background: 'var(--fds-bg)', padding: 'var(--fds-12)' }}>
              <p className="fds-eyebrow block">O que o curso não é</p>
              <div className="mt-8 flex items-start gap-3">
                <X className="mt-1 h-4 w-4 shrink-0" style={{ color: 'var(--fds-ink-4)' }} />
                <p className="fds-body" style={{ margin: 0 }}>
                  Não é terapia e não forma psicanalista em três horas. É uma introdução séria à psicanálise integrativa,
                  para entender o básico e decidir com clareza se quer ir mais fundo.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══ INVESTIMENTO ═══════════════════════════════════════════════ */}
      <FaixaLetreiro itens={FAIXA_PRECO} selo="PSICANÁLISE DESCOMPLICADA" compacta />
      <section className="fds-band fds-section" id="inscricao">
        <div className="fds-wrap">
          <Reveal>
            <p className="fds-eyebrow block">Investimento</p>
            <h2 className="fds-h2 mt-4 max-w-3xl">
              O seu lugar no <span className="fds-accent">curso</span>
            </h2>
          </Reveal>

          <div className="mt-16 grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-start">
            <Reveal>
              <p className="fds-meta">Ingresso</p>
              <p className="fds-display mt-3" style={{ fontSize: 'clamp(3.5rem, 9vw, 6rem)', lineHeight: 1 }}>
                <span className="fds-accent">{PRECO}</span>
              </p>
              <p className="fds-small mt-4">no Pix · garantia de 7 dias</p>
              <div className="mt-10"><Cta /></div>
              <div className="mt-8 flex items-start gap-3" style={{ maxWidth: 460 }}>
                <HeartHandshake className="mt-1 h-4 w-4 shrink-0" style={{ color: 'var(--fds-accent)' }} />
                <p className="fds-small">
                  Participou e viu que não era para você? Devolvemos o valor em até 7 dias.
                </p>
              </div>
            </Reveal>

            <Reveal>
              <div className="fds-card" style={{ padding: 'var(--fds-8)' }}>
                <h3 className="fds-h3" style={{ fontSize: '1.25rem' }}>Como funciona</h3>
                <ol className="mt-8 space-y-6">
                  {PASSOS.map(({ numero, titulo, texto }) => (
                    <li key={numero} className="flex items-start gap-4">
                      <span className="fds-meta flex h-7 w-7 shrink-0 items-center justify-center" style={{ border: '1px solid rgba(255,184,0,0.45)', borderRadius: 999, color: 'var(--fds-accent)' }}>
                        {numero}
                      </span>
                      <div>
                        <p className="fds-body" style={{ margin: 0, color: 'var(--fds-ink)', fontWeight: 600 }}>{titulo}</p>
                        <p className="fds-small mt-1">{texto}</p>
                      </div>
                    </li>
                  ))}
                </ol>
                <div className="mt-8 flex items-center gap-3" style={{ borderTop: '1px solid var(--fds-line)', paddingTop: 'var(--fds-6)' }}>
                  <CalendarDays className="h-4 w-4 shrink-0" style={{ color: 'var(--fds-ink-3)' }} />
                  <p className="fds-small">As inscrições fecham no domingo, 20/12, às 12h.</p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ══ FAQ ════════════════════════════════════════════════════════ */}
      <section className="fds-section">
        <div className="fds-wrap" style={{ maxWidth: 900 }}>
          <Reveal>
            <p className="fds-eyebrow block">Dúvidas</p>
            <h2 className="fds-h2 mt-4">Perguntas frequentes</h2>
          </Reveal>
          <Accordion type="single" collapsible className="mt-12">
            {FAQ.map((f, i) => (
              <AccordionItem key={f.q} value={String(i)} style={{ borderColor: 'var(--fds-line)' }}>
                <AccordionTrigger className="py-5 text-left hover:no-underline">
                  <span className="fds-h3" style={{ fontSize: '1.0625rem' }}>{f.q}</span>
                </AccordionTrigger>
                <AccordionContent className="pb-6">
                  <p className="fds-body" style={{ margin: 0 }}>{f.a}</p>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* ══ FECHAMENTO ═════════════════════════════════════════════════ */}
      <FaixaLetreiro itens={FAIXA_FIM} selo="PSICANÁLISE DESCOMPLICADA" compacta />
      <section className="fds-band--deep" style={{ paddingBlock: 'var(--fds-24)' }}>
        <div className="fds-wrap">
          <h2 className="fds-h2 max-w-3xl">
            Entender a própria mente <span className="fds-accent">não precisa ser complicado</span>
          </h2>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <Cta />
            <p className="fds-meta">{DATA_CURTA} · 14h · {PRECO}</p>
          </div>
        </div>
      </section>

      {/* Barra fixa no celular: o botão principal nunca some da tela. */}
      <div className="fixed inset-x-0 bottom-0 z-40 px-4 py-3 md:hidden" style={{ background: 'rgba(8,9,13,0.96)', borderTop: '1px solid var(--fds-line)', backdropFilter: 'blur(12px)' }}>
        <a href={CHECKOUT_URL} className="fds-btn fds-btn--primary w-full" style={{ fontSize: '1rem' }}>
          {TEXTO_CTA} <ArrowRight className="h-4 w-4" />
        </a>
      </div>
      <div className="h-20 md:hidden" />
    </div>
    </AnimacoesSempre>
  )
}
