'use client'
/* Cópia do componente oficial do site (apps/membros). Link/Image trocados por <a>/<img> porque este
   funil é outro app servido no mesmo domínio: os caminhos da raiz resolvem no site do Instituto.
   Ao mudar o menu do site, copie de novo. */

import { useState, useEffect, useRef } from 'react'
import { Menu, X, ChevronDown, User } from 'lucide-react'

// Sem `href` = item anunciado mas ainda sem página (aparece apagado, com a etiqueta).
type DropdownItem = { label: string; href?: string; detalhe?: string; etiqueta?: string }
type NavItem = { label: string; href: string; dropdown?: DropdownItem[] }

// Âncoras sempre apontam pra raiz explicitamente -- antes eram "#sobre"
// etc. direto, o que só funcionava se você já estivesse na home. Clicar
// nesses itens de dentro de uma página de programa (que reusa esta mesma
// navbar) não levava a lugar nenhum, só empilhava o fragmento na URL atual.
const NAV_ITEMS: NavItem[] = [
  { label: 'Início', href: '/' },
  // "A IDM" saiu em 21/11/2026 a pedido do Pedro: o dropdown inteiro
  // (Sobre o Instituto / Nossa Metodologia / Resultados) só apontava pra
  // âncoras da própria home — menu que abre pra levar a pessoa pra um
  // pedaço da página em que ela já está é peso sem função.
  {
    label: 'Programas',
    href: '/#programas',
    dropdown: [
      // Ordem definida pelo Pedro em 23/11/2026.
      { label: 'Psicanálise Integrativa', href: '/programas/psicanalise-integrativa' },
      { label: 'Divã IDM (terapia)', href: '/programas/diva-idm' },
      { label: 'Practitioner em PNL', href: '/programas/practitioner-pnl' },
      { label: 'Mentoria NPA', href: '/programas/mentoria-npa' },
      { label: 'Mentoria NPS', href: '/programas/mentoria-nps' },
      { label: 'IDM Pelo Brasil', href: '/programas/idm-pelo-brasil' },
      { label: 'Despertar Sistêmico (Constelação Familiar)', href: '/programas/constelacao-familiar' },
      { label: 'Sociedade IDM', href: '/programas/sociedade-idm' },
      // Produto digital de numerologia (08/12/2026): funil em outra zona, mesmo domínio.
      { label: 'Mapa do Ano Pessoal 2027', detalhe: 'Numerologia', etiqueta: 'Novo', href: '/mapa-2027' },
      // Antes apontava pra /loja, que é da área de membros e jogava o
      // visitante no login.
      { label: 'Ver todos os programas', href: '/programas' },
    ],
  },
  // Cursos ao vivo (Pedro, 08/12/2026): mesmo menu do site institucional
  // (apps/membros NavbarComecar). Sai "Workshops", entra o IDM pelo Brasil Online.
  {
    label: 'Cursos ao vivo',
    href: '/curso/psicanalise-descomplicada',
    dropdown: [
      { label: 'Psicanálise Descomplicada', detalhe: 'IDM pelo Brasil Online', etiqueta: '20/12', href: '/curso/psicanalise-descomplicada' },
      { label: 'Seu Ano 2027', detalhe: 'Numerologia · IDM pelo Brasil Online', etiqueta: '19/12', href: '/workshop/seu-ano-2027' },
      { label: 'Cicatrizes que Curam', detalhe: 'Psicanálise · com Jocimara Anjos', etiqueta: '16/01', href: '/workshop/cicatrizes-que-curam' },
    ],
  },
  { label: 'Blog', href: '/blog' },
  { label: 'Contato', href: '/contato' },
]

