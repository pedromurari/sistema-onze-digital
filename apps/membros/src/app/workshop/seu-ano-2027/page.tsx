import { Cinzel } from 'next/font/google'
import { CookieBanner } from '@/app/comecar/CookieBanner'
import { SeuAno2027Content } from './SeuAno2027Content'

const cinzel = Cinzel({ subsets: ['latin'], weight: ['400', '500', '600'], display: 'swap', variable: '--font-cinzel' })

export const metadata = {
  // O layout raiz já acrescenta "| Instituto Despertamente" (template).
  title: 'Seu Ano 2027 — Workshop online com Rodrygo Murari',
  description:
    'O seu 2027 não começa em 1º de janeiro. Workshop online ao vivo de numerologia com Rodrygo Murari: o seu Ano Pessoal, o que ele pede e os meses certos para agir. Mapa 7 Esferas incluso.',
  openGraph: {
    title: 'Seu Ano 2027 — com Rodrygo Murari',
    description: 'O seu 2027 não começa em 1º de janeiro. Começa no dia do seu aniversário.',
    images: ['/images/turmas/turma-certificados.jpg'],
  },
}

export default function SeuAno2027Page() {
  return (
    <div className={`${cinzel.variable} min-h-screen bg-[#06060C] text-[#E6DFD2] overflow-x-hidden`}>
      <CookieBanner />
      <SeuAno2027Content />
    </div>
  )
}
