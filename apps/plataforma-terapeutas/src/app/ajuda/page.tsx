import type { Metadata } from 'next';
import { IndiceAjuda } from '@/features/ajuda/paginas';
import { ARTIGOS } from '@/features/ajuda/artigos';
import { SITE_URL } from '@/config/site';
import { MARCA } from '@/config/marca';

const DESCRICAO =
  'Guias de uso da plataforma e o que a lei pede de quem atende: carnê-leão, nota fiscal, Receita Saúde, abrir CNPJ, LGPD, prontuário e contrato terapêutico. Com as fontes oficiais.';

export const metadata: Metadata = {
  title: 'Central de ajuda',
  description: DESCRICAO,
  alternates: { canonical: `${SITE_URL}/ajuda` },
  openGraph: { type: 'website', url: `${SITE_URL}/ajuda`, title: `Central de ajuda — ${MARCA.nome}`, description: DESCRICAO, siteName: MARCA.nome, locale: 'pt_BR' }
};

export default function Page() {
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: `Central de ajuda — ${MARCA.nome}`,
    description: DESCRICAO,
    inLanguage: 'pt-BR',
    url: `${SITE_URL}/ajuda`,
    hasPart: ARTIGOS.map((a) => ({ '@type': 'Article', headline: a.titulo, description: a.resumo, url: `${SITE_URL}/ajuda/${a.slug}` }))
  };
  return (
    <>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <IndiceAjuda />
    </>
  );
}
