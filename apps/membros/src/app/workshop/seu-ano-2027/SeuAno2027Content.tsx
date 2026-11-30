'use client'

/**
 * Landing do workshop "Seu Ano 2027" com o Rodrygo (30/11/2026).
 *
 * A peça central é a calculadora da primeira dobra: entrega o número do Ano
 * Pessoal de 2027 de graça, sem pedir e-mail. Foi o mecanismo mais eficiente
 * que a pesquisa de mercado encontrou (reports/mercado/low-ticket/) -- a
 * pessoa recebe valor antes de pagar, e o número dela vira o motivo para
 * assistir.
 *
 * A conta é a MESMA do Mapa 7 Esferas (apps/seu-numerologo, calcAnoPessoal):
 * soma os dígitos do dia, do mês e do ano e reduz até 1-9, sem número
 * mestre. Se mudar lá, muda aqui -- o número da página tem que bater com o
 * número do mapa que a pessoa recebe depois.
 *
 * O pagamento NÃO acontece aqui: o botão leva para o checkout do CRM
 * (Pix Efí + cartão Mercado Pago), que é quem guarda a regra de dinheiro.
 *
 * Copy: reports/workshop-seu-ano-2027/COPY.md. Sem gíria, sem prometer o
 * que a numerologia não entrega, sem afirmar condição da pessoa (política
 * de atributos pessoais da Meta).
 */

import { useMemo, useState } from 'react'
import Image from 'next/image'
import { ArrowRight, CalendarDays, Check, Clock, FileText, Gift, PlayCircle, ShieldCheck, Video, X } from 'lucide-react'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion'
import { GaleriaCarrossel } from '@/components/marketing/GaleriaCarrossel'
import { SiteFooter } from '@/components/marketing/SiteFooter'

const CHECKOUT_URL = 'https://sistema.idmpsi.com.br/workshop/seu-ano-2027/inscricao'

// Vídeo do Rodrygo (roteiro em COPY.md, seção 2). Vai para o R2, nunca
// YouTube (regra da casa). Enquanto estiver vazio, a seção não aparece.
const VIDEO_URL = ''

const DATA_TEXTO = 'Sábado, 19 de dezembro · 14h às 16h30 (Brasília)'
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

const MESES = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro']

const somarDigitos = (n: number) => String(n).split('').reduce((a, b) => a + Number(b), 0)
function reduzir(n: number) {
  while (n > 9) n = somarDigitos(n)
  return n
}
const anoPessoal = (dia: number, mes: number, ano: number) => reduzir(somarDigitos(dia) + somarDigitos(mes) + somarDigitos(ano))

const gold = '#C8A96E'
const goldBright = '#E8D29A'
const cinzel = { fontFamily: 'var(--font-cinzel), Georgia, serif' }

function Cta({ children = `Quero meu lugar — ${PRECO}`, className = '' }: { children?: React.ReactNode; className?: string }) {
  return (
    <a
      href={CHECKOUT_URL}
      className={`inline-flex items-center justify-center gap-2 rounded-xl px-7 py-4 text-base font-bold text-[#06060C] transition-transform hover:scale-[1.02] active:scale-[0.99] ${className}`}
      style={{ background: `linear-gradient(135deg, ${goldBright}, ${gold})`, boxShadow: '0 10px 30px rgba(200,169,110,0.25)' }}
    >
      {children} <ArrowRight className="h-5 w-5" />
    </a>
  )
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="text-xs font-semibold uppercase tracking-[0.35em]" style={{ color: gold }}>{children}</p>
}

