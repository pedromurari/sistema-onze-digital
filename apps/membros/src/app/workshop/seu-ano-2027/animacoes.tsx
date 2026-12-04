'use client'

/**
 * Animações da página Seu Ano 2027 (30/11/2026).
 *
 * Padrões das bibliotecas de componentes animados mais usadas em landing
 * pages (Magic UI, Aceternity UI, React Bits: border beam, spotlight,
 * number ticker, text reveal, shimmer, orbit), reescritos aqui com o
 * framer-motion que o site já usa. Nada copiado de repositório: só a ideia,
 * na paleta do design system (`fds`, dourado único).
 *
 * MOVIMENTO SEMPRE LIGADO: o globals.css e o useReducedMotion desligam
 * animação quando o sistema pede "menos movimento" -- e o PC do Pedro tem as
 * animações do Windows desligadas, então ele nunca veria nada. Mesmo critério
 * do letreiro (FaixaLetreiro): esta página é exceção pedida por ele.
 */

import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import {
  AnimatePresence,
  MotionConfig,
  animate,
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion'

/* ── Base ──────────────────────────────────────────────────────────── */

/** Liga o movimento mesmo com "reduzir movimento" no sistema. */
export function AnimacoesSempre({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="never">
      <style>{`
        .ws-anim-brilho { background: linear-gradient(100deg, #ffb800 0%, #ffe08a 40%, #fff3c4 50%, #ffe08a 60%, #ffb800 100%);
          background-size: 220% 100%; -webkit-background-clip: text; background-clip: text; color: transparent;
          animation: ws-brilho 7s ease-in-out infinite !important; animation-duration: 7s !important; animation-iteration-count: infinite !important; }
        @keyframes ws-brilho { 0%,100% { background-position: 100% 0; } 50% { background-position: 0% 0; } }
        .ws-anim-pulso { animation: ws-pulso 1.6s ease-out infinite !important; animation-duration: 1.6s !important; animation-iteration-count: infinite !important; }
        @keyframes ws-pulso { 0% { box-shadow: 0 0 0 0 rgba(229,57,53,.6); } 70% { box-shadow: 0 0 0 10px rgba(229,57,53,0); } 100% { box-shadow: 0 0 0 0 rgba(229,57,53,0); } }
      `}</style>
      {children}
    </MotionConfig>
  )
}

/** Aparece ao rolar (sobe e desfoca de leve). */
export function Reveal({ children, className = '', style, atraso = 0 }: { children: React.ReactNode; className?: string; style?: React.CSSProperties; atraso?: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-80px' as `${number}px` })
  return (
    <motion.div
      ref={ref}
      className={className}
      style={style}
      initial={{ opacity: 0, y: 18, filter: 'blur(4px)' }}
      animate={inView ? { opacity: 1, y: 0, filter: 'blur(0px)' } : {}}
      transition={{ duration: 0.7, delay: atraso, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  )
}

/** Título que entra palavra por palavra (text reveal). */
export function TituloRevelado({ texto, destaque, className = '' }: { texto: string; destaque?: string; className?: string }) {
  const palavras = texto.split(' ')
  return (
    <h1 className={className}>
      {palavras.map((p, i) => (
        <motion.span
          key={i}
          className="inline-block"
          style={{ marginRight: '0.25em' }}
          initial={{ opacity: 0, y: 40, filter: 'blur(10px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.8, delay: 0.15 + i * 0.12, ease: [0.22, 1, 0.36, 1] }}
        >
          {p}
        </motion.span>
      ))}
      {destaque && (
        <motion.span
          className="inline-block ws-anim-brilho"
          initial={{ opacity: 0, scale: 0.85, filter: 'blur(12px)' }}
          animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
          transition={{ duration: 1, delay: 0.15 + palavras.length * 0.12, ease: [0.22, 1, 0.36, 1] }}
        >
          {destaque}
        </motion.span>
      )}
    </h1>
  )
}

/** Texto dourado com brilho passando (shimmer). */
export function TextoDourado({ children }: { children: React.ReactNode }) {
  return <span className="ws-anim-brilho">{children}</span>
}

/* ── Fundo da abertura: céu de números + aurora + holofote ─────────── */

// Posições fixas (não aleatórias) para o HTML do servidor bater com o do navegador.
const NUMEROS_CEU = Array.from({ length: 12 }, (_, i) => {
  const s = (i * 9301 + 49297) % 233280
  const r = (k: number) => ((s * (k + 1) * 7919) % 1000) / 1000
  return {
    n: (i % 9) + 1,
    x: Math.round(r(1) * 96 + 2),
    y: Math.round(r(2) * 90 + 4),
    tam: 14 + Math.round(r(3) * 34),
    dur: 7 + r(4) * 9,
    atraso: r(5) * 6,
  }
})

export function CeuDeNumeros() {
  const ref = useRef<HTMLDivElement>(null)
  const mx = useMotionValue(50)
  const my = useMotionValue(30)
  const sx = useSpring(mx, { stiffness: 60, damping: 20 })
  const sy = useSpring(my, { stiffness: 60, damping: 20 })
  const holofote = useMotionTemplate`radial-gradient(520px circle at ${sx}% ${sy}%, rgba(255,184,0,0.07), transparent 70%)`

  useEffect(() => {
    const el = ref.current?.parentElement
    if (!el) return
    const mover = (e: PointerEvent) => {
      const r = el.getBoundingClientRect()
      mx.set(((e.clientX - r.left) / r.width) * 100)
      my.set(((e.clientY - r.top) / r.height) * 100)
    }
    el.addEventListener('pointermove', mover)
    return () => el.removeEventListener('pointermove', mover)
  }, [mx, my])

  return (
    <div ref={ref} aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {/* aurora */}
      <motion.div
        className="absolute rounded-full"
        style={{ width: 720, height: 720, left: '-10%', top: '-30%', background: 'radial-gradient(circle, rgba(255,184,0,0.09), transparent 65%)', filter: 'blur(20px)' }}
        animate={{ x: [0, 120, -40, 0], y: [0, 60, 120, 0], scale: [1, 1.15, 0.95, 1] }}
        transition={{ duration: 22, repeat: Infinity, ease: 'easeInOut' }}
      />
      <motion.div
        className="absolute rounded-full"
        style={{ width: 640, height: 640, right: '-12%', top: '10%', background: 'radial-gradient(circle, rgba(70,110,255,0.08), transparent 65%)', filter: 'blur(24px)' }}
        animate={{ x: [0, -100, 40, 0], y: [0, -50, 80, 0], scale: [1, 0.9, 1.1, 1] }}
        transition={{ duration: 26, repeat: Infinity, ease: 'easeInOut' }}
      />
      {/* números flutuando */}
      {NUMEROS_CEU.map((c, i) => (
        <motion.span
          key={i}
          className="absolute select-none"
          style={{ left: `${c.x}%`, top: `${c.y}%`, fontSize: c.tam, fontFamily: 'var(--fds-serif)', color: 'rgba(255,184,0,0.6)' }}
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 0.16, 0.06, 0.16, 0], y: [0, -20, -40] }}
          transition={{ duration: c.dur, delay: c.atraso, repeat: Infinity, ease: 'easeInOut' }}
        >
          {c.n}
        </motion.span>
      ))}
      {/* holofote que segue o mouse */}
      <motion.div className="absolute inset-0" style={{ background: holofote }} />
      {/* grade fina */}
      <div className="absolute inset-0" style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)', backgroundSize: '64px 64px', maskImage: 'radial-gradient(ellipse at center, black 30%, transparent 75%)' }} />
    </div>
  )
}

/* ── Borda com feixe de luz girando (border beam) ─────────────────── */

export function BordaFeixe({ children, raio = 12, className = '', style }: { children: React.ReactNode; raio?: number; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={`relative overflow-hidden ${className}`} style={{ borderRadius: raio, padding: 1, ...style }}>
      <motion.div
        aria-hidden
        className="absolute"
        style={{ inset: '-50%', background: 'conic-gradient(from 0deg, transparent 0deg, transparent 290deg, rgba(255,184,0,0.55) 340deg, rgba(255,243,196,0.7) 352deg, transparent 360deg)' }}
        animate={{ rotate: 360 }}
        transition={{ duration: 10, repeat: Infinity, ease: 'linear' }}
      />
      <div aria-hidden className="absolute inset-0" style={{ borderRadius: raio, border: '1px solid var(--fds-line)' }} />
      <div className="relative h-full" style={{ borderRadius: raio - 1, background: '#0b0d13' }}>{children}</div>
    </div>
  )
}

/* ── Botão com brilho passando ─────────────────────────────────────── */

export function BotaoBrilho({ href, children, largo = false }: { href: string; children: React.ReactNode; largo?: boolean }) {
  return (
    <motion.a
      href={href}
      className={`fds-btn fds-btn--primary relative overflow-hidden ${largo ? 'w-full' : ''}`}
      style={{ fontSize: '1rem', padding: '18px 32px', boxShadow: '0 0 0 0 rgba(255,184,0,0.4)' }}
      whileHover={{ scale: 1.02, boxShadow: '0 10px 30px rgba(255,184,0,0.22)' }}
      whileTap={{ scale: 0.98 }}
    >
      <motion.span
        aria-hidden
        className="absolute inset-y-0"
        style={{ width: '40%', background: 'linear-gradient(100deg, transparent, rgba(255,255,255,0.35), transparent)', transform: 'skewX(-20deg)' }}
        initial={{ left: '-50%' }}
        animate={{ left: ['-50%', '150%'] }}
        transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 5, ease: 'easeInOut' }}
      />
      <span className="relative inline-flex items-center gap-2">{children}</span>
    </motion.a>
  )
}

