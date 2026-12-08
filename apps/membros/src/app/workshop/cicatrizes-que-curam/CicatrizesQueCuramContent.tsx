'use client'

/**
 * Página do workshop "Cicatrizes que Curam", com a psicanalista Jocimara Anjos.
 *
 * Mesmo desenho da página do Seu Ano 2027 (design system `fds`, faixa em
 * letreiro, seções alternando fundo) e as mesmas animações, importadas de
 * ../seu-ano-2027/animacoes. Substitui a página antiga /cicatrizes, que agora
 * redireciona para cá.
 *
 * ── LISTA DE ESPERA x INSCRIÇÃO ──────────────────────────────────────────
 * Enquanto DATA_TURMA ou CHECKOUT_URL estiver null, a página fica em modo
 * "lista de espera": todo botão abre o formulário (ListaEsperaModal), que
 * grava em leads_cicatrizes com `lista_espera: true` e dispara e-mail +
 * WhatsApp curtos ("você recebe a data primeiro"). A página mostra
 * "Próxima turma: data a definir".
 *
 * Quando a turma tiver data e checkout, preencha AS DUAS constantes abaixo
 * (ex.: DATA_TURMA = 'Sábado, 9 de janeiro · 9h30 às 12h' e CHECKOUT_URL =
 * 'https://...'): os botões passam a ser links diretos para o checkout, como
 * no Seu Ano 2027, e a data aparece no lugar de "data a definir".
 * Formato confirmado pelo Pedro em 03/12/2026: online, pelo Google Meet.
 *
 * Copy: sem gíria, sem prometer resultado terapêutico, sem afirmar condição
 * da pessoa no título (política de atributos pessoais da Meta).
 */

import Image from 'next/image'
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  CheckCircle,
  Clock,
  FileText,
  HeartHandshake,
  MessageCircle,
  Repeat,
  Sparkles,
  Star,
  Users,
  X,
} from 'lucide-react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { FaixaLetreiro } from '@/components/marketing/FaixaLetreiro'
import { useModalState } from '@/lib/useModalState'
import {
  AnimacoesSempre, BotaoBrilho, CartaoHolofote, Reveal, TextoDourado, TituloRevelado,
} from '../seu-ano-2027/animacoes'
import { ListaEsperaModal } from './ListaEsperaModal'

// ── Modo da página: preencher os dois para abrir inscrição (ver topo). ──
// Turma 08 (03/12/2026): sábado 16/01/2027, 9h30 às 12h30, online pelo Meet.
// Edição `cicatrizes-que-curam-08` em workshop_edicoes (CRM); grupo da turma
// e link do Meet já gravados lá, e as mensagens saem pelo workshop-notificar.
const DATA_TURMA: string | null = 'Sábado, 16 de janeiro · 9h30 às 12h30'
const CHECKOUT_URL: string | null = 'https://sistema.institutodespertamente.com.br/workshop/cicatrizes-que-curam-08/inscricao'

const INSCRICAO_ABERTA = !!(DATA_TURMA && CHECKOUT_URL)
const PRECO = 'R$ 47,90'
const PRECO_REFERENCIA = 'R$ 250'
const TEXTO_DATA = DATA_TURMA ?? 'data a definir'
const TEXTO_CTA = INSCRICAO_ABERTA ? `Quero meu lugar · ${PRECO}` : 'Quero ser avisada da próxima turma'

/* ── Dados ─────────────────────────────────────────────────────────────── */

const FAIXA_TOPO = ['Workshop vivencial online e ao vivo', 'Com Jocimara Anjos', 'Três horas', 'Turma pequena', `Próxima turma: ${TEXTO_DATA}`]
const FAIXA_PRECO = [`Ingresso ${PRECO}`, 'Pix à vista ou até 5x no cartão', 'Kit de reflexão pós-workshop', 'Grupo de apoio no WhatsApp']
const FAIXA_FIM = ['Nem toda cicatriz é ferida aberta', 'Encontro ao vivo com Jocimara Anjos', 'Uma turma por mês']

