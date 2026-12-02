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

import Image from 'next/image'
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
  PlayCircle,
  ShieldCheck,
  Sparkles,
  Video,
  X,
} from 'lucide-react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { FaixaLetreiro } from '@/components/marketing/FaixaLetreiro'
import {
  AnimacoesSempre, BotaoBrilho, CartaoHolofote, CeuDeNumeros, CicloOrbita, LinhaDoTempo,
  Reveal, TelaAoVivo, TextoDourado, TituloRevelado, ViradaNoAniversario,
} from './animacoes'

const CHECKOUT_URL = 'https://sistema.idmpsi.com.br/workshop/seu-ano-2027/inscricao'

// Vídeo do Rodrygo (roteiro em COPY.md, seção 2). Vai para o R2, nunca
// YouTube (regra da casa). Enquanto estiver vazio, a seção não aparece.
const VIDEO_URL = 'https://pub-da74b2ec5ddf4847a6f20dec2e542925.r2.dev/workshops/seu-ano-2027-vsl-v1.mp4'
const VIDEO_POSTER = 'https://pub-da74b2ec5ddf4847a6f20dec2e542925.r2.dev/workshops/seu-ano-2027-vsl-poster.jpg'

const DATA_CURTA = 'Sábado, 12 de dezembro'
const HORARIO = '14h às 17h (Brasília)'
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
  { icone: Clock, titulo: 'Três horas', texto: 'Com uma pausa no meio. Começa às 14h, termina às 17h.' },
  { icone: Gift, titulo: 'Mapa 7 Esferas', texto: 'O seu mapa completo, liberado assim que você se inscreve.' },
  { icone: PlayCircle, titulo: 'Gravação por 7 dias', texto: 'Para rever no seu tempo o que passou rápido.' },
]