/* ── Cartão com holofote que segue o mouse (spotlight card) ───────── */

export function CartaoHolofote({ children, style, className = '' }: { children: React.ReactNode; style?: React.CSSProperties; className?: string }) {
  const x = useMotionValue(-200)
  const y = useMotionValue(-200)
  const fundo = useMotionTemplate`radial-gradient(360px circle at ${x}px ${y}px, rgba(255,184,0,0.07), transparent 70%)`
  return (
    <div
      className={`group relative overflow-hidden ${className}`}
      style={style}
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); x.set(e.clientX - r.left); y.set(e.clientY - r.top) }}
      onPointerLeave={() => { x.set(-200); y.set(-200) }}
    >
      <motion.div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: fundo }} />
      <div className="relative">{children}</div>
    </div>
  )
}

/* ── Número que conta (number ticker) ─────────────────────────────── */

export function Contador({ valor }: { valor: string }) {
  const m = /^(\D*)(\d+)(\D*)$/.exec(valor)
  const ref = useRef<HTMLSpanElement>(null)
  const inView = useInView(ref, { once: true })
  const [atual, setAtual] = useState(0)
  const alvo = m ? Number(m[2]) : 0
  const temNumero = !!m
  // Só valores primitivos nas dependências: o `m` do regex é um array novo a
  // cada render, e com ele aqui o efeito parava e recomeçava a contagem a
  // cada número atualizado -- travava em "+2" e "0 anos" (bug de 04/12/2026).
  useEffect(() => {
    if (!inView || !temNumero) return
    const c = animate(0, alvo, {
      duration: 1.8,
      ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => setAtual(Math.round(v)),
      onComplete: () => setAtual(alvo),
    })
    return () => { c.stop(); setAtual(alvo) }
  }, [inView, alvo, temNumero])
  if (!m) return <span>{valor}</span>
  return <span ref={ref}>{m[1]}{atual}{m[3]}</span>
}

