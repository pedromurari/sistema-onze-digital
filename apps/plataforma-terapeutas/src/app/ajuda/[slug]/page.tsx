import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ARTIGOS, artigoPorSlug, IMAGEM_ARTIGO } from '@/features/ajuda/artigos';
import { PaginaArtigo } from '@/features/ajuda/paginas';
import { SITE_URL } from '@/config/site';
import { MARCA } from '@/config/marca';

export function generateStaticParams() {
  return ARTIGOS.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = artigoPorSlug(slug);
  if (!a) return { title: 'Ajuda' };
  const url = `${SITE_URL}/ajuda/${a.slug}`;
  const img = IMAGEM_ARTIGO[a.slug];
  return {
    title: a.titulo,
    description: a.resumo,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      url,
      title: a.titulo,
      description: a.resumo,
      siteName: MARCA.nome,
      locale: 'pt_BR',
      images: img ? [`${SITE_URL}${img.src}`] : undefined
    },
    twitter: { card: img ? 'summary_large_image' : 'summary', title: a.titulo, description: a.resumo }
  };
}

/** Converte a data brasileira dos artigos para ISO, para o JSON-LD. */
function iso(br: string) {
  const [d, m, a] = br.split('/');
  return `${a}-${m}-${d}`;
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const artigo = artigoPorSlug(slug);
  if (!artigo) notFound();

  const url = `${SITE_URL}/ajuda/${artigo.slug}`;
  const img = IMAGEM_ARTIGO[artigo.slug];
  const passos = artigo.secoes.flatMap((s) => s.passos ?? []);

  const jsonLd: Record<string, unknown>[] = [
    {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: artigo.titulo,
      description: artigo.resumo,
      inLanguage: 'pt-BR',
      dateModified: iso(artigo.atualizado),
      mainEntityOfPage: url,
      image: img ? `${SITE_URL}${img.src}` : undefined,
      author: { '@type': 'Organization', name: `${MARCA.nome} ${MARCA.assinatura}` },
      publisher: { '@type': 'Organization', name: `${MARCA.nome} ${MARCA.assinatura}` },
      isAccessibleForFree: true,
      citation: artigo.fontes?.map((f) => f.url)
    }
  ];

  if (passos.length >= 3) {
    jsonLd.push({
      '@context': 'https://schema.org',
      '@type': 'HowTo',
      name: artigo.titulo,
      description: artigo.resumo,
      inLanguage: 'pt-BR',
      step: passos.map((p, i) => ({ '@type': 'HowToStep', position: i + 1, text: p }))
    });
  }

  return (
    <>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <PaginaArtigo artigo={artigo} />
    </>
  );
}
