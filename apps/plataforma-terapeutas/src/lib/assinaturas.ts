'use client';

import { useQuery } from '@tanstack/react-query';
import { supabaseConfigurado } from '@/lib/supabase/config';
import { criarClienteNavegador } from '@/lib/supabase/client';

// Assinaturas moram no CRM do IDM (financeiro unificado). Estas funções são
// públicas; a de acesso confere o login da Despertaweb e só devolve a
// assinatura do próprio e-mail. Ver docs/plataforma-terapeutas/PLANO-ASSINATURAS.md
export const FUNCOES_CRM = 'https://usqiyekfmwwnvkmkdlej.supabase.co/functions/v1';

export const AREA_MEMBROS_URL = 'https://institutodespertamente.com.br/dashboard';

export type PlanoId = 'despertaweb-mensal' | 'despertaweb-anual' | 'sociedade-idm';

export type Plano = { id: PlanoId; nome: string; produto: 'despertaweb' | 'sociedade'; valor: number; meses: number; parcelas_cartao: number };

export type AcessoProduto = {
  ativa: boolean;
  plano_id: PlanoId;
  plano: string;
  acesso_ate: string | null;
  periodo_fim: string | null;
  pagina: string;
} | null;

export type Acesso = { email: string; despertaweb: AcessoProduto; sociedade: AcessoProduto };

export async function chamarCheckout<T>(corpo: Record<string, unknown>): Promise<T> {
  const r = await fetch(`${FUNCOES_CRM}/assinatura-checkout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(corpo)
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j?.erro ?? 'Não foi possível concluir agora.');
  return j as T;
}

/** O que o terapeuta logado assina (Despertaweb e Sociedade). */
export function useAcesso() {
  return useQuery({
    queryKey: ['acesso-assinatura'],
    enabled: supabaseConfigurado,
    staleTime: 60_000,
    queryFn: async (): Promise<Acesso | null> => {
      const {
        data: { session }
      } = await criarClienteNavegador().auth.getSession();
      if (!session) return null;
      const r = await fetch(`${FUNCOES_CRM}/assinatura-acesso`, { headers: { Authorization: `Bearer ${session.access_token}` } });
      if (!r.ok) return null;
      return (await r.json()) as Acesso;
    }
  });
}

export const reais = (v: number) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
