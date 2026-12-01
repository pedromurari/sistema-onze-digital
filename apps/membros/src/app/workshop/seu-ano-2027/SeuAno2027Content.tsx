'use client'

/**
 * Página de vendas do workshop "Seu Ano 2027" com o Rodrygo (30/11/2026).
 *
 * Segue o mesmo desenho das páginas de produto do site (Psicanálise,
 * Constelação): design system `fds`, menu e rodapé do institucional, faixa
 * em letreiro, seções alternando fundo. Não é landing solta.
 *
 * A calculadora da abertura entrega o número do Ano Pessoal de 2027 de
 * graça, sem pedir e-mail -- a pessoa recebe valor antes de pagar e o
 * número dela vira o motivo para assistir. A conta é a MESMA do Mapa 7
 * Esferas (apps/seu-numerologo, calcAnoPessoal): soma os dígitos do dia, do
 * mês e do ano e reduz até 1-9, sem número mestre. Se mudar lá, muda aqui.
 *
 * O pagamento NÃO acontece aqui: o botão leva para o checkout do CRM
 * (Pix Efí + cartão Mercado Pago), que é quem guarda a regra de dinheiro.
 *
 * Copy: reports/workshop-seu-ano-2027/COPY.md. Sem gíria, sem prometer o
 * que a numerologia não entrega, sem afirmar condição da pessoa (política
 * de atributos pessoais da Meta).
 */

import { useRef } from 'react'
import Image from 'next/image'
import { motion, useInView, useReducedMotion } from 'framer-motion'
import {
  ArrowRight,
  CalendarDays,
  CheckCircle,
  Clock,
  Coffee,
  Compass,
  FileText,
  Gift,
  Hash,
  MapPin,
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Users,
  Video,
  X,
} from 'lucide-react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { FaixaLetreiro } from '@/components/marketing/FaixaLetreiro'

const CHECKOUT_URL = 'https://sistema.idmpsi.com.br/workshop/seu-ano-2027/inscricao'

// Vídeo do Rodrygo (roteiro em COPY.md, seção 2). Vai para o R2, nunca
// YouTube (regra da casa). Enquanto estiver vazio, a seção não aparece.
const VIDEO_URL = ''

const DATA_CURTA = 'Sábado, 12 de dezembro'
const HORARIO = '14h às 16h30 (Brasília)'
const PRECO = 'R$ 37'

// Mesmos textos da plataforma Mapa 7 Esferas (TITULOS + a jornada de cada ano).
const ANOS: Record<number, { titulo: string; jornada: string }> = {
  1: { titulo: 'O Pioneiro', jornada: 'Mudança, novos começos e independência.' },
  2: { titulo: 'A Ponte do Vínculo', jornada: 'Paciência, cooperação e sucesso gradual.' },
  3: { titulo: 'A Voz que Ilumina', jornada: 'Expressão, criatividade e a busca pela felicidade.' },
  4: { titulo: 'O Arquiteto do Real', jornada: 'Construção, disciplina e fundações sólidas.' },
  5: { titulo: 'O Mensageiro Livre', jornada: 'Mudanças, liberdade e novas experiências.' },
  6: { titulo: 'O Guardião do Amor', jornada: 'Amor, relacionamento, responsabilidade e cura.' },
  7: { titulo: 'O Eremita Sagrado', jornada: 'A jornada interior: um ano de aprendizado.' },
  8: { titulo: 'A Autoridade da Matéria', jornada: 'Poder pessoal: uma jornada de realização.' },
  9: { titulo: 'O Mestre da Entrega', jornada: 'O fim de uma era: encerrar para recomeçar.' },
}



/* ── Dados ─────────────────────────────────────────────────────────────── */

const FAIXA_TOPO = ['Workshop online ao vivo', `${DATA_CURTA}, às 14h`, 'Com Rodrygo Murari', 'Mapa 7 Esferas incluso', `Inscrição ${PRECO}`]
const FAIXA_PRECO = [`${PRECO} no Pix ou no cartão`, 'Mapa 7 Esferas liberado na hora', 'Gravação por 7 dias', 'Garantia de 7 dias']
const FAIXA_FIM = ['O seu 2027 começa no seu aniversário', `${DATA_CURTA}, 14h`, 'Ao vivo com Rodrygo Murari']

