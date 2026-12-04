import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigurado } from '@/lib/supabase/config';
import { Agendar, type DadosAgenda } from '@/features/agendar/agendar';

// Página pública do link de agendamento. Horários livres vêm da função do
// banco (agenda_publica), que já tira os horários ocupados.
export const dynamic = 'force-dynamic';

async function carregar(slug: string): Promise<DadosAgenda | null> {
  if (!supabaseConfigurado) return null;
  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data } = await sb.rpc('agenda_publica', { p_slug: slug.toLowerCase() });
  const linha = Array.isArray(data) ? data[0] : null;
  return linha ? ({ ...linha, slug: slug.toLowerCase() } as DadosAgenda) : null;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const d = await carregar(slug);
  return { title: d ? `Agendar com ${d.nome}` : 'Agenda indisponível' };
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const dados = await carregar(slug);
  if (!dados) notFound();
  return <Agendar dados={dados} />;
}