const DESTAQUES = [
  { icone: HeartHandshake, titulo: 'Vivencial e ao vivo', texto: 'Um encontro guiado, com dinâmicas em grupo. Não é aula gravada nem palestra.' },
  { icone: Clock, titulo: 'Três horas', texto: 'Tempo para entrar no tema com calma, sem pressa de acabar.' },
  { icone: Users, titulo: 'Turma pequena', texto: 'Vagas limitadas de propósito, para manter o espaço de escuta próximo.' },
  { icone: Repeat, titulo: 'Uma turma por mês', texto: 'Uma turma por vez, para cada encontro ter a atenção que pede.' },
]

const PILARES = [
  { numero: '01', titulo: 'Vivência guiada', texto: 'Três horas de imersão prática conduzidas pela Jocimara, unindo psicanálise integrativa e acolhimento em grupo.' },
  { numero: '02', titulo: 'Autoconhecimento aplicado', texto: 'Um espaço para reconhecer as marcas emocionais que ainda influenciam decisões e pensar no que fazer com elas a partir de agora.' },
  { numero: '03', titulo: 'Escuta em grupo', texto: 'Turma pequena de propósito: mais espaço de escuta, mais profundidade e menos gente por encontro.' },
]

const INCLUSO = [
  { icone: HeartHandshake, titulo: 'Workshop vivencial ao vivo', texto: 'Três horas com a Jocimara Anjos, unindo psicanálise integrativa e dinâmicas em grupo.' },
  { icone: FileText, titulo: 'Kit de reflexão pós-workshop', texto: 'Um guia em PDF com exercícios para continuar o processo em casa, nos dias seguintes ao encontro.' },
  { icone: Star, titulo: 'Prioridade nas próximas turmas', texto: 'Acesso antecipado às próximas turmas e workshops, antes da abertura geral.' },
  { icone: MessageCircle, titulo: 'Grupo de apoio no WhatsApp', texto: 'Um espaço com as outras participantes da sua turma, para continuar a troca depois do encontro.' },
]

const PARA_QUEM = [
  'Quem percebe que marcas do passado ainda pesam no presente',
  'Quem já fez terapia e quer um espaço vivencial e coletivo, além da sessão individual',
  'Quem está começando a se interessar por autoconhecimento e psicanálise integrativa',
  'Quem ganhou este workshop de bônus em outro produto do IDM e quer aproveitar a vivência',
]

const PASSOS = INSCRICAO_ABERTA
  ? [
      { numero: '1', titulo: 'Faça a sua inscrição', texto: `${PRECO} no Pix à vista ou em até 5x no cartão.` },
      { numero: '2', titulo: 'Receba os detalhes', texto: 'A confirmação e as orientações do encontro chegam por e-mail e WhatsApp.' },
      { numero: '3', titulo: 'Participe ao vivo', texto: `${TEXTO_DATA}, com a Jocimara Anjos.` },
    ]
  : [
      { numero: '1', titulo: 'Entre na lista de espera', texto: 'Deixe nome, e-mail e WhatsApp. Não tem custo para entrar na lista.' },
      { numero: '2', titulo: 'Receba a data primeiro', texto: 'Quando a próxima turma for definida, você recebe a data e o link de inscrição antes da divulgação geral.' },
      { numero: '3', titulo: 'Faça a sua inscrição', texto: `Ingresso de ${PRECO}, no Pix à vista ou em até 5x no cartão.` },
    ]

