import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ARTIGOS, artigoPorSlug } from '@/features/ajuda/artigos';
import { PaginaArtigo } from '@/features/ajuda/paginas';

export function generateStaticParams() {
  return ARTIGOS.map((a) => ({ slug: a.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const a = artigoPorSlug(slug);
  return { title: a ? a.titulo : 'Ajuda', description: a?.resumo };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const artigo = artigoPorSlug(slug);
  if (!artigo) notFound();
  return <PaginaArtigo artigo={artigo} />;
}