const DESTAQUES = [
  { icone: Video, titulo: 'Ao vivo e online', texto: 'De onde você estiver, com o chat aberto para perguntas.' },
  { icone: Clock, titulo: 'Duas horas e meia', texto: 'Com uma pausa no meio. Começa às 14h, termina às 16h30.' },
  { icone: Gift, titulo: 'Mapa 7 Esferas', texto: 'O seu mapa completo, liberado assim que você se inscreve.' },
  { icone: PlayCircle, titulo: 'Gravação por 7 dias', texto: 'Para rever no seu tempo o que passou rápido.' },
]

const RESPOSTAS = [
  { numero: '01', titulo: 'Que ano você vive', texto: 'O seu Ano Pessoal em 2027, calculado por você, na sua folha.' },
  { numero: '02', titulo: 'O que ele pede', texto: 'O tema do ciclo em dinheiro, relação e trabalho: o que avança e o que trava.' },
  { numero: '03', titulo: 'Quando agir', texto: 'Os meses certos para decidir, assinar, começar e recuar.' },
  { numero: '04', titulo: 'O plano', texto: 'O seu 2027 inteiro em uma página, escrito ali, ao vivo.' },
]

// Roteiro definido pelo Pedro em 30/11/2026: Essência → Planejamento →
// Jornada pessoal → Calendário.
const ROTEIRO: { rotulo: string; icone: typeof Compass; titulo: string; subtitulo?: string; texto: string }[] = [
  {
    rotulo: 'Bloco 1', icone: Sparkles, titulo: 'O impulso da alma em 2027',
    subtitulo: 'Antes de planejar o caminho, reconheça a essência que vai caminhar com você.',
    texto: 'Começamos pelo número da alma, formado pelas vogais do nome, e pelo impulso essencial que ele representa. A proposta é aproximar essa essência da jornada de 2027: o planejamento ganha mais sentido quando está alinhado com aquilo que você reconhece como verdadeiro em si.',
  },
  {
    rotulo: 'Bloco 2', icone: Compass, titulo: 'BFO 2027: Boa Formulação de Objetivo',
    subtitulo: 'Transforme intenção em direção: planeje o ano com propósito.',
    texto: 'Um bloco dedicado ao planejamento estratégico de 2027. Com a Boa Formulação de Objetivo, ferramenta da PNL, você escreve os seus objetivos do ano de um jeito que a mente consegue perseguir, conectando as suas escolhas à essência explorada no primeiro bloco.',
  },
  {
    rotulo: 'Pausa', icone: Coffee, titulo: '10 minutos',
    texto: 'Um café, uma água e um breve intervalo. Depois, voltamos para olhar de perto a jornada pessoal.',
  },
  {
    rotulo: 'Bloco 3', icone: Hash, titulo: 'Sua jornada pessoal',
    subtitulo: 'Entenda o ritmo do seu ciclo e o que este ano pede de você.',
    texto: 'Uma leitura dos nove anos pessoais para identificar em que etapa do ciclo você está e quais temas podem ganhar destaque. Aqui também entra quando o seu ano pessoal começa: no seu aniversário, e não na virada do calendário em 1º de janeiro.',
  },
  {
    rotulo: 'Bloco 4', icone: CalendarDays, titulo: 'O calendário da prosperidade',
    subtitulo: 'Leve o planejamento para o calendário e dê forma às suas escolhas.',
    texto: 'Você organiza o ano mês a mês, relacionando o seu calendário pessoal às prioridades definidas no BFO 2027. No final, monta uma página prática para consultar e acompanhar os seus planos ao longo de 2027.',
  },
]

const JORNADA = ['Essência', 'Planejamento', 'Jornada pessoal', 'Calendário']

const INCLUSO = [
  { icone: Video, titulo: 'Workshop ao vivo', texto: `2h30 com o Rodrygo Murari. ${DATA_CURTA}, ${HORARIO}.` },
  { icone: Gift, titulo: 'O seu Mapa 7 Esferas', texto: 'Gerado com o seu nome e data de nascimento e liberado na hora da inscrição. Você chega ao encontro com ele aberto.' },
  { icone: PlayCircle, titulo: 'Gravação por 7 dias', texto: 'O encontro inteiro gravado, para rever no seu tempo.' },
  { icone: FileText, titulo: 'Folha de exercícios', texto: 'Para montar o seu plano de 2027 junto com o Rodrygo.' },
]