const FAQ = [
  {
    q: 'O que acontece nas três horas?',
    a: 'Um workshop vivencial guiado pela Jocimara, que combina psicanálise integrativa e dinâmicas em grupo. A proposta é olhar para as marcas emocionais que ainda influenciam as decisões, na prática, e não só na teoria.',
  },
  {
    q: 'Quando é a próxima turma?',
    a: INSCRICAO_ABERTA
      ? `${TEXTO_DATA}. O workshop acontece uma vez por mês, com vagas limitadas.`
      : 'A data da próxima turma está sendo definida. Quem entra na lista de espera recebe a data e o link de inscrição primeiro, antes da divulgação geral.',
  },
  {
    q: 'Preciso fazer terapia para participar?',
    a: 'Não. O workshop recebe tanto quem nunca fez terapia quanto quem já tem um processo em andamento e quer um espaço coletivo complementar.',
  },
  {
    q: 'O workshop substitui a terapia?',
    a: 'Não. É um encontro vivencial em grupo, de autoconhecimento. Não substitui acompanhamento psicológico ou psicanalítico individual.',
  },
  {
    q: 'Com que frequência o workshop acontece?',
    a: 'Uma turma por mês, com vagas limitadas de propósito, para manter o espaço de escuta próximo.',
  },
  {
    q: 'Quais as formas de pagamento?',
    a: `O ingresso é ${PRECO} (valor de referência ${PRECO_REFERENCIA}), no Pix à vista ou em até 5x no cartão de crédito.`,
  },
  {
    q: 'Tem algum desconto?',
    a: 'De vez em quando a Jocimara libera cupons para quem a acompanha de perto. Se você tiver um código, é só aplicar na etapa de pagamento.',
  },
  {
    q: 'Ganhei o Cicatrizes que Curam de bônus em outro produto. Preciso pagar?',
    a: 'Não. Quem recebeu o workshop como bônus de outro produto do IDM participa sem custo adicional.',
  },
]

/* ── Utilidades visuais ────────────────────────────────────────────────── */

/**
 * Botão principal. Com inscrição aberta é um link para o checkout. Em lista
 * de espera, o mesmo BotaoBrilho (âncora para #lista-de-espera, caso o JS
 * falhe) tem o clique interceptado para abrir o formulário.
 */
function Cta({ onAbrir, largo = false }: { onAbrir: () => void; largo?: boolean }) {
  if (INSCRICAO_ABERTA && CHECKOUT_URL) {
    return (
      <BotaoBrilho href={CHECKOUT_URL} largo={largo}>
        {TEXTO_CTA} <ArrowRight className="h-4 w-4" />
      </BotaoBrilho>
    )
  }
  return (
    <span
      className={largo ? 'block w-full' : 'inline-block'}
      onClickCapture={(e) => { e.preventDefault(); onAbrir() }}
    >
      <BotaoBrilho href="#lista-de-espera" largo={largo}>
        {TEXTO_CTA} <ArrowRight className="h-4 w-4" />
      </BotaoBrilho>
    </span>
  )
}

/* ── Página ────────────────────────────────────────────────────────────── */