/* ── Linha do roteiro que acende ao rolar ─────────────────────────── */

export function LinhaDoTempo({ itens }: {
  itens: { rotulo: string; icone: React.ComponentType<{ className?: string; style?: React.CSSProperties }>; titulo: string; subtitulo?: string; texto: string }[]
}) {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 55%'] })
  const altura = useTransform(scrollYProgress, [0, 1], ['0%', '100%'])
  return (
    <div ref={ref} className="relative mt-16" style={{ maxWidth: 920 }}>
      <div className="absolute top-2 bottom-2" style={{ left: 19, width: 2, background: 'var(--fds-line)' }} />
      <motion.div className="absolute top-2" style={{ left: 19, width: 2, height: altura, background: 'linear-gradient(180deg, #ffb800, #fff3c4)', boxShadow: '0 0 12px rgba(255,184,0,0.6)' }} />
      <div className="space-y-12">
        {itens.map(({ rotulo, icone: Icone, titulo, subtitulo, texto }, i) => {
          const pausa = rotulo === 'Pausa'
          return (
            <Reveal key={rotulo} atraso={i * 0.05}>
              <div className="relative flex gap-6 sm:gap-8" style={pausa ? { opacity: 0.65 } : undefined}>
                <motion.div
                  className="relative z-10 grid h-10 w-10 shrink-0 place-items-center rounded-full"
                  style={{ background: '#0b0d13', border: `1px solid ${pausa ? 'var(--fds-line)' : 'rgba(255,184,0,0.6)'}` }}
                  whileInView={pausa ? undefined : { boxShadow: ['0 0 0 0 rgba(255,184,0,0)', '0 0 24px 2px rgba(255,184,0,0.45)', '0 0 10px 0 rgba(255,184,0,0.25)'] }}
                  viewport={{ once: true, margin: '-35% 0px' }}
                  transition={{ duration: 1.2 }}
                >
                  <Icone className="h-4 w-4" style={{ color: pausa ? 'var(--fds-ink-3)' : 'var(--fds-accent)' }} />
                </motion.div>
                <div className="flex-1 pt-1">
                  <p className="fds-meta" style={{ color: pausa ? undefined : 'var(--fds-accent)' }}>{rotulo}</p>
                  <h3 className="fds-h3 mt-2" style={{ fontSize: '1.375rem' }}>{titulo}</h3>
                  {subtitulo && <p className="fds-body" style={{ margin: '8px 0 0', color: 'var(--fds-accent)' }}>{subtitulo}</p>}
                  <p className="fds-small mt-3" style={{ color: 'var(--fds-ink-2)', maxWidth: 720 }}>{texto}</p>
                </div>
              </div>
            </Reveal>
          )
        })}
      </div>
    </div>
  )
}