const PARA_QUEM = [
  'Quem quer entender por que alguns anos fluem e outros travam',
  'Quem já conhece o próprio número e quer saber o que fazer com ele',
  'Quem quer planejar 2027 por outro critério que não a pressa de janeiro',
  'Quem tem curiosidade pela numerologia e quer começar por algo prático',
]

// Números do IDM Pelo Brasil conferidos no CRM em 30/11/2026 (npa_eventos e
// npa_evento_leads). Atualizar contra o banco, nunca de cabeça.
const NUMEROS = [
  { icone: MapPin, numero: '6', rotulo: 'Cidades com encontro presencial' },
  { icone: Users, numero: '+350', rotulo: 'Pessoas nos encontros de numerologia' },
  { icone: Hash, numero: '9', rotulo: 'Anos pessoais no ciclo' },
  { icone: Sparkles, numero: '7', rotulo: 'Esferas no seu mapa' },
]

const FAQ = [
  { q: 'Preciso entender de numerologia?', a: 'Não. O workshop começa do zero: a conta do Ano Pessoal é feita na tela, passo a passo, e você faz a sua junto.' },
  { q: 'Como recebo o meu mapa?', a: 'Na hora: assim que o pagamento é confirmado, a tela já mostra o link do seu mapa, que também chega por e-mail e WhatsApp. Por isso a inscrição pede o seu nome completo de nascimento e a sua data de nascimento.' },
  { q: 'Por que o meu nome completo de nascimento?', a: 'Porque três das sete esferas (Alma, Imagem e Expressão) são calculadas pelas letras do nome com que você foi registrada, não pelo nome que usa hoje.' },
  { q: 'E se eu não puder assistir ao vivo?', a: 'A gravação fica disponível por 7 dias. Mas o ao vivo tem o exercício corrigido no chat, então vale a pena estar.' },
  { q: 'Onde acontece?', a: 'Online, ao vivo. O link chega por e-mail e WhatsApp antes do encontro.' },
  { q: 'Quais as formas de pagamento?', a: `${PRECO} à vista, no Pix ou no cartão de crédito. No Pix a confirmação é na hora.` },
  { q: 'Posso pedir o dinheiro de volta?', a: 'Sim, em até 7 dias depois da compra, sem precisar explicar.' },
]

/* ── Utilidades visuais ────────────────────────────────────────────────── */

