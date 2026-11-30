import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_ANON_KEY, SUPABASE_URL, supabaseConfigurado } from '@/lib/supabase/config';
import { PagamentoPix, type DadosPagamento } from '@/features/conectores/pagamento-pix';

export const metadata: Metadata = { title: 'Pagamento', robots: { index: false } };

async function carregar(id: string): Promise<DadosPagamento | null> {
  if (!supabaseConfigurado || !/^[0-9a-f-]{36}$/i.test(id)) return null;
  const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: false } });
  const { data } = await sb.rpc('link_pagamento', { p_id: id });
  const linha = Array.isArray(data) ? data[0] : null;
  return linha ? ({ ...linha, id } as DadosPagamento) : null;
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const dados = await carregar(id);
  if (!dados) notFound();
  return <PagamentoPix dados={dados} />;
}