/* ── O ciclo de nove anos em órbita ───────────────────────────────── */

export function CicloOrbita({ anos }: { anos: Record<number, { titulo: string; jornada: string }> }) {
  const [ativo, setAtivo] = useState(1)
  const [parado, setParado] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { margin: '-20% 0px' })
  useEffect(() => {
    if (parado || !inView) return
    const t = setInterval(() => setAtivo((a) => (a % 9) + 1), 2600)
    return () => clearInterval(t)
  }, [parado, inView])

  const R = 42 // % do raio
  return (
    <div ref={ref} className="mt-16 grid items-center gap-12 lg:grid-cols-[1fr_1fr]">
      <div className="relative mx-auto aspect-square w-full" style={{ maxWidth: 460 }} onPointerEnter={() => setParado(true)} onPointerLeave={() => setParado(false)}>
        <motion.div
          aria-hidden
          className="absolute rounded-full"
          style={{ inset: '8%', border: '1px dashed rgba(255,184,0,0.35)' }}
          animate={{ rotate: 360 }}
          transition={{ duration: 60, repeat: Infinity, ease: 'linear' }}
        />
        <div aria-hidden className="absolute rounded-full" style={{ inset: '22%', border: '1px solid var(--fds-line)' }} />
        <div className="absolute inset-0 grid place-items-center text-center">
          <AnimatePresence mode="wait">
            <motion.div key={ativo} initial={{ opacity: 0, scale: 0.7, filter: 'blur(8px)' }} animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }} exit={{ opacity: 0, scale: 1.2, filter: 'blur(8px)' }} transition={{ duration: 0.45 }}>
              <p className="ws-anim-brilho" style={{ fontFamily: 'var(--fds-serif)', fontSize: 'clamp(4rem, 12vw, 7rem)', lineHeight: 1 }}>{ativo}</p>
              <p className="fds-meta mt-2">Ano pessoal</p>
            </motion.div>
          </AnimatePresence>
        </div>
        {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n, i) => {
          const ang = (i / 9) * Math.PI * 2 - Math.PI / 2
          const on = n === ativo
          return (
            <motion.button
              key={n}
              type="button"
              aria-label={`Ano pessoal ${n}`}
              onClick={() => setAtivo(n)}
              className="absolute grid place-items-center rounded-full"
              style={{
                left: `${50 + R * Math.cos(ang)}%`, top: `${50 + R * Math.sin(ang)}%`,
                width: 52, height: 52, marginLeft: -26, marginTop: -26,
                fontFamily: 'var(--fds-serif)', fontSize: 22, cursor: 'pointer',
              }}
              animate={{
                scale: on ? 1.18 : 1,
                backgroundColor: on ? '#ffb800' : 'rgba(11,13,19,1)',
                color: on ? '#09122c' : 'rgba(242,242,243,0.8)',
                borderColor: on ? '#ffb800' : 'rgba(255,255,255,0.14)',
                boxShadow: on ? '0 0 20px rgba(255,184,0,0.35)' : '0 0 0 rgba(0,0,0,0)',
              }}
              transition={{ type: 'spring', stiffness: 260, damping: 20 }}
              whileHover={{ scale: 1.15 }}
            >
              <span style={{ border: 'none' }}>{n}</span>
            </motion.button>
          )
        })}
      </div>
      <div style={{ minHeight: 220 }}>
        <AnimatePresence mode="wait">
          <motion.div key={ativo} initial={{ opacity: 0, x: 30 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -30 }} transition={{ duration: 0.4 }}>
            <p className="fds-eyebrow block">Ano pessoal {ativo}</p>
            <h3 className="fds-h2 mt-4" style={{ fontSize: 'clamp(2rem, 4vw, 2.75rem)' }}>{anos[ativo].titulo}</h3>
            <p className="fds-lead mt-5">{anos[ativo].jornada}</p>
          </motion.div>
        </AnimatePresence>
        <div className="mt-8 flex gap-1.5">
          {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
            <button key={n} type="button" aria-label={`Ver ano ${n}`} onClick={() => setAtivo(n)} className="h-1.5 rounded-full transition-all" style={{ width: n === ativo ? 28 : 10, background: n === ativo ? '#ffb800' : 'rgba(255,255,255,0.15)' }} />
          ))}
        </div>
        <p className="fds-small mt-6">Toque num número para ver o ano. No workshop, os nove são explicados um por um.</p>
      </div>
    </div>
  )
}