function ItemDropdown({ item, mobile = false, aoClicar }: { item: DropdownItem; mobile?: boolean; aoClicar?: () => void }) {
  const base = mobile
    ? 'flex items-center justify-between gap-3 py-2.5 px-4 rounded-lg text-sm transition-colors'
    : 'flex items-center justify-between gap-3 px-4 py-2.5 text-sm transition-colors'
  const conteudo = (
    <>
      <span className="min-w-0">
        <span className="block">{item.label}</span>
        {item.detalhe && <span className="block text-[11px] uppercase tracking-[0.12em] text-white/35">{item.detalhe}</span>}
      </span>
      {item.etiqueta && (
        <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${item.href ? 'bg-[#FFB800] text-[#09122C]' : 'border border-white/15 text-white/45'}`}>
          {item.etiqueta}
        </span>
      )}
    </>
  )
  if (!item.href) {
    return <span className={`${base} cursor-default text-white/40`} aria-disabled="true">{conteudo}</span>
  }
  return (
    <a href={item.href} onClick={aoClicar} className={`${base} ${mobile ? 'text-white/50' : 'text-white/65'} hover:bg-white/6 hover:text-white`}>
      {conteudo}
    </a>
  )
}

function DropdownPanel({ items }: { items: DropdownItem[] }) {
  // O respiro entre o botão e o painel é PADDING deste wrapper, não margin do
  // painel. Com `mt-2` havia 8px que não pertenciam a elemento nenhum: ao
  // descer o mouse pra clicar num programa, o cursor saía da área de hover no
  // meio do caminho, o onMouseLeave disparava e o menu fechava na cara da
  // pessoa (achado do Pedro, 21/11/2026). Como padding, o vão continua
  // existindo visualmente mas faz parte da área que mantém o menu aberto.
  return (
    <div className="absolute top-full left-1/2 z-50 w-60 -translate-x-1/2 pt-2">
      <div className="rounded-xl border border-white/10 bg-[#09122C] py-1.5">
        {items.map(item => <ItemDropdown key={item.label} item={item} />)}
      </div>
    </div>
  )
}

function NavItemDesktop({ item }: { item: NavItem }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  // Fecha com um respiro de 150ms em vez de na hora: quem desce o mouse na
  // diagonal (do botão pro último item da lista) passa de raspão por fora da
  // área, e fechar instantaneamente nesse caso faz o menu "fugir" do cursor.
  const fecharTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const abrir = () => {
    if (fecharTimer.current) {
      clearTimeout(fecharTimer.current)
      fecharTimer.current = null
    }
    setOpen(true)
  }
  const fecharComDelay = () => {
    if (fecharTimer.current) clearTimeout(fecharTimer.current)
    fecharTimer.current = setTimeout(() => setOpen(false), 150)
  }

  useEffect(() => () => {
    if (fecharTimer.current) clearTimeout(fecharTimer.current)
  }, [])

  useEffect(() => {
    if (!open) return
    const handler = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [open])

  if (!item.dropdown) {
    return (
      <a href={item.href} className="text-sm font-medium text-white/60 hover:text-white transition-colors">
        {item.label}
      </a>
    )
  }

  return (
    <div
      ref={ref}
      className="relative"
      onMouseEnter={abrir}
      onMouseLeave={fecharComDelay}
    >
      <button
        className="flex items-center gap-1 text-sm font-medium text-white/60 hover:text-white transition-colors"
        onClick={() => setOpen(v => !v)}
      >
        {item.label}
        <ChevronDown className={`h-3.5 w-3.5 transition-transform duration-200 ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && <DropdownPanel items={item.dropdown} />}
    </div>
  )
}

export function NavbarComecar() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? 'hidden' : ''
    return () => { document.body.style.overflow = '' }
  }, [mobileOpen])

  return (
    <>
      <nav className="fixed top-0 inset-x-0 z-50 bg-[#09122C] border-b border-white/8 shadow-md">
        <div className="max-w-7xl mx-auto px-5 sm:px-8 lg:px-10 h-[72px] flex items-center justify-between gap-6">

          {/* Logo */}
          <a href="/" className="flex items-center gap-2.5 shrink-0 select-none">
            <img
              src="/despertamente-simbolo-branco.png"
              alt="IDM"
              width={30}
              height={30}
              className="object-contain"
            />
            <span
              style={{ fontFamily: "var(--font-cormorant), Georgia, serif" }}
              className="text-[15px] font-bold text-white"
            >
              Instituto <span className="text-[#FFB800]">Despertamente</span>
            </span>
          </a>

          {/* Desktop nav links */}
          <div className="hidden lg:flex items-center gap-7 flex-1 justify-center">
            {NAV_ITEMS.map(item => (
              <NavItemDesktop key={item.label} item={item} />
            ))}
          </div>

          {/* Desktop CTAs */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <a
              href="https://www.idmpsifranquia.com.br"
              className="text-sm font-semibold px-4 py-2 rounded-lg border border-[#FFB800]/50 text-[#FFB800] hover:bg-[#FFB800]/10 hover:border-[#FFB800] transition-all duration-200"
            >
              Seja um Franqueado
            </a>
            <a
              href="/login"
              className="flex items-center gap-1.5 text-sm font-bold px-4 py-2 rounded-lg bg-[#FFB800] text-[#09122C] hover:bg-[#FFC933] active:scale-[0.97] transition-all duration-200"
            >
              <User className="h-3.5 w-3.5" />
              Acesso Aluno
            </a>
          </div>

          {/* Hamburger */}
          <button
            className="lg:hidden p-2 text-white/60 hover:text-white transition-colors"
            onClick={() => setMobileOpen(v => !v)}
            aria-label="Menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setMobileOpen(false)}>
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
          <div
            className="absolute top-[72px] left-0 right-0 bg-[#09122C] border-b border-white/8 px-5 py-4 max-h-[calc(100vh-72px)] overflow-y-auto"
            onClick={e => e.stopPropagation()}
          >
            <div className="space-y-0.5">
              {NAV_ITEMS.map(item => (
                <div key={item.label}>
                  {item.dropdown ? (
                    <>
                      <button
                        className="w-full flex items-center justify-between py-3 px-3 rounded-xl text-[15px] font-medium text-white/60 hover:text-white hover:bg-white/5 transition-colors"
                        onClick={() => setExpanded(expanded === item.label ? null : item.label)}
                      >
                        {item.label}
                        <ChevronDown className={`h-4 w-4 transition-transform ${expanded === item.label ? 'rotate-180' : ''}`} />
                      </button>
                      {expanded === item.label && (
                        <div className="pl-3 pb-1 space-y-0.5">
                          {item.dropdown.map(sub => (
                            <ItemDropdown key={sub.label} item={sub} mobile aoClicar={() => setMobileOpen(false)} />
                          ))}
                        </div>
                      )}
                    </>
                  ) : (
                    <a
                      href={item.href}
                      className="block py-3 px-3 rounded-xl text-[15px] font-medium text-white/60 hover:text-white hover:bg-white/5 transition-colors"
                      onClick={() => setMobileOpen(false)}
                    >
                      {item.label}
                    </a>
                  )}
                </div>
              ))}
            </div>
            <div className="pt-4 mt-3 space-y-2 border-t border-white/8">
              <a
                href="/login"
                className="flex items-center justify-center gap-2 py-3.5 rounded-xl text-[15px] font-bold bg-[#FFB800] text-[#09122C] hover:bg-[#FFC933] transition-colors"
                onClick={() => setMobileOpen(false)}
              >
                <User className="h-4 w-4" />
                Acesso Aluno
              </a>
              <a
                href="https://www.idmpsifranquia.com.br"
                className="flex items-center justify-center py-3 rounded-xl text-[15px] font-semibold text-[#FFB800] border border-[#FFB800]/40 hover:bg-[#FFB800]/8 transition-colors"
                onClick={() => setMobileOpen(false)}
              >
                Seja um Franqueado
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