function Titulo({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <h2 className={`mt-3 text-3xl sm:text-4xl leading-tight ${className}`} style={{ ...cinzel, color: goldBright }}>{children}</h2>
}

function Calculadora() {
  const [dia, setDia] = useState('')
  const [mes, setMes] = useState('')
  const numero = useMemo(() => (dia && mes ? anoPessoal(Number(dia), Number(mes), 2027) : null), [dia, mes])
  const sel = 'w-full rounded-lg border border-white/15 bg-[#0B0B14] px-3 py-3 text-[#E6DFD2] outline-none focus:border-[#C8A96E]'

  return (
    <div className="rounded-2xl border p-6 sm:p-8" style={{ borderColor: 'rgba(200,169,110,0.35)', background: 'rgba(11,11,20,0.85)', backdropFilter: 'blur(6px)' }}>
      <p className="text-sm font-semibold uppercase tracking-[0.25em]" style={{ color: gold }}>Descubra agora</p>
      <p className="mt-2 text-xl" style={{ ...cinzel, color: goldBright }}>O número do seu 2027</p>
      <p className="mt-2 text-sm text-white/55">Só o dia e o mês do seu aniversário. Não pedimos e-mail.</p>
      <div className="mt-5 grid grid-cols-[1fr_1.6fr] gap-3">
        <select aria-label="Dia do aniversário" className={sel} value={dia} onChange={e => setDia(e.target.value)}>
          <option value="">Dia</option>
          {Array.from({ length: 31 }, (_, i) => i + 1).map(d => <option key={d} value={d}>{d}</option>)}
        </select>
        <select aria-label="Mês do aniversário" className={sel} value={mes} onChange={e => setMes(e.target.value)}>
          <option value="">Mês</option>
          {MESES.map((m, i) => <option key={m} value={i + 1}>{m}</option>)}
        </select>
      </div>

      {numero ? (
        <div className="mt-6 border-t border-white/10 pt-6 text-center">
          <p className="text-sm text-white/55">O seu Ano Pessoal em 2027 é</p>
          <p className="mt-1 text-7xl leading-none" style={{ ...cinzel, color: goldBright }}>{numero}</p>
          <p className="mt-3 text-lg font-semibold">{ANOS[numero].titulo}</p>
          <p className="mt-1 text-white/70">{ANOS[numero].jornada}</p>
          <p className="mt-4 text-sm text-white/55">
            Ele começa no seu aniversário: <b className="text-white/80">{dia} de {MESES[Number(mes) - 1]} de 2027</b>.
            No workshop você descobre o que fazer com ele, mês a mês.
          </p>
          <Cta className="mt-5 w-full">Quero entender o meu {numero}</Cta>
        </div>
      ) : (
        <p className="mt-6 text-center text-sm text-white/40">Escolha o dia e o mês para ver o seu número.</p>
      )}
    </div>
  )
}

const LEVA = [
  { n: '01', t: 'Que ano você vive', d: 'O seu Ano Pessoal em 2027, calculado por você, na sua folha.' },
  { n: '02', t: 'O que ele pede', d: 'O tema do ciclo em dinheiro, relação e trabalho: o que avança e o que trava.' },
  { n: '03', t: 'Quando agir', d: 'Os meses certos para decidir, assinar, começar e recuar.' },
  { n: '04', t: 'O plano', d: 'O seu 2027 inteiro em uma página, escrito ali, ao vivo.' },
]

const BLOCOS = [
  { t: 'O relógio', d: 'O ciclo de nove anos e por que o seu ano vira no aniversário.' },
  { t: 'As 7 esferas', d: 'Alma, Imagem, Expressão, Talento, Psíquico, Destino e Ano Pessoal, lidas no seu próprio mapa.' },
  { t: 'Pausa', d: '10 minutos.' },
  { t: 'O seu número', d: 'Os nove anos pessoais, um por um: o que avança e o que trava.' },
  { t: 'O calendário', d: 'O mês pessoal e o plano de 2027 em uma página.' },
]

const FAQ = [
  { q: 'Preciso entender de numerologia?', a: 'Não. O workshop começa do zero: a conta do Ano Pessoal é feita na tela, passo a passo, e você faz a sua junto.' },
  { q: 'Como recebo o meu mapa?', a: 'Na hora: assim que o pagamento é confirmado, a tela já mostra o link do seu mapa, que também chega por e-mail e WhatsApp. Por isso o checkout pede o seu nome completo de nascimento e a sua data de nascimento.' },
  { q: 'Por que o meu nome completo de nascimento?', a: 'Porque três das sete esferas (Alma, Imagem e Expressão) são calculadas pelas letras do nome com que você foi registrada, não pelo nome que usa hoje.' },
  { q: 'E se eu não puder assistir ao vivo?', a: 'A gravação fica disponível por 7 dias. Mas o ao vivo tem o exercício corrigido no chat, então vale a pena estar.' },
  { q: 'Onde acontece?', a: 'Online, ao vivo. O link chega por e-mail e WhatsApp no dia.' },
  { q: 'Posso pedir o dinheiro de volta?', a: 'Sim, em até 7 dias depois da compra, sem precisar explicar.' },
]

export function SeuAno2027Content() {
  return (
    <>
      {/* ───────────────────────────── HERO ───────────────────────────── */}
      <section className="relative isolate">
        <Image src="/images/turmas/turma-certificados.jpg" alt="" fill priority className="-z-20 object-cover object-center" />
        <div className="absolute inset-0 -z-10" style={{ background: 'linear-gradient(180deg, rgba(6,6,12,0.82) 0%, rgba(6,6,12,0.94) 55%, #06060C 100%)' }} />
        <div className="mx-auto grid max-w-6xl gap-10 px-5 pb-16 pt-14 sm:pt-20 lg:grid-cols-[1.15fr_1fr] lg:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full border px-4 py-1.5 text-xs font-semibold uppercase tracking-[0.2em]" style={{ borderColor: 'rgba(200,169,110,0.4)', color: goldBright }}>
              <CalendarDays className="h-4 w-4" /> Workshop online ao vivo
            </p>
            <h1 className="mt-6 text-4xl leading-[1.08] sm:text-6xl" style={{ ...cinzel, color: goldBright }}>
              O seu 2027 não começa em 1º de janeiro.
            </h1>
            <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/75">
              Começa no dia do seu aniversário. Em duas horas e meia ao vivo, o Rodrygo Murari mostra que ciclo você atravessa em 2027,
              o que ele pede de você e quais meses são para avançar — e quais são para esperar.
            </p>
            <p className="mt-6 flex items-center gap-2 text-sm text-white/70"><Clock className="h-4 w-4" style={{ color: gold }} /> {DATA_TEXTO}</p>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Cta />
            </div>
            <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm text-white/60">
              <li className="flex items-center gap-1.5"><Check className="h-4 w-4" style={{ color: gold }} /> Mapa 7 Esferas incluso</li>
              <li className="flex items-center gap-1.5"><Check className="h-4 w-4" style={{ color: gold }} /> Gravação por 7 dias</li>
              <li className="flex items-center gap-1.5"><Check className="h-4 w-4" style={{ color: gold }} /> Garantia de 7 dias</li>
            </ul>
          </div>
          <Calculadora />
        </div>
      </section>

      {/* ───────────────────────────── VÍDEO ──────────────────────────── */}
      {VIDEO_URL && (
        <section className="mx-auto max-w-4xl px-5 py-12">
          <div className="overflow-hidden rounded-2xl border border-white/10">
            <video src={VIDEO_URL} controls playsInline preload="metadata" className="aspect-video w-full bg-black" />
          </div>
        </section>
      )}

      {/* ───────────────────────────── A DOR ──────────────────────────── */}
      <section className="mx-auto max-w-3xl px-5 py-16 sm:py-20">
        <Eyebrow>O calendário errado</Eyebrow>
        <Titulo>Por que as metas de janeiro morrem em março</Titulo>
        <div className="mt-6 space-y-5 text-lg leading-relaxed text-white/75">
          <p>Todo ano a mesma cena: lista de metas em janeiro, energia lá em cima, e em março tudo parado. A explicação mais comum é falta de disciplina.</p>
          <p>A numerologia tem outra: <b className="text-white">calendário errado</b>. O seu ano pessoal não vira em 1º de janeiro, vira no seu aniversário. Quem faz aniversário em outubro passa quase o ano inteiro de 2027 ainda no tema de 2026 — e tenta começar coisa nova num ciclo que está pedindo para fechar.</p>
          <p className="border-l-2 pl-5 text-white" style={{ borderColor: gold }}>Fazer a coisa certa na hora errada cansa igual a fazer a coisa errada.</p>
        </div>
      </section>

      {/* ──────────────────────────── O QUE LEVA ──────────────────────── */}
      <section className="border-y border-white/5 bg-[#0B0B14] py-16 sm:py-20">
        <div className="mx-auto max-w-6xl px-5">
          <Eyebrow>O que você leva</Eyebrow>
          <Titulo>Você sai do workshop com quatro respostas</Titulo>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {LEVA.map(i => (
              <div key={i.n} className="rounded-xl border border-white/10 bg-[#10101E] p-6" style={{ borderTopColor: gold, borderTopWidth: 2 }}>
                <p className="text-4xl" style={{ ...cinzel, color: gold }}>{i.n}</p>
                <p className="mt-3 text-lg font-semibold text-white">{i.t}</p>
                <p className="mt-2 text-white/60">{i.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────────────── O ENCONTRO ──────────────────────── */}
      <section className="mx-auto max-w-4xl px-5 py-16 sm:py-20">
        <Eyebrow>Duas horas e meia</Eyebrow>
        <Titulo>O que acontece no encontro</Titulo>
        <ol className="mt-10 space-y-0">
          {BLOCOS.map((b, i) => (
            <li key={b.t} className="flex gap-5 border-l border-white/10 pb-8 pl-6 last:pb-0" style={{ position: 'relative' }}>
              <span className="absolute -left-[7px] top-1 h-3.5 w-3.5 rounded-full" style={{ background: b.t === 'Pausa' ? 'rgba(255,255,255,0.25)' : gold }} />
              <div>
                <p className="text-sm text-white/40">{b.t === 'Pausa' ? '—' : `Bloco ${i < 2 ? i + 1 : i}`}</p>
                <p className="text-lg font-semibold text-white">{b.t}</p>
                <p className="text-white/60">{b.d}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ──────────────────────────── INCLUSO ─────────────────────────── */}
      <section className="border-y border-white/5 bg-[#0B0B14] py-16 sm:py-20">
        <div className="mx-auto max-w-4xl px-5">
          <Eyebrow>Incluso na inscrição</Eyebrow>
          <Titulo>Você não chega de mãos vazias</Titulo>
          <div className="mt-10 grid gap-4 sm:grid-cols-2">
            {[
              { I: Video, t: 'Workshop ao vivo', d: `2h30 com o Rodrygo. ${DATA_TEXTO}.` },
              { I: Gift, t: 'O seu Mapa 7 Esferas', d: 'Gerado com o seu nome e data de nascimento e liberado assim que você se inscreve. Você chega ao encontro com ele aberto.' },
              { I: PlayCircle, t: 'Gravação por 7 dias', d: 'Para rever no seu tempo.' },
              { I: FileText, t: 'Folha de exercícios', d: 'Para montar o seu plano de 2027 durante o encontro.' },
            ].map(({ I, t, d }) => (
              <div key={t} className="flex gap-4 rounded-xl border border-white/10 bg-[#10101E] p-5">
                <I className="mt-0.5 h-6 w-6 shrink-0" style={{ color: gold }} />
                <div><p className="font-semibold text-white">{t}</p><p className="mt-1 text-white/60">{d}</p></div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ──────────────────────────── QUEM CONDUZ ─────────────────────── */}
      <section className="mx-auto grid max-w-5xl items-center gap-10 px-5 py-16 sm:py-20 md:grid-cols-[0.8fr_1.2fr]">
        <div className="relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden rounded-2xl border border-white/10">
          <Image src="/images/rodrygo-murari.jpg" alt="Rodrygo Murari" fill className="object-cover" sizes="(max-width: 768px) 100vw, 380px" />
        </div>
        <div>
          <Eyebrow>Quem conduz</Eyebrow>
          <Titulo>Rodrygo Murari</Titulo>
          <p className="mt-5 text-lg leading-relaxed text-white/75">
            Numerólogo e fundador do Instituto Despertamente. Conduz o IDM Pelo Brasil, encontros presenciais de Numerologia
            Pitagórica em cidades de todo o país, e forma numerólogos na NPS — Numerologia Pitagórica Sistêmica.
          </p>
          <p className="mt-4 text-white/60">Agora o encontro é online, e o tema é o seu 2027.</p>
        </div>
      </section>

      <section className="pb-16">
        <p className="mb-6 text-center text-xs font-semibold uppercase tracking-[0.35em]" style={{ color: gold }}>Turmas do IDM Pelo Brasil</p>
        <GaleriaCarrossel />
      </section>

      {/* ──────────────────────────── PARA QUEM / NÃO É ───────────────── */}
      <section className="border-y border-white/5 bg-[#0B0B14] py-16 sm:py-20">
        <div className="mx-auto grid max-w-5xl gap-6 px-5 md:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-[#10101E] p-7">
            <p className="text-xl" style={{ ...cinzel, color: goldBright }}>Para quem é</p>
            <ul className="mt-5 space-y-3 text-white/75">
              {[
                'Quem quer entender por que alguns anos fluem e outros travam',
                'Quem já conhece o próprio número e quer saber o que fazer com ele',
                'Quem quer planejar 2027 por outro critério que não a pressa de janeiro',
                'Quem tem curiosidade pela numerologia e quer começar por algo prático',
              ].map(t => <li key={t} className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0" style={{ color: gold }} /> {t}</li>)}
            </ul>
          </div>
          <div className="rounded-xl border border-white/10 bg-[#10101E] p-7">
            <p className="text-xl" style={{ ...cinzel, color: goldBright }}>O que o workshop não é</p>
            <p className="mt-5 flex gap-3 text-white/75"><X className="mt-1 h-4 w-4 shrink-0 text-white/40" />
              Não é previsão. Numerologia não diz o que vai acontecer com você — ela descreve o terreno. Quem anda é você.
              Se você procura alguém que diga o que vai acontecer em 2027, este encontro não é para você.
            </p>
          </div>
        </div>
      </section>

      {/* ──────────────────────────── PREÇO ───────────────────────────── */}
      <section id="inscricao" className="mx-auto max-w-xl px-5 py-16 sm:py-24 text-center">
        <Eyebrow>Seu lugar no workshop</Eyebrow>
        <div className="mt-6 rounded-2xl border p-8" style={{ borderColor: 'rgba(200,169,110,0.4)', background: '#0B0B14' }}>
          <p className="text-6xl" style={{ ...cinzel, color: goldBright }}>{PRECO}</p>
          <p className="mt-2 text-white/60">à vista no Pix ou no cartão</p>
          <ul className="mx-auto mt-6 max-w-xs space-y-2 text-left text-white/75">
            {['Workshop ao vivo, 2h30', 'O seu Mapa 7 Esferas', 'Gravação por 7 dias', 'Folha de exercícios'].map(t => (
              <li key={t} className="flex gap-3"><Check className="mt-1 h-4 w-4 shrink-0" style={{ color: gold }} /> {t}</li>
            ))}
          </ul>
          <Cta className="mt-8 w-full" />
          <p className="mt-5 flex items-center justify-center gap-2 text-sm text-white/55">
            <ShieldCheck className="h-4 w-4" style={{ color: gold }} /> Garantia de 7 dias: participou, não era para você, devolvemos.
          </p>
          <p className="mt-2 text-sm text-white/40">As inscrições fecham no sábado, 19/12, às 12h.</p>
        </div>
      </section>

      {/* ──────────────────────────── FAQ ─────────────────────────────── */}
      <section className="mx-auto max-w-3xl px-5 pb-20">
        <Titulo className="text-center">Perguntas frequentes</Titulo>
        <Accordion type="single" collapsible className="mt-8">
          {FAQ.map(f => (
            <AccordionItem key={f.q} value={f.q} className="border-white/10">
              <AccordionTrigger className="text-left text-white">{f.q}</AccordionTrigger>
              <AccordionContent className="text-white/65">{f.a}</AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </section>

      {/* Barra fixa no celular: o botão nunca some da tela. */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-[#06060C]/95 p-3 backdrop-blur md:hidden">
        <a href={CHECKOUT_URL} className="flex items-center justify-center gap-2 rounded-xl py-3.5 font-bold text-[#06060C]"
          style={{ background: `linear-gradient(135deg, ${goldBright}, ${gold})` }}>
          Quero meu lugar — {PRECO} <ArrowRight className="h-5 w-5" />
        </a>
      </div>
      <div className="h-20 md:hidden" />

      <SiteFooter />
    </>
  )
}
