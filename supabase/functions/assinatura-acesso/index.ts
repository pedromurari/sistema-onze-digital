/**
 * assinatura-acesso -- a Despertaweb pergunta "esta pessoa assina o quê, até
 * quando?" (02/12/2026).
 *
 * Sem segredo compartilhado: o chamador manda o token de login DA PRÓPRIA
 * pessoa na Despertaweb (Authorization: Bearer). Esta função confere esse
 * token no Auth da Despertaweb (projeto svhherbceqsccikhyqmq, com a chave
 * pública dele) e usa o e-mail que o Auth devolver -- nunca um e-mail
 * mandado no corpo. Então cada pessoa só consegue ver a própria assinatura.
 *
 * Resposta: { despertaweb: {...} | null, sociedade: {...} | null }
 * Acesso vale enquanto acesso_ate > agora (já inclui os 5 dias de carência).
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const DESPERTAWEB_URL = 'https://svhherbceqsccikhyqmq.supabase.co';
// Chave pública (anon) da Despertaweb: a mesma que vai no navegador.
const DESPERTAWEB_ANON =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InN2aGhlcmJjZXFzY2Npa2h5cW1xIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTUxNDA1NTAsImV4cCI6MjA3MDcxNjU1MH0.1Wc2p9L76N6wNFmAfSnIn0YJKlKV6qgTpDL1hgVm8co';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const auth = req.headers.get('authorization') ?? '';
  if (!/^Bearer\s+\S+/.test(auth)) return json({ erro: 'sem login' }, 401);

  const u = await fetch(`${DESPERTAWEB_URL}/auth/v1/user`, {
    headers: { Authorization: auth, apikey: DESPERTAWEB_ANON },
    signal: AbortSignal.timeout(10_000),
  });
  if (!u.ok) return json({ erro: 'login inválido' }, 401);
  const usuario = await u.json();
  const email = String(usuario?.email ?? '').toLowerCase();
  if (!email) return json({ erro: 'login sem e-mail' }, 401);

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data } = await db
    .from('assinaturas')
    .select('status, acesso_ate, periodo_fim, token_publico, plano_id, assinatura_planos(nome, produto, meses)')
    .eq('email', email)
    .in('status', ['ativa', 'inadimplente', 'pendente'])
    .order('acesso_ate', { ascending: false, nullsFirst: false });

  const agora = Date.now();
  // deno-lint-ignore no-explicit-any
  const melhor = (produto: string) => {
    // deno-lint-ignore no-explicit-any
    const lista = (data ?? []).filter((a: any) => a.assinatura_planos?.produto === produto);
    // deno-lint-ignore no-explicit-any
    const ativa = lista.find((a: any) => a.acesso_ate && new Date(a.acesso_ate).getTime() > agora);
    const a = ativa ?? lista[0];
    if (!a) return null;
    return {
      ativa: Boolean(ativa),
      plano_id: a.plano_id,
      plano: a.assinatura_planos?.nome,
      acesso_ate: a.acesso_ate,
      periodo_fim: a.periodo_fim,
      pagina: a.token_publico,
    };
  };

  return json({ email, despertaweb: melhor('despertaweb'), sociedade: melhor('sociedade') });
});
