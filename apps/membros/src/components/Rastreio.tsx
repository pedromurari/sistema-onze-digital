'use client'

/**
 * Liga o rastreamento do funil (lib/rastreio.ts) no site todo: ouvintes
 * globais uma vez + page_view a cada troca de rota. Área logada de admin fica
 * de fora (é equipe, não visitante).
 */
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { iniciarRastreio, paginaVista } from '@/lib/rastreio'

const FORA = /^\/(admin|parceiras-login|api)(\/|$)/

export function Rastreio() {
  const pathname = usePathname()

  useEffect(() => {
    if (!pathname || FORA.test(pathname)) return
    iniciarRastreio()
    // O pixel carrega com afterInteractive; espera ele existir (até 2s) pra o
    // PageView sair no navegador também. Se não vier (bloqueador), segue só
    // pelo servidor.
    let tentativas = 0
    const t = setInterval(() => {
      tentativas++
      if (window.fbq || tentativas >= 10) {
        clearInterval(t)
        paginaVista()
      }
    }, 200)
    return () => clearInterval(t)
  }, [pathname])

  return null
}