function Reveal({ children, className = '', style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-80px' as `${number}px` })
  const reduce = useReducedMotion()
  return (
    <motion.div
      ref={ref}
      className={className}
      style={style}
      initial={{ opacity: 0, y: reduce ? 0 : 14 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

function Cta({ texto = `Quero meu lugar · ${PRECO}`, largo = false }: { texto?: string; largo?: boolean }) {
  return (
    <a href={CHECKOUT_URL} className={`fds-btn fds-btn--primary ${largo ? 'w-full' : ''}`} style={{ fontSize: '1rem', padding: '18px 32px' }}>
      {texto} <ArrowRight className="h-4 w-4" />
    </a>
  )
}

/**
 * Visual da abertura enquanto a VSL não existe. É um workshop ONLINE: nada
 * de foto de sala presencial (Pedro, 30/11/2026). Desenha uma tela de
 * transmissão: selo de ao vivo, o Rodrygo, o 2027 e o ciclo de nove anos.
 */
function TelaAoVivo() {
  return (
    <div
      className="fds-card relative aspect-video w-full overflow-hidden"
      style={{
        padding: 0,
        background:
          'radial-gradient(70% 90% at 85% 10%, rgba(255,184,0,0.16), transparent 60%), radial-gradient(60% 80% at 0% 100%, rgba(9,18,44,0.95), transparent 70%), #0b0d13',
      }}
    >
      <div className="absolute inset-x-0 top-0 flex items-center justify-between" style={{ padding: 'clamp(12px, 2.5vw, 24px)' }}>
        <span className="inline-flex items-center gap-2" style={{ background: 'rgba(229,57,53,0.14)', border: '1px solid rgba(229,57,53,0.45)', borderRadius: 999, padding: '4px 12px', fontSize: 12, fontWeight: 700, letterSpacing: '0.12em', color: '#ff8a80' }}>
          <span style={{ width: 8, height: 8, borderRadius: 999, background: '#e53935' }} /> AO VIVO
        </span>
        <span className="fds-meta">online · 12/12 · 14h</span>
      </div>

      <div className="absolute inset-0 grid items-center" style={{ gridTemplateColumns: 'minmax(0, 0.8fr) minmax(0, 1.2fr)', gap: 'clamp(12px, 3vw, 40px)', padding: 'clamp(48px, 8vw, 72px) clamp(16px, 5vw, 56px) clamp(40px, 6vw, 56px)' }}>
        <div className="relative mx-auto w-full overflow-hidden" style={{ aspectRatio: '4 / 5', maxHeight: '100%', borderRadius: 12, border: '1px solid rgba(255,184,0,0.35)' }}>
          <Image src="/images/rodrygo-murari.jpg" alt="Rodrygo Murari" fill priority className="object-cover" sizes="(max-width: 1024px) 40vw, 360px" />
          <span className="absolute bottom-2 left-2" style={{ background: 'rgba(8,9,13,0.75)', borderRadius: 6, padding: '2px 8px', fontSize: 11, color: 'var(--fds-ink)' }}>Rodrygo Murari</span>
        </div>
        <div>
          <p className="fds-meta" style={{ color: 'var(--fds-accent)' }}>O seu ano pessoal</p>
          <p className="fds-display" style={{ fontSize: 'clamp(3rem, 11vw, 7.5rem)', lineHeight: 0.95, marginTop: 6 }}>
            <span className="fds-accent">2027</span>
          </p>
          <div className="mt-4 flex flex-wrap" style={{ gap: 'clamp(4px, 1vw, 8px)' }}>
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => (
              <span key={n} className="grid place-items-center" style={{ width: 'clamp(22px, 3.6vw, 34px)', height: 'clamp(22px, 3.6vw, 34px)', borderRadius: 999, fontSize: 'clamp(11px, 1.6vw, 14px)', fontWeight: 700, border: '1px solid var(--fds-line)', color: 'var(--fds-ink-2)' }}>{n}</span>
            ))}
          </div>
          <p className="fds-small mt-4 hidden sm:block">2h30 ao vivo, mapa na mão, perguntas no chat.</p>
        </div>
      </div>
    </div>
  )
}

/** O argumento central em uma imagem: o ano vira no aniversário, não em janeiro. */
function ViradaNoAniversario() {
  const meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  const aniversario = 9 // outubro (índice 0)
  return (
    <div className="fds-card" style={{ padding: 'var(--fds-8)' }}>
      <p className="fds-eyebrow block">Exemplo</p>
      <p className="fds-h3 mt-3" style={{ fontSize: '1.375rem' }}>Aniversário em outubro</p>
      <p className="fds-small mt-2">O calendário diz 2027 desde janeiro. O seu ano pessoal, não.</p>
      <div className="mt-8 grid grid-cols-6 gap-2">
        {meses.map((m, i) => {
          const novo = i >= aniversario
          return (
            <div key={m} className="text-center" style={{
              borderRadius: 6, padding: '14px 0',
              background: novo ? 'rgba(255,184,0,0.14)' : 'rgba(255,255,255,0.03)',
              border: `1px solid ${novo ? 'rgba(255,184,0,0.5)' : 'var(--fds-line)'}`,
              color: novo ? 'var(--fds-accent)' : 'var(--fds-ink-3)',
              fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em',
            }}>{m}</div>
          )
        })}
      </div>
      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="flex items-start gap-3">
          <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: 'var(--fds-ink-4)' }} />
          <p className="fds-small"><strong style={{ color: 'var(--fds-ink)' }}>Janeiro a setembro:</strong> ainda no tema do ciclo de 2026.</p>
        </div>
        <div className="flex items-start gap-3">
          <span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: 'var(--fds-accent)' }} />
          <p className="fds-small"><strong style={{ color: 'var(--fds-ink)' }}>A partir de outubro:</strong> começa o seu 2027.</p>
        </div>
      </div>
    </div>
  )
}

/* ── Página ────────────────────────────────────────────────────────────── */