const RESPOSTAS = [
  { numero: '01', titulo: 'Quem caminha', texto: 'O número da sua alma: o impulso essencial que vai com você para 2027.' },
  { numero: '02', titulo: 'Para onde', texto: 'Os seus objetivos do ano escritos com a Boa Formulação de Objetivo, do jeito que a mente consegue perseguir.' },
  { numero: '03', titulo: 'Em que ritmo', texto: 'O seu Ano Pessoal em 2027 e o que este ciclo pede de você.' },
  { numero: '04', titulo: 'Quando agir', texto: 'O calendário da prosperidade: o seu ano mês a mês, em uma página.' },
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
  { icone: Video, titulo: 'Workshop ao vivo', texto: `3h com o Rodrygo Murari. ${DATA_CURTA}, ${HORARIO}.` },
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

function Cta({ texto = `Quero meu lugar · ${PRECO}`, largo = false }: { texto?: string; largo?: boolean }) {
  return (
    <BotaoBrilho href={CHECKOUT_URL} largo={largo}>
      {texto} <ArrowRight className="h-4 w-4" />
    </BotaoBrilho>
  )
}

/* ── Página ────────────────────────────────────────────────────────────── */

export function SeuAno2027Content() {
  return (
    <AnimacoesSempre>
    <div className="fds">
      <FaixaLetreiro itens={FAIXA_TOPO} selo="SEU ANO 2027" abaixoDoMenu />

      {/* ══ ABERTURA + VISUAL + OFERTA ════════════════════════════════
          Mesmo esqueleto da página da Constelação (a referência das páginas
          de produto): título centralizado, vídeo grande, e logo abaixo o
          texto de venda ao lado do bloco de preço. Sem formulário no meio. */}
      <section className="fds-band--deep relative overflow-hidden" style={{ paddingTop: 'var(--fds-16)', paddingBottom: 'var(--fds-24)' }}>
        <CeuDeNumeros />
        <div className="fds-wrap relative">
          <Reveal className="text-center">
            <Image src="/despertamente-simbolo-branco.png" alt="Instituto Despertamente" width={48} height={48} className="mx-auto object-contain" />
            <p className="fds-eyebrow mt-5 block">Workshop online ao vivo · Numerologia</p>
            <TituloRevelado texto="Seu Ano" destaque="2027" className="fds-display mx-auto mt-4 max-w-5xl" />
            <p className="fds-lead mx-auto mt-5 text-center" style={{ maxWidth: 720 }}>
              O seu 2027 não começa em 1º de janeiro. Começa no dia do seu aniversário. Descubra que ciclo você
              atravessa, o que ele pede e quais meses são para avançar.
            </p>
            <p className="fds-meta mt-5">{DATA_CURTA} · {HORARIO} · com Rodrygo Murari</p>
          </Reveal>

          <Reveal className="mx-auto mt-12" style={{ maxWidth: 920 }}>
            {VIDEO_URL ? (
              <div className="fds-card overflow-hidden" style={{ padding: 0 }}>
                <video src={VIDEO_URL} poster={VIDEO_POSTER} controls playsInline preload="metadata" className="aspect-video w-full bg-black" />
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
              <CartaoHolofote key={titulo} style={{ background: 'var(--fds-bg)', padding: 'var(--fds-8)' }}>
                <Icone className="h-5 w-5" style={{ color: 'var(--fds-accent)' }} />
                <h3 className="fds-h3 mt-6" style={{ fontSize: '1.25rem' }}>{titulo}</h3>
                <p className="fds-small mt-3">{texto}</p>
              </CartaoHolofote>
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
              Você sai do workshop com <TextoDourado>quatro respostas</TextoDourado>
            </h2>
          </Reveal>
          <div className="mt-16 grid gap-px md:grid-cols-2" style={{ background: 'var(--fds-line)' }}>
            {RESPOSTAS.map(({ numero, titulo, texto }) => (
              <CartaoHolofote key={numero} style={{ background: 'var(--fds-surface)', padding: 'var(--fds-12)' }}>
                <span className="fds-meta" style={{ color: 'var(--fds-accent)' }}>{numero}</span>
                <h3 className="fds-h3 mt-6">{titulo}</h3>
                <p className="fds-body mt-4" style={{ margin: 0 }}>{texto}</p>
              </CartaoHolofote>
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
              Três horas, <span className="fds-accent">quatro blocos</span>
            </h2>
            <p className="fds-lead mt-6">{DATA_CURTA}, das 14h às 17h, horário de Brasília.</p>
            <div className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-3">
              {JORNADA.map((etapa, i) => (
                <span key={etapa} className="inline-flex items-center gap-3">
                  <span className="fds-badge" style={{ color: 'var(--fds-ink)', borderColor: 'rgba(255,184,0,0.45)' }}>{etapa}</span>
                  {i < JORNADA.length - 1 && <ArrowRight className="h-4 w-4" style={{ color: 'var(--fds-accent)' }} />}
                </span>
              ))}
            </div>
          </Reveal>
          <LinhaDoTempo itens={ROTEIRO} />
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
            </p>
          </Reveal>
          <CicloOrbita anos={ANOS} />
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
                <Image src="/images/rodrygo-seu-ano-2027.jpg" alt="Rodrygo Murari" fill className="object-cover" sizes="(max-width: 1024px) 100vw, 440px" />
              </div>
            </Reveal>
            <Reveal>
              <p className="fds-eyebrow block">Quem conduz</p>
              <h2 className="fds-h2 mt-4">Rodrygo Murari</h2>
              <p className="fds-lead mt-8">
                Numerólogo e fundador do Instituto Despertamente.
              </p>
              <p className="fds-body mt-5">
                Forma numerólogos na NPS, a Numerologia Pitagórica Sistêmica, e leva a numerologia para quem quer usar
                os números na vida prática. Neste encontro online, o tema é o seu 2027.
              </p>
            </Reveal>
          </div>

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
    </AnimacoesSempre>
  )
}
