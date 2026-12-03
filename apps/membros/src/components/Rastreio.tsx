'use client'

/**
 * Liga o rastreamento do funil (lib/rastreio.ts) no site todo: ouvintes
 * globais uma vez + page_view a cada troca de rota. Área logada de admin fica
 * de fora (é equipe, não visitante).
 */
import { useEffect } from 'react'
import { usePathname } from 'next/navigation'
import { configurarRastreio, iniciarRastreio, paginaVista } from '@/lib/rastreio'

// Área logada (aluno e admin) e telas de login: é aluno/equipe, não lead de
// campanha — se medir, infla clique e "visitante" do funil.
const FORA = /^\/(admin|parceiras-login|api|login|register|forgot-password|reset-password|dashboard|ao-vivo|aula|certificados|cursos|despertar-sistemico|formacao|lancamento|loja|mentoria-npa|mentoria-nps|perfil|semanadodespertar-\d+)(\/|$)/

export function Rastreio() {
  const pathname = usePathname()

  useEffect(() => {
    if (!pathname || FORA.test(pathname)) return
    configurarRastreio({ ignorar: FORA })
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
