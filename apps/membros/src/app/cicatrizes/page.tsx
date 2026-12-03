import { permanentRedirect } from 'next/navigation'

// A página do Cicatrizes que Curam mudou para /workshop/cicatrizes-que-curam
// (padrão das páginas de workshop, 02/12/2026). Os UTMs vão junto para não
// perder a origem dos anúncios que ainda apontam para cá.
// CicatrizesContent/LeadFormModal ficaram sem uso; /cicatrizes/obrigado segue no ar.
export default async function CicatrizesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const params = new URLSearchParams()
  for (const [chave, valor] of Object.entries(await searchParams)) {
    if (typeof valor === 'string') params.append(chave, valor)
    else if (Array.isArray(valor)) valor.forEach(v => params.append(chave, v))
  }
  const qs = params.toString()
  permanentRedirect(`/workshop/cicatrizes-que-curam${qs ? `?${qs}` : ''}`)
}