/* ── Tela de transmissão ao vivo (abertura, enquanto não há VSL) ──── */

export function TelaAoVivo() {
  const [aceso, setAceso] = useState(0)
  useEffect(() => {
    const t = setInterval(() => setAceso((a) => (a + 1) % 9), 1400)
    return () => clearInterval(t)
  }, [])
  return (
    <BordaFeixe raio={14}>
      <div
        className="relative aspect-video w-full overflow-hidden"
        style={{
          borderRadius: 13,
          background: 'radial-gradient(70% 90% at 85% 10%, rgba(255,184,0,0.16), transparent 60%), radial-gradient(60% 80% at 0% 100%, rgba(9,18,44,0.95), transparent 70%), #0b0d13',
        }}
      >
        <div className="absolute inset-x-0 top-0 z-10 flex items-center justify-between" style={{ padding: 'clamp(12px, 2.5vw, 24px)' }}>
          <span className="inline-flex items-center gap-2" style={{ background: 'rgba(229,57,53,0.14)', border: '1px solid rgba(229,57,53,0.45)', borderRadius: 999, padding: '4px 12px', fontSize: 12, fontWeight: 700, letterSpacing: '0.12em', color: '#ff8a80' }}>
            <span className="ws-anim-pulso" style={{ width: 8, height: 8, borderRadius: 999, background: '#e53935' }} /> AO VIVO
          </span>
          <span className="fds-meta">online · 12/12 · 14h</span>
        </div>

        <div className="absolute inset-0 grid items-center" style={{ gridTemplateColumns: 'minmax(0, 0.8fr) minmax(0, 1.2fr)', gap: 'clamp(12px, 3vw, 40px)', padding: 'clamp(48px, 8vw, 72px) clamp(16px, 5vw, 56px) clamp(40px, 6vw, 56px)' }}>
          <motion.div
            className="relative mx-auto w-full overflow-hidden"
            style={{ aspectRatio: '4 / 5', maxHeight: '100%', borderRadius: 12, border: '1px solid rgba(255,184,0,0.35)' }}
            initial={{ opacity: 0, scale: 0.92 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.9, delay: 0.5 }}
          >
            <Image src="/images/rodrygo-seu-ano-2027.jpg" alt="Rodrygo Murari" fill priority className="object-cover" sizes="(max-width: 1024px) 40vw, 360px" />
            <div className="absolute bottom-2 left-2 flex items-center gap-2" style={{ background: 'rgba(8,9,13,0.75)', borderRadius: 6, padding: '3px 8px' }}>
              {/* barras de áudio: quem está falando */}
              <span className="flex items-end gap-[2px]" style={{ height: 10 }}>
                {[0, 1, 2, 3].map((b) => (
                  <motion.span key={b} style={{ width: 2, background: '#ffb800', borderRadius: 1 }} animate={{ height: [3, 10, 5, 9, 3] }} transition={{ duration: 0.9, repeat: Infinity, delay: b * 0.15 }} />
                ))}
              </span>
              <span style={{ fontSize: 11, color: 'var(--fds-ink)' }}>Rodrygo Murari</span>
            </div>
          </motion.div>
          <div>
            <p className="fds-meta" style={{ color: 'var(--fds-accent)' }}>O seu ano pessoal</p>
            <p className="ws-anim-brilho" style={{ fontFamily: 'var(--fds-serif)', fontSize: 'clamp(3rem, 11vw, 7.5rem)', lineHeight: 0.95, marginTop: 6 }}>2027</p>
            <div className="mt-4 flex flex-wrap" style={{ gap: 'clamp(4px, 1vw, 8px)' }}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n, i) => (
                <motion.span
                  key={n}
                  className="grid place-items-center"
                  style={{ width: 'clamp(22px, 3.6vw, 34px)', height: 'clamp(22px, 3.6vw, 34px)', borderRadius: 999, fontSize: 'clamp(11px, 1.6vw, 14px)', fontWeight: 700, border: '1px solid var(--fds-line)' }}
                  animate={{
                    backgroundColor: i === aceso ? 'rgba(255,184,0,1)' : 'rgba(255,184,0,0)',
                    color: i === aceso ? '#09122c' : 'rgba(167,168,174,1)',
                    scale: 1,
                  }}
                  transition={{ duration: 0.3 }}
                >
                  {n}
                </motion.span>
              ))}
            </div>
            <p className="fds-small mt-4 hidden sm:block">3h ao vivo, mapa na mão, perguntas no chat.</p>
          </div>
        </div>
      </div>
    </BordaFeixe>
  )
}

