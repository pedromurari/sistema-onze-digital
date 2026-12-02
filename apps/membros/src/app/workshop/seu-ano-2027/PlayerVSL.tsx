'use client'

/**
 * Player de VSL sem controles: não dá pra pausar, avançar nem voltar.
 *
 * O navegador só deixa autoplay se o vídeo estiver mudo. Então ele começa
 * mudo, em loop, com um aviso por cima; no clique, volta pro zero e toca
 * com som até o fim. Depois disso, clicar no vídeo não faz nada.
 */
import { useEffect, useRef, useState } from 'react'

export function PlayerVSL({ src, poster }: { src: string; poster: string }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [comSom, setComSom] = useState(false)
  const [terminou, setTerminou] = useState(false)

  useEffect(() => {
    const v = ref.current
    if (!v) return
    v.muted = true
    v.play().catch(() => {})
  }, [])

  function ativarSom() {
    const v = ref.current
    if (!v) return
    v.loop = false
    v.currentTime = 0
    v.muted = false
    setComSom(true)
    setTerminou(false)
    v.play().catch(() => {})
  }

  // Se o navegador pausar (troca de aba etc.), retoma de onde parou, sem deixar voltar.
  function aoPausar() {
    const v = ref.current
    if (!v || !comSom || v.ended) return
    if (document.visibilityState === 'visible') v.play().catch(() => {})
  }

  useEffect(() => {
    function aoVoltarPraAba() {
      const v = ref.current
      if (v && comSom && !v.ended && v.paused && document.visibilityState === 'visible') v.play().catch(() => {})
    }
    document.addEventListener('visibilitychange', aoVoltarPraAba)
    return () => document.removeEventListener('visibilitychange', aoVoltarPraAba)
  }, [comSom])

  return (
    <div className="relative" onContextMenu={(e) => e.preventDefault()}>
      <video
        ref={ref}
        src={src}
        poster={poster}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        disablePictureInPicture
        controlsList="nodownload noplaybackrate noremoteplayback nofullscreen"
        onPause={aoPausar}
        onEnded={() => setTerminou(true)}
        className="pointer-events-none aspect-video w-full bg-black"
      />

      {!comSom && (
        <button
          type="button"
          onClick={ativarSom}
          className="absolute inset-0 flex items-center justify-center bg-black/35"
          aria-label="Assistir com som"
        >
          <span
            className="flex flex-col items-center gap-2 rounded-2xl px-6 py-5 text-center shadow-xl"
            style={{ background: '#ffb800', color: '#08090d' }}
          >
            <span className="text-sm font-semibold uppercase tracking-wider">O seu vídeo já começou</span>
            <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M11 5 6 9H2v6h4l5 4V5z" />
              <path d="m23 9-6 6" />
              <path d="m17 9 6 6" />
            </svg>
            <span className="text-base font-bold">Clique para ouvir</span>
          </span>
        </button>
      )}

      {terminou && (
        <button
          type="button"
          onClick={ativarSom}
          className="absolute inset-0 flex items-center justify-center bg-black/50 text-sm font-semibold text-white"
        >
          Assistir de novo
        </button>
      )}
    </div>
  )
}
