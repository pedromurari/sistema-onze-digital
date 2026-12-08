import { NavbarComecar } from '@/app/comecar/NavbarComecar'
import { CookieBanner } from '@/app/comecar/CookieBanner'
import { SiteFooter } from '@/components/marketing/SiteFooter'
import { PsicanaliseDescomplicadaContent } from './PsicanaliseDescomplicadaContent'

export const metadata = {
  // O layout raiz já acrescenta "| Instituto Despertamente" (template).
  title: 'Psicanálise Descomplicada — Curso online ao vivo com Rodrygo Murari e Jocimara Anjos',
  description:
    'IDM pelo Brasil Online: curso ao vivo de 3 horas de introdução à psicanálise integrativa com Rodrygo Murari e a psicanalista Jocimara Anjos. Domingo, 20 de dezembro, às 14h. Ingresso R$ 26.',
  alternates: { canonical: '/curso/psicanalise-descomplicada' },
  openGraph: {
    url: '/curso/psicanalise-descomplicada',
    type: 'website',
    title: 'Psicanálise Descomplicada — curso online ao vivo',
    description: 'Como a mente funciona, de onde vêm os padrões que se repetem e o que a gente evita olhar. Três horas ao vivo, ingresso R$ 26.',
    images: ['/images/rodrygo-murari.jpg'],
  },
}

export default function PsicanaliseDescomplicadaPage() {
  return (
    <div className="min-h-screen overflow-x-hidden">
      <NavbarComecar />
      <CookieBanner />
      <PsicanaliseDescomplicadaContent />
      <SiteFooter />
    </div>
  )
}