export function CicatrizesQueCuramContent() {
  const lista = useModalState()
  const abrir = lista.abrir

  return (
    <AnimacoesSempre>
    <div className="fds">
      {!INSCRICAO_ABERTA && <ListaEsperaModal open={lista.open} onClose={lista.fechar} preco={PRECO} />}

      <FaixaLetreiro itens={FAIXA_TOPO} selo="CICATRIZES QUE CURAM" abaixoDoMenu />

      {/* ══ ABERTURA + OFERTA ══════════════════════════════════════════ */}
      <section className="fds-band--deep relative overflow-hidden" style={{ paddingTop: 'var(--fds-16)', paddingBottom: 'var(--fds-24)' }}>
        <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(ellipse 60% 45% at 50% 0%, rgba(255,184,0,0.08), transparent 70%)' }} />
        <div className="fds-wrap relative">
          <Reveal className="text-center">
            <Image src="/despertamente-simbolo-branco.png" alt="Instituto Despertamente" width={48} height={48} className="mx-auto object-contain" />
            <p className="fds-eyebrow mt-5 block">Workshop vivencial online e ao vivo · Psicanálise</p>
            <TituloRevelado texto="Cicatrizes que" destaque="Curam" className="fds-display mx-auto mt-4 max-w-5xl" />
            <p className="fds-lead mx-auto mt-5 text-center" style={{ maxWidth: 720 }}>
              Nem toda cicatriz é ferida aberta. Algumas ficam escondidas, e o que fica escondido continua mandando em nós.
              Um encontro de três horas com a psicanalista Jocimara Anjos para olhar, em grupo e com acolhimento, para as
              marcas que a gente carrega.
            </p>
            <p className="fds-meta mt-5">Próxima turma: {TEXTO_DATA} · 3 horas · com Jocimara Anjos</p>
          </Reveal>

          <div className="mt-16 grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-start lg:gap-16">
            <Reveal>
              <hr className="fds-rule" style={{ width: 64 }} />
              <p className="fds-h3 mt-6" style={{ fontWeight: 400, color: 'var(--fds-ink-2)' }}>
                Algumas marcas não doem mais, mas ainda escolhem por nós.{' '}
                <span style={{ color: 'var(--fds-ink)' }}>Este workshop é um espaço para reconhecê-las e pensar no que fazer com elas.</span>
              </p>
              <ul className="mt-8 space-y-3">
                {[
                  'Encontro vivencial ao vivo, conduzido pela Jocimara',
                  'Psicanálise integrativa e dinâmicas em grupo',
                  'Turma pequena, vagas limitadas',
                  'Kit de reflexão para continuar em casa',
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
                <p className="fds-eyebrow">{INSCRICAO_ABERTA ? 'Inscrição' : 'Lista de espera aberta'}</p>
                <div className="mt-3 flex items-end gap-3">
                  <span className="fds-h1" style={{ lineHeight: 1 }}>{PRECO}</span>
                  <span className="fds-small" style={{ paddingBottom: 4, color: 'var(--fds-ink-4)', textDecoration: 'line-through' }}>{PRECO_REFERENCIA}</span>
                </div>
                <p className="fds-small mt-2">Pix à vista ou em até 5x no cartão. Valor de referência {PRECO_REFERENCIA}.</p>
                <div className="mt-6 flex items-center gap-3" style={{ borderTop: '1px solid var(--fds-line)', paddingTop: 'var(--fds-6)' }}>
                  <CalendarDays className="h-4 w-4 shrink-0" style={{ color: 'var(--fds-accent)' }} />
                  <p className="fds-small" style={{ color: 'var(--fds-ink)' }}>Próxima turma: {TEXTO_DATA}</p>
                </div>
                <div className="mt-6"><Cta onAbrir={abrir} largo /></div>
                {!INSCRICAO_ABERTA && (
                  <div className="mt-6 flex items-start gap-3">
                    <BellRing className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--fds-accent)' }} />
                    <p className="fds-small">Quem está na lista recebe a data e o link de inscrição antes da divulgação geral.</p>
                  </div>
                )}
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ══ O WORKSHOP ═════════════════════════════════════════════════ */}
      <section className="fds-section">
        <div className="fds-wrap">
          <Reveal>
            <p className="fds-eyebrow block">O workshop</p>
            <h2 className="fds-h2 mt-4 max-w-4xl">
              Cicatrizes que Curam, <span className="fds-accent">ao vivo</span> com Jocimara Anjos
            </h2>
            <p className="fds-lead mt-6">
              Um workshop vivencial de três horas que une psicanálise integrativa e dinâmicas em grupo, em turma pequena,
              para olhar com cuidado para o que ficou marcado.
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

          <div className="mt-24 grid items-center gap-16 lg:grid-cols-2">
            <Reveal>
              <p className="fds-eyebrow block">O tema</p>
              <h2 className="fds-h2 mt-4">Nem toda cicatriz é ferida aberta</h2>
              <p className="fds-body mt-8">
                Algumas marcas são visíveis. Outras ficam guardadas, sem nunca terem tido espaço para serem elaboradas, e
                aparecem de outro jeito: numa reação que a gente nem entende de onde veio, numa escolha que se repete.
              </p>
              <p className="fds-body mt-5">
                A psicanálise parte de uma ideia simples: <strong style={{ color: 'var(--fds-ink)' }}>o que não é olhado continua agindo</strong>.
                O workshop abre um espaço guiado, em grupo e com acolhimento, para olhar para essas marcas com mais clareza.
              </p>
            </Reveal>
            <Reveal>
              <p className="fds-h3" style={{ fontSize: '1.5rem', borderLeft: '2px solid var(--fds-accent)', paddingLeft: 'var(--fds-6)', fontWeight: 400 }}>
                O que fica escondido continua mandando em nós. Olhar para isso, com cuidado, é por onde a cicatriz começa a
                contar outra história.
              </p>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ══ COMO É O ENCONTRO ══════════════════════════════════════════ */}
      <section className="fds-band fds-section">
        <div className="fds-wrap">
          <Reveal>
            <p className="fds-eyebrow block">Como é o encontro</p>
            <h2 className="fds-h2 mt-4 max-w-3xl">
              Três horas, <TextoDourado>três pilares</TextoDourado>
            </h2>
          </Reveal>
          <div className="mt-16 grid gap-px md:grid-cols-3" style={{ background: 'var(--fds-line)' }}>
            {PILARES.map(({ numero, titulo, texto }) => (
              <CartaoHolofote key={numero} style={{ background: 'var(--fds-surface)', padding: 'var(--fds-12)' }}>
                <span className="fds-meta" style={{ color: 'var(--fds-accent)' }}>{numero}</span>
                <h3 className="fds-h3 mt-6">{titulo}</h3>
                <p className="fds-body mt-4" style={{ margin: 0 }}>{texto}</p>
              </CartaoHolofote>
            ))}
          </div>
          <Reveal className="mt-16"><Cta onAbrir={abrir} /></Reveal>
        </div>
      </section>

      {/* ══ INCLUSO ════════════════════════════════════════════════════ */}
      <section className="fds-section">
        <div className="fds-wrap">
          <Reveal>
            <p className="fds-eyebrow block">Incluso no ingresso</p>
            <h2 className="fds-h2 mt-4 max-w-3xl">
              O encontro e o que vem <span className="fds-accent">depois dele</span>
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
          <div className="grid items-center gap-16 lg:grid-cols-[0.85fr_1.15fr]">
            <Reveal>
              <div className="relative mx-auto w-full overflow-hidden" style={{ borderRadius: 8, aspectRatio: '4 / 5', maxWidth: 440 }}>
                <Image src="/jocimara-anjos.jpg" alt="Jocimara Anjos" fill className="object-cover" sizes="(max-width: 1024px) 100vw, 440px" />
              </div>
            </Reveal>
            <Reveal>
              <p className="fds-eyebrow block">Quem conduz</p>
              <h2 className="fds-h2 mt-4">Jocimara Anjos</h2>
              <p className="fds-lead mt-8">
                Psicanalista e coordenadora pedagógica da Formação em Psicanálise do Instituto Despertamente.
              </p>
              <p className="fds-body mt-5">
                Em constante prática clínica, a Jocimara trabalha com psicanálise integrativa e conduz o workshop com uma
                escuta que une técnica e acolhimento, a mesma abordagem que forma os profissionais de psicanálise integrativa
                do Instituto Despertamente.
              </p>
              <div className="mt-8 flex flex-wrap gap-2">
                {['Psicanálise integrativa', 'Facilitação em grupo', 'Formação em Psicanálise do IDM'].map(t => (
                  <span key={t} className="fds-badge">{t}</span>
                ))}
              </div>
            </Reveal>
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
              <p className="fds-eyebrow block">O que o workshop não é</p>
              <div className="mt-8 flex items-start gap-3">
                <X className="mt-1 h-4 w-4 shrink-0" style={{ color: 'var(--fds-ink-4)' }} />
                <p className="fds-body" style={{ margin: 0 }}>
                  Não é terapia individual e não substitui um acompanhamento profissional. É um encontro vivencial em grupo,
                  de autoconhecimento, para quem quer olhar para a própria história com cuidado e em boa companhia.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══ INVESTIMENTO / LISTA DE ESPERA ═════════════════════════════ */}
      <FaixaLetreiro itens={FAIXA_PRECO} selo="CICATRIZES QUE CURAM" compacta />
      <section className="fds-band fds-section" id="lista-de-espera">
        <div className="fds-wrap">
          <Reveal>
            <p className="fds-eyebrow block">{INSCRICAO_ABERTA ? 'Investimento' : 'Próxima turma'}</p>
            <h2 className="fds-h2 mt-4 max-w-3xl">
              {INSCRICAO_ABERTA
                ? <>O seu lugar no <span className="fds-accent">workshop</span></>
                : <>Seja avisada <span className="fds-accent">antes de todo mundo</span></>}
            </h2>
          </Reveal>

          <div className="mt-16 grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-start">
            <Reveal>
              <p className="fds-meta">Ingresso · valor de referência <span style={{ textDecoration: 'line-through' }}>{PRECO_REFERENCIA}</span></p>
              <p className="fds-display mt-3" style={{ fontSize: 'clamp(3.5rem, 9vw, 6rem)', lineHeight: 1 }}>
                <span className="fds-accent">{PRECO}</span>
              </p>
              <p className="fds-small mt-4">no Pix à vista ou em até 5x no cartão de crédito</p>
              <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
                <Cta onAbrir={abrir} />
              </div>
              <div className="mt-8 flex items-start gap-3" style={{ maxWidth: 460 }}>
                <Sparkles className="mt-1 h-4 w-4 shrink-0" style={{ color: 'var(--fds-accent)' }} />
                <p className="fds-small">
                  <strong style={{ color: 'var(--fds-ink)' }}>Ganhou o workshop de bônus</strong> em outro produto do IDM? Você
                  participa sem custo adicional.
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
                  <p className="fds-small">Próxima turma: {TEXTO_DATA} · 3 horas</p>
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
      <FaixaLetreiro itens={FAIXA_FIM} selo="CICATRIZES QUE CURAM" compacta />
      <section className="fds-band--deep" style={{ paddingBlock: 'var(--fds-24)' }}>
        <div className="fds-wrap">
          <h2 className="fds-h2 max-w-3xl">
            As marcas que a gente carrega <span className="fds-accent">também podem ser olhadas com cuidado</span>
          </h2>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <Cta onAbrir={abrir} />
            <p className="fds-meta">Próxima turma: {TEXTO_DATA} · {PRECO}</p>
          </div>
        </div>
      </section>

      {/* Barra fixa no celular: o botão principal nunca some da tela. */}
      <div className="fixed inset-x-0 bottom-0 z-40 px-4 py-3 md:hidden" style={{ background: 'rgba(8,9,13,0.96)', borderTop: '1px solid var(--fds-line)', backdropFilter: 'blur(12px)' }}>
        {INSCRICAO_ABERTA && CHECKOUT_URL ? (
          <a href={CHECKOUT_URL} className="fds-btn fds-btn--primary w-full" style={{ fontSize: '1rem' }}>
            {TEXTO_CTA} <ArrowRight className="h-4 w-4" />
          </a>
        ) : (
          <button type="button" onClick={abrir} className="fds-btn fds-btn--primary w-full" style={{ fontSize: '1rem' }}>
            {TEXTO_CTA} <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
      <div className="h-20 md:hidden" />
    </div>
    </AnimacoesSempre>
  )
}