/* ── O ano vira no aniversário: meses acendendo ───────────────────── */

export function ViradaNoAniversario() {
  const meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  const aniversario = 9 // outubro (índice 0)
  const ref = useRef<HTMLDivElement>(null)
  const inView = useInView(ref, { once: true, margin: '-20% 0px' })
  return (
    <div className="fds-card">
      <div ref={ref} style={{ padding: 'var(--fds-8)' }}>
        <p className="fds-eyebrow block">Exemplo</p>
        <p className="fds-h3 mt-3" style={{ fontSize: '1.375rem' }}>Aniversário em outubro</p>
        <p className="fds-small mt-2">O calendário diz 2027 desde janeiro. O seu ano pessoal, não.</p>
        <div className="mt-8 grid grid-cols-6 gap-2">
          {meses.map((m, i) => {
            const novo = i >= aniversario
            return (
              <motion.div
                key={m}
                className="relative text-center"
                style={{ borderRadius: 6, padding: '14px 0', fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em' }}
                initial={{ opacity: 0, y: 12, backgroundColor: 'rgba(255,255,255,0.03)', color: 'rgba(113,115,124,1)', border: '1px solid rgba(255,255,255,0.09)' }}
                animate={inView ? {
                  opacity: 1, y: 0,
                  backgroundColor: novo ? 'rgba(255,184,0,0.16)' : 'rgba(255,255,255,0.03)',
                  color: novo ? 'rgba(255,184,0,1)' : 'rgba(113,115,124,1)',
                  border: `1px solid ${novo ? 'rgba(255,184,0,0.55)' : 'rgba(255,255,255,0.09)'}`,
                } : {}}
                transition={{ duration: 0.4, delay: 0.15 + i * 0.12 }}
              >
                {m}
                {i === aniversario && inView && (
                  <motion.span
                    aria-hidden
                    className="absolute -top-2 left-1/2 rounded-full"
                    style={{ width: 8, height: 8, marginLeft: -4, background: '#ffb800' }}
                    animate={{ scale: [1, 1.8, 1], opacity: [1, 0.4, 1] }}
                    transition={{ duration: 1.6, repeat: Infinity, delay: 1.6 }}
                  />
                )}
              </motion.div>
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
    </div>
  )
}
