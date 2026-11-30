import { NavbarComecar } from '@/app/comecar/NavbarComecar'
import { CookieBanner } from '@/app/comecar/CookieBanner'
import { SiteFooter } from '@/components/marketing/SiteFooter'
import { SeuAno2027Content } from './SeuAno2027Content'

export const metadata = {
  // O layout raiz já acrescenta "| Instituto Despertamente" (template).
  title: 'Seu Ano 2027 — Workshop online com Rodrygo Murari',
  description:
    'O seu 2027 não começa em 1º de janeiro. Workshop online ao vivo de numerologia com Rodrygo Murari: o seu Ano Pessoal, o que ele pede e os meses certos para agir. Mapa 7 Esferas incluso.',
  alternates: { canonical: '/workshop/seu-ano-2027' },
  openGraph: {
    url: '/workshop/seu-ano-2027',
    type: 'website',
    title: 'Seu Ano 2027 — com Rodrygo Murari',
    description: 'O seu 2027 não começa em 1º de janeiro. Começa no dia do seu aniversário.',
    images: ['/images/turmas/aula-sala-cheia.jpg'],
  },
}

export default function SeuAno2027Page() {
  return (
    <div className="min-h-screen overflow-x-hidden">
      <NavbarComecar />
      <CookieBanner />
      <SeuAno2027Content />
      <SiteFooter />
    </div>
  )
}
