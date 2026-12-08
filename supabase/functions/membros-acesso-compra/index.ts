/**
 * membros-acesso-compra -- varredor do pós-compra (08/12/2026).
 *
 * Cron a cada 5 min (migration 20261208120000): refaz liberação na área de
 * membros e e-mail de boas-vindas que falharam na hora da baixa.
 * Ver `_shared/membros-compra.ts`.
 *
 * Protegida por x-cron-key (get_equipe_11ds_cron_secret ou MEMBROS_LIBERAR_KEY).
 * Ações:
 *   varrer                   -- padrão
 *   reprocessar { id }       -- refaz uma linha (suporte)
 *   workshop    { inscricaoId } -- roda a entrega de uma inscrição JÁ paga
 *                              (o mesmo passo que a baixa chama; suporte/teste)
 *   registrar   { ... }      -- registra um acesso na mão (suporte/teste):
 *     origem, refId, email, nome, whatsapp?, produtoSlug, produtoNome,
 *     entregas?, expiraEm?, enviarEmail?, enviarWhatsapp?
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { processarAcessoCompra, registrarAcessoCompra, varrerAcessosCompra } from '../_shared/membros-compra.ts';
import { liberarMembrosWorkshop } from '../_shared/workshop-baixa.ts';

/**
 * Formação (formacao-pagamento-webhook) libera pelo caminho dos alunos
 * (membros-liberar-acesso-aluno). Se aquela chamada falhou, ninguém tentava
 * de novo: aqui, inscrição aprovada nos últimos 14 dias cujo aluno ainda
 * está sem acesso => tenta de novo, com o e-mail "Compra concluída".
 */
// deno-lint-ignore no-explicit-any
async function varrerFormacao(db: any) {
  const desde = new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString();
  const { data: insc } = await db.from('formacao_inscricoes')
    .select('email, formacao_ofertas(produto_crm)').eq('status', 'aprovado').not('pos_processado_em', 'is', null).gt('pos_processado_em', desde).limit(50);
  // Só o aluno DO PRODUTO comprado: a mesma pessoa pode ter outra matrícula
  // (Psicanálise, NPS) que o Pedro libera na mão -- essa não é daqui.
  // deno-lint-ignore no-explicit-any
  const pares = new Set((insc ?? []).map((i: any) => `${String(i.email ?? '').toLowerCase()}|${i.formacao_ofertas?.produto_crm ?? ''}`));
  const emails = [...new Set([...pares].map((p) => p.split('|')[0]).filter(Boolean))];
  if (!emails.length) return { pendentes: 0 };
  const { data: candidatos } = await db.from('alunos')
    .select('id, email, produto').in('email', emails).eq('status', 'ativo').is('acesso_membros_liberado_em', null).limit(50);
  // deno-lint-ignore no-explicit-any
  const alunos = (candidatos ?? []).filter((a: any) => pares.has(`${String(a.email).toLowerCase()}|${a.produto}`)).slice(0, 10);
  const key = Deno.env.get('MEMBROS_LIBERAR_KEY');
  let liberados = 0;
  for (const a of alunos) {
    if (!key) break;
    const r = await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/membros-liberar-acesso-aluno`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-cron-key': key, Authorization: `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}` },
      body: JSON.stringify({ alunoId: a.id, enviarEmail: true, enviarWhatsapp: true, compra: true }),
    }).catch(() => null);
    if (r?.ok) liberados++;
  }
  return { pendentes: alunos.length, liberados };
}

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { 'Content-Type': 'application/json' } });

serve(async (req) => {
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const recebida = req.headers.get('x-cron-key');
  const cron = await db.rpc('get_equipe_11ds_cron_secret').then((r: { data: unknown }) => r.data as string | null);
  const manual = Deno.env.get('MEMBROS_LIBERAR_KEY');
  if (!recebida || (recebida !== cron && recebida !== manual)) return json({ error: 'Unauthorized' }, 401);

  try {
    // deno-lint-ignore no-explicit-any
    const body: any = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    const acao = String(body?.acao ?? 'varrer');

    if (acao === 'registrar') {
      if (!body?.origem || !body?.refId || !body?.email || !body?.produtoSlug) return json({ error: 'origem, refId, email e produtoSlug são obrigatórios' }, 400);
      return json(await registrarAcessoCompra(db, {
        origem: String(body.origem), refId: String(body.refId), email: String(body.email), nome: String(body.nome ?? ''),
        whatsapp: body.whatsapp ?? null, produtoSlug: String(body.produtoSlug), produtoNome: String(body.produtoNome ?? body.produtoSlug),
        entregas: Array.isArray(body.entregas) ? body.entregas : [], expiraEm: body.expiraEm ?? null,
        enviarEmail: body.enviarEmail !== false, enviarWhatsapp: body.enviarWhatsapp !== false,
      }));
    }

    if (acao === 'workshop') {
      return json(await liberarMembrosWorkshop(db, String(body?.inscricaoId ?? '')));
    }

    if (acao === 'reprocessar') {
      const { data: row } = await db.from('membros_acessos_compra').select('*').eq('id', String(body?.id ?? '')).maybeSingle();
      if (!row) return json({ error: 'não encontrado' }, 404);
      return json(await processarAcessoCompra(db, { ...row, _reliberar: true }));
    }

    const res = await varrerAcessosCompra(db);
    const formacao = await varrerFormacao(db);
    return json({ processados: res.length, falhas: res.filter((r) => !r.ok), formacao });
  } catch (e) {
    console.error('membros-acesso-compra', e);
    return json({ error: (e as Error).message }, 500);
  }
});