export function SeuAno2027Content() {
  return (
    <div className="fds">
      <FaixaLetreiro itens={FAIXA_TOPO} selo="SEU ANO 2027" abaixoDoMenu />

      {/* ══ ABERTURA + VISUAL + OFERTA ════════════════════════════════
          Mesmo esqueleto da página da Constelação (a referência das páginas
          de produto): título centralizado, vídeo grande, e logo abaixo o
          texto de venda ao lado do bloco de preço. Sem formulário no meio. */}
      <section className="fds-band--deep" style={{ paddingTop: 'var(--fds-16)', paddingBottom: 'var(--fds-24)' }}>
        <div className="fds-wrap">
          <Reveal className="text-center">
            <Image src="/despertamente-simbolo-branco.png" alt="Instituto Despertamente" width={48} height={48} className="mx-auto object-contain" />
            <p className="fds-eyebrow mt-5 block">Workshop online ao vivo · Numerologia</p>
            <h1 className="fds-display mx-auto mt-4 max-w-5xl">
              Seu Ano <span className="fds-accent">2027</span>
            </h1>
            <p className="fds-lead mx-auto mt-5 text-center" style={{ maxWidth: 720 }}>
              O seu 2027 não começa em 1º de janeiro. Começa no dia do seu aniversário. Descubra que ciclo você
              atravessa, o que ele pede e quais meses são para avançar.
            </p>
            <p className="fds-meta mt-5">{DATA_CURTA} · {HORARIO} · com Rodrygo Murari</p>
          </Reveal>

          <Reveal className="mx-auto mt-12" style={{ maxWidth: 920 }}>
            {VIDEO_URL ? (
              <div className="fds-card overflow-hidden" style={{ padding: 0 }}>
                <video src={VIDEO_URL} controls playsInline preload="metadata" className="aspect-video w-full bg-black" />
              </div>
            ) : (
              <TelaAoVivo />
            )}
          </Reveal>

          <div className="mt-16 grid gap-12 lg:grid-cols-[1.05fr_0.95fr] lg:items-start lg:gap-16">
            <Reveal>
              <hr className="fds-rule" style={{ width: 64 }} />
              <p className="fds-h3 mt-6" style={{ fontWeight: 400, color: 'var(--fds-ink-2)' }}>
                Cada ano pessoal pede uma coisa diferente.{' '}
                <span style={{ color: 'var(--fds-ink)' }}>Chegue ao seu aniversário de 2027 sabendo o que o seu pede, e quando agir.</span>
              </p>
              <ul className="mt-8 space-y-3">
                {[
                  'Encontro ao vivo, com perguntas no chat',
                  'Os seus números de 2027 calculados na inscrição',
                  'Folha para sair com o plano de 2027 escrito',
                  'Gravação disponível por 7 dias',
                ].map(i => (
                  <li key={i} className="fds-small flex items-start gap-3">
                    <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--fds-accent)' }} />
                    {i}
                  </li>
                ))}
              </ul>
              <p className="fds-meta mt-8">Inscrições até sábado, 12/12, às 12h</p>
            </Reveal>

            <Reveal>
              <div className="fds-card" style={{ padding: 'var(--fds-8)' }}>
                <p className="fds-eyebrow">Inscrição</p>
                <div className="mt-3 flex items-end gap-3">
                  <span className="fds-h1" style={{ lineHeight: 1 }}>{PRECO}</span>
                  <span className="fds-small" style={{ paddingBottom: 4, color: 'var(--fds-ink-4)' }}>no Pix ou no cartão</span>
                </div>
                <p className="fds-small mt-2">Pagamento único. Os seus números de 2027 chegam na hora.</p>
                <div className="mt-7"><Cta largo /></div>
                <div className="mt-6 flex items-start gap-3">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--fds-accent)' }} />
                  <p className="fds-small">Garantia de 7 dias: participou e não era para você, devolvemos.</p>
                </div>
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
              Seu Ano 2027, <span className="fds-accent">ao vivo</span> com Rodrygo Murari
            </h2>
            <p className="fds-lead mt-6">
              Um encontro de numerologia pitagórica para você entender o ciclo que começa no seu próximo aniversário
              e sair com o ano planejado no papel.
            </p>
          </Reveal>

          <div className="mt-16 grid gap-px sm:grid-cols-2 lg:grid-cols-4" style={{ background: 'var(--fds-line)' }}>
            {DESTAQUES.map(({ icone: Icone, titulo, texto }) => (
              <div key={titulo} style={{ background: 'var(--fds-bg)', padding: 'var(--fds-8)' }}>
                <Icone className="h-5 w-5" style={{ color: 'var(--fds-accent)' }} />
                <h3 className="fds-h3 mt-6" style={{ fontSize: '1.25rem' }}>{titulo}</h3>
                <p className="fds-small mt-3">{texto}</p>
              </div>
            ))}
          </div>

          <div className="mt-24 grid items-center gap-16 lg:grid-cols-2">
            <Reveal>
              <p className="fds-eyebrow block">O calendário errado</p>
              <h2 className="fds-h2 mt-4">Por que as metas de janeiro morrem em março</h2>
              <p className="fds-body mt-8">
                Todo ano a mesma cena: lista de metas em janeiro, energia lá em cima, e em março tudo parado.
                A explicação mais comum é falta de disciplina.
              </p>
              <p className="fds-body mt-5">
                A numerologia tem outra: <strong style={{ color: 'var(--fds-ink)' }}>calendário errado</strong>. O seu ano pessoal
                não vira em 1º de janeiro, vira no seu aniversário. Quem faz aniversário em outubro passa quase o ano inteiro de
                2027 ainda no tema de 2026, e tenta começar coisa nova num ciclo que está pedindo para fechar.
              </p>
              <p className="fds-h3 mt-8" style={{ fontSize: '1.375rem', borderLeft: '2px solid var(--fds-accent)', paddingLeft: 'var(--fds-6)' }}>
                Fazer a coisa certa na hora errada cansa igual a fazer a coisa errada.
              </p>
            </Reveal>
            <Reveal>
              <ViradaNoAniversario />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ══ O QUE VOCÊ LEVA ════════════════════════════════════════════ */}
      <section className="fds-band fds-section">
        <div className="fds-wrap">
          <Reveal>
            <p className="fds-eyebrow block">O que você leva</p>
            <h2 className="fds-h2 mt-4 max-w-3xl">
              Você sai do workshop com <span className="fds-accent">quatro respostas</span>
            </h2>
          </Reveal>
          <div className="mt-16 grid gap-px md:grid-cols-2" style={{ background: 'var(--fds-line)' }}>
            {RESPOSTAS.map(({ numero, titulo, texto }) => (
              <div key={numero} style={{ background: 'var(--fds-surface)', padding: 'var(--fds-12)' }}>
                <span className="fds-meta" style={{ color: 'var(--fds-accent)' }}>{numero}</span>
                <h3 className="fds-h3 mt-6">{titulo}</h3>
                <p className="fds-body mt-4" style={{ margin: 0 }}>{texto}</p>
              </div>
            ))}
          </div>
          <Reveal className="mt-16"><Cta /></Reveal>
        </div>
      </section>

      {/* ══ ROTEIRO ════════════════════════════════════════════════════ */}
      <section className="fds-section">
        <div className="fds-wrap">
          <Reveal>
            <p className="fds-eyebrow block">Roteiro do encontro</p>
            <h2 className="fds-h2 mt-4 max-w-3xl">
              Duas horas e meia, <span className="fds-accent">quatro blocos</span>
            </h2>
            <p className="fds-lead mt-6">{DATA_CURTA}, das 14h às 16h30, horário de Brasília.</p>
            <div className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-3">
              {JORNADA.map((etapa, i) => (
                <span key={etapa} className="inline-flex items-center gap-3">
                  <span className="fds-badge" style={{ color: 'var(--fds-ink)', borderColor: 'rgba(255,184,0,0.45)' }}>{etapa}</span>
                  {i < JORNADA.length - 1 && <ArrowRight className="h-4 w-4" style={{ color: 'var(--fds-accent)' }} />}
                </span>
              ))}
            </div>
          </Reveal>
          <div className="fds-list mt-16" style={{ maxWidth: 900 }}>
            {ROTEIRO.map(({ rotulo, icone: Icone, titulo, subtitulo, texto }) => (
              <div key={rotulo} className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-8" style={rotulo === 'Pausa' ? { opacity: 0.6 } : undefined}>
                <p className="fds-meta shrink-0 sm:mt-1" style={{ minWidth: 80, color: rotulo === 'Pausa' ? undefined : 'var(--fds-accent)' }}>{rotulo}</p>
                <Icone className="h-5 w-5 shrink-0 sm:mt-1" style={{ color: 'var(--fds-ink-3)' }} />
                <div className="flex-1">
                  <h3 className="fds-h3" style={{ fontSize: '1.25rem' }}>{titulo}</h3>
                  {subtitulo && <p className="fds-body" style={{ margin: '8px 0 0', color: 'var(--fds-accent)' }}>{subtitulo}</p>}
                  <p className="fds-small mt-3" style={{ color: 'var(--fds-ink-2)' }}>{texto}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ OS NOVE ANOS ═══════════════════════════════════════════════ */}
      <section className="fds-band fds-section">
        <div className="fds-wrap">
          <Reveal>
            <p className="fds-eyebrow block">O ciclo de nove anos</p>
            <h2 className="fds-h2 mt-4 max-w-3xl">
              Cada ano pede <span className="fds-accent">uma coisa diferente</span>
            </h2>
            <p className="fds-lead mt-6">
              A vida anda em ciclos de nove anos. Em qual deles você entra em 2027 muda o que vale a pena começar, manter ou encerrar.
              No workshop, os nove são explicados um por um.
            </p>
          </Reveal>
          <div className="mt-16 grid gap-px sm:grid-cols-2 lg:grid-cols-3" style={{ background: 'var(--fds-line)' }}>
            {Object.entries(ANOS).map(([n, { titulo, jornada }]) => (
              <div key={n} style={{ background: 'var(--fds-surface)', padding: 'var(--fds-8)' }}>
                <p className="fds-h2" style={{ fontSize: '2.5rem' }}><span className="fds-accent">{n}</span></p>
                <h3 className="fds-h3 mt-4" style={{ fontSize: '1.125rem' }}>{titulo}</h3>
                <p className="fds-small mt-2">{jornada}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ══ INCLUSO ════════════════════════════════════════════════════ */}
      <section className="fds-section">
        <div className="fds-wrap">
          <Reveal>
            <p className="fds-eyebrow block">Incluso na inscrição</p>
            <h2 className="fds-h2 mt-4 max-w-3xl">
              Você não chega de <span className="fds-accent">mãos vazias</span>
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
                <Image src="/images/rodrygo-murari.jpg" alt="Rodrygo Murari" fill className="object-cover" sizes="(max-width: 1024px) 100vw, 440px" />
              </div>
            </Reveal>
            <Reveal>
              <p className="fds-eyebrow block">Quem conduz</p>
              <h2 className="fds-h2 mt-4">Rodrygo Murari</h2>
              <p className="fds-lead mt-8">
                Numerólogo e fundador do Instituto Despertamente.
              </p>
              <p className="fds-body mt-5">
                Conduz o IDM Pelo Brasil, encontros presenciais de Numerologia Pitagórica em cidades de todo o país, e forma
                numerólogos na NPS, a Numerologia Pitagórica Sistêmica. Agora o encontro é online, e o tema é o seu 2027.
              </p>
            </Reveal>
          </div>

          <Reveal className="mt-24">
            <h3 className="fds-h3">O IDM Pelo Brasil em números</h3>
            <div className="mt-10 grid gap-px sm:grid-cols-2 lg:grid-cols-4" style={{ background: 'var(--fds-line)' }}>
              {NUMEROS.map(({ icone: Icone, numero, rotulo }) => (
                <div key={rotulo} style={{ background: 'var(--fds-surface)', padding: 'var(--fds-8)' }}>
                  <Icone className="h-4 w-4" style={{ color: 'var(--fds-ink-4)' }} />
                  <p className="fds-h2 mt-6" style={{ fontSize: '2.5rem' }}>{numero}</p>
                  <p className="fds-meta mt-3">{rotulo}</p>
                </div>
              ))}
            </div>
          </Reveal>
        </div>
      </section>

      {/* ══ PARA QUEM ══════════════════════════════════════════════════ */}
      <section className="fds-band fds-section">
        <div className="fds-wrap">
          <div className="grid gap-px md:grid-cols-2" style={{ background: 'var(--fds-line)' }}>
            <div style={{ background: 'var(--fds-surface)', padding: 'var(--fds-12)' }}>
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
            <div style={{ background: 'var(--fds-surface)', padding: 'var(--fds-12)' }}>
              <p className="fds-eyebrow block">O que o workshop não é</p>
              <div className="mt-8 flex items-start gap-3">
                <X className="mt-1 h-4 w-4 shrink-0" style={{ color: 'var(--fds-ink-4)' }} />
                <p className="fds-body" style={{ margin: 0 }}>
                  Não é previsão. Numerologia não diz o que vai acontecer com você: ela descreve o terreno. Quem anda é você.
                  Se você procura alguém que diga o que vai acontecer em 2027, este encontro não é para você.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ══ INVESTIMENTO ═══════════════════════════════════════════════ */}
      <FaixaLetreiro itens={FAIXA_PRECO} selo="SEU ANO 2027" compacta />
      <section className="fds-section" id="inscricao">
        <div className="fds-wrap">
          <Reveal>
            <p className="fds-eyebrow block">Investimento</p>
            <h2 className="fds-h2 mt-4 max-w-3xl">
              O seu lugar no <span className="fds-accent">workshop</span>
            </h2>
          </Reveal>

          <div className="mt-16 grid gap-12 lg:grid-cols-[1fr_1.1fr] lg:items-start">
            <Reveal>
              <p className="fds-meta">Inscrição</p>
              <p className="fds-display mt-3" style={{ fontSize: 'clamp(3.5rem, 9vw, 6rem)', lineHeight: 1 }}>
                <span className="fds-accent">{PRECO}</span>
              </p>
              <p className="fds-small mt-4">à vista no Pix ou no cartão de crédito</p>
              <div className="mt-10 flex flex-col gap-4 sm:flex-row sm:items-center">
                <Cta />
              </div>
              <div className="mt-8 flex items-start gap-3" style={{ maxWidth: 440 }}>
                <ShieldCheck className="mt-1 h-4 w-4 shrink-0" style={{ color: 'var(--fds-accent)' }} />
                <p className="fds-small">
                  <strong style={{ color: 'var(--fds-ink)' }}>Garantia de 7 dias.</strong> Participou e não era para você? Devolvemos
                  o valor, sem precisar explicar.
                </p>
              </div>
              <p className="fds-meta mt-6">As inscrições fecham no sábado, 12/12, às 12h.</p>
            </Reveal>

            <Reveal>
              <div className="fds-card" style={{ padding: 'var(--fds-8)' }}>
                <h3 className="fds-h3" style={{ fontSize: '1.25rem' }}>O que está incluído</h3>
                <ul className="mt-8 space-y-4">
                  {INCLUSO.map(({ icone: Icone, titulo }) => (
                    <li key={titulo} className="flex items-start gap-3">
                      <Icone className="mt-0.5 h-4 w-4 shrink-0" style={{ color: 'var(--fds-accent)' }} />
                      <span className="fds-body" style={{ margin: 0 }}>{titulo}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-8 flex items-center gap-3" style={{ borderTop: '1px solid var(--fds-line)', paddingTop: 'var(--fds-6)' }}>
                  <CalendarDays className="h-4 w-4 shrink-0" style={{ color: 'var(--fds-ink-3)' }} />
                  <p className="fds-small">{DATA_CURTA} · {HORARIO}</p>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ══ FAQ ════════════════════════════════════════════════════════ */}
      <section className="fds-band fds-section">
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
      <FaixaLetreiro itens={FAIXA_FIM} selo="SEU ANO 2027" compacta />
      <section className="fds-band--deep" style={{ paddingBlock: 'var(--fds-24)' }}>
        <div className="fds-wrap">
          <h2 className="fds-h2 max-w-3xl">
            Chegue ao seu aniversário <span className="fds-accent">sabendo o que fazer</span> com o ano que começa
          </h2>
          <div className="mt-10 flex flex-wrap items-center gap-6">
            <Cta />
            <p className="fds-meta">{DATA_CURTA} · {HORARIO}</p>
          </div>
        </div>
      </section>

      {/* Barra fixa no celular: o botão de inscrição nunca some da tela. */}
      <div className="fixed inset-x-0 bottom-0 z-40 px-4 py-3 md:hidden" style={{ background: 'rgba(8,9,13,0.96)', borderTop: '1px solid var(--fds-line)', backdropFilter: 'blur(12px)' }}>
        <a href={CHECKOUT_URL} className="fds-btn fds-btn--primary w-full" style={{ fontSize: '1rem' }}>
          Quero meu lugar · {PRECO} <ArrowRight className="h-4 w-4" />
        </a>
      </div>
      <div className="h-20 md:hidden" />
    </div>
  )
}
