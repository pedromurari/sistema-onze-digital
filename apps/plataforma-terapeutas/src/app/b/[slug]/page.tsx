import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigurado } from '@/lib/supabase/config';
import { PaginaBio, type DadosBio } from '@/features/bio/pagina-bio';

// Página pública do link da bio: só lê páginas publicadas (RLS).
async function carregar(slug: string): Promise<DadosBio | null> {
  if (!supabaseConfigurado) return null;
  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data } = await sb
    .from('paginas_bio')
    .select('nome, descricao, foto_url, layout, links, whatsapp, tema, subtitulo')
    .eq('slug', slug.toLowerCase())
    .eq('publicado', true)
    .maybeSingle();
  return (data as DadosBio | null) ?? null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const dados = await carregar(slug);
  if (!dados) return { title: 'Página não encontrada' };
  return {
    title: dados.nome,
    description: dados.descricao ?? undefined,
    openGraph: { title: dados.nome, description: dados.descricao ?? undefined, images: dados.foto_url ? [dados.foto_url] : undefined }
  };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const dados = await carregar(slug);
  if (!dados) notFound();
  return (
    <main className='min-h-dvh'>
      <PaginaBio dados={dados} />
    </main>
  );
}
