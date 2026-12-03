import { NavbarComecar } from '@/app/comecar/NavbarComecar'
import { CookieBanner } from '@/app/comecar/CookieBanner'
import { SiteFooter } from '@/components/marketing/SiteFooter'
import { CicatrizesQueCuramContent } from './CicatrizesQueCuramContent'

export const metadata = {
  // O layout raiz já acrescenta "| Instituto Despertamente" (template).
  title: 'Cicatrizes que Curam — Workshop vivencial com Jocimara Anjos',
  description:
    'Nem toda cicatriz é ferida aberta. Workshop vivencial ao vivo de 3 horas com a psicanalista Jocimara Anjos, unindo psicanálise integrativa e dinâmicas em grupo. Turma pequena, uma turma por mês.',
  alternates: { canonical: '/workshop/cicatrizes-que-curam' },
  openGraph: {
    url: '/workshop/cicatrizes-que-curam',
    type: 'website',
    title: 'Cicatrizes que Curam — com Jocimara Anjos',
    description: 'Nem toda cicatriz é ferida aberta. Um encontro ao vivo para olhar com cuidado para as marcas que a gente carrega.',
    images: ['/jocimara-anjos.jpg'],
  },
}

export default function CicatrizesQueCuramPage() {
  return (
    <div className="min-h-screen overflow-x-hidden">
      <NavbarComecar />
      <CookieBanner />
      <CicatrizesQueCuramContent />
      <SiteFooter parceira="Jocimara Anjos" />
    </div>
  )
}
