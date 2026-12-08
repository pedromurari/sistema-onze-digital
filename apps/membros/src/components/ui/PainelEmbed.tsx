'use client'

import { useEffect, useRef, useState } from 'react'

// Painel do produto (ex.: Mapa 2027) dentro da área de membros. A URL vem do
// servidor (tabela `entregas`, gravada na baixa do pedido) -- nunca do
// navegador -- então o plano mostrado é o que a pessoa comprou.
// Mesmo domínio (/mapa-2027 é rewrite deste app), então dá para medir a altura
// do conteúdo e deixar o iframe sem rolagem própria, como se fosse a página.
export function PainelEmbed({ src, titulo }: { src: string; titulo: string }) {
  const ref = useRef<HTMLIFrameElement>(null)
  const [altura, setAltura] = useState(900)

  useEffect(() => {
    const iframe = ref.current
    if (!iframe) return
    let obs: ResizeObserver | null = null
    const medir = () => {
      try {
        const doc = iframe.contentWindow?.document
        if (!doc?.documentElement) return
        setAltura(Math.max(600, doc.documentElement.scrollHeight))
        if (!obs) {
          obs = new ResizeObserver(() => setAltura(Math.max(600, doc.documentElement.scrollHeight)))
          obs.observe(doc.documentElement)
        }
      } catch {
        // outro domínio: fica com a altura fixa e rolagem interna
      }
    }
    iframe.addEventListener('load', medir)
    return () => {
      iframe.removeEventListener('load', medir)
      obs?.disconnect()
    }
  }, [src])

  return (
    <iframe
      ref={ref}
      src={src}
      title={titulo}
      className="w-full rounded-2xl border border-white/[0.08] bg-[#141018]"
      style={{ height: altura }}
      loading="eager"
    />
  )
}
