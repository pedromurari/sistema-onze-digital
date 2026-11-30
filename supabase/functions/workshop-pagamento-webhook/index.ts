/**
 * workshop-pagamento-webhook -- notificação do Mercado Pago (conta
 * institucional, MP_ACCESS_TOKEN) dos pagamentos de workshop.
 *
 * O corpo NÃO é tratado como fato: consulta o pagamento na API e só baixa
 * se estiver `approved`. Quem confere o valor e aplica a baixa é
 * `_shared/workshop-baixa.ts`, o mesmo usado pelo Pix da Efí.
 *
 * external_reference:
 *   "<uuid>"         -> ingresso (+ order bump, se marcado)
 *   "upsell:<uuid>"  -> upsell (Sala VIP)
 *
 * 30/11/2026: antes comparava com o preço de tabela da edição, o que
 * recusaria toda compra com order bump (R$ 61 ≠ R$ 37). Agora compara com o
 * valor gravado na própria inscrição. Aceita também os pagamentos antigos do
 * Checkout Pro (`workshop-registrar`), que usam o uuid puro.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { baixarWorkshop } from '../_shared/workshop-baixa.ts';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

serve(async (req) => {
  try {
    const url = new URL(req.url);
    const body = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    const tipo = url.searchParams.get('type') ?? body?.type ?? body?.topic;
    const paymentId = url.searchParams.get('data.id') ?? body?.data?.id ?? body?.id;
    if (tipo !== 'payment' || !paymentId) return new Response('ok');

    const token = Deno.env.get('MP_ACCESS_TOKEN');
    if (!token) return new Response('gateway unavailable', { status: 503 });

    const resposta = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(String(paymentId))}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!resposta.ok) return new Response('retry', { status: 502 });
    const pagamento = await resposta.json();
    if (pagamento.status !== 'approved' || !pagamento.external_reference) return new Response('ok');

    const ref = String(pagamento.external_reference);
    const ehUpsell = ref.startsWith('upsell:');
    const inscricaoId = ehUpsell ? ref.slice('upsell:'.length) : ref;
    if (!UUID.test(inscricaoId)) return new Response('ok'); // não é de workshop

    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

    // Inscrição antiga do Checkout Pro não gravava valor_centavos: cai no
    // preço da edição, como era antes.
    const { data: insc } = await db.from('workshop_inscricoes')
      .select('id, workshop_id, valor_centavos').eq('id', inscricaoId).maybeSingle();
    if (!insc) return new Response('ok');
    if (!ehUpsell && insc.valor_centavos == null) {
      const { data: ed } = await db.from('workshop_edicoes')
        .select('valor_centavos').eq('id', insc.workshop_id).maybeSingle();
      if (ed?.valor_centavos) {
        await db.from('workshop_inscricoes').update({ valor_centavos: ed.valor_centavos }).eq('id', insc.id);
      }
    }

    const res = await baixarWorkshop(db, {
      inscricaoId,
      tipo: ehUpsell ? 'upsell' : 'ingresso',
      valorPagoCentavos: Math.round(Number(pagamento.transaction_amount) * 100),
      referencia: String(pagamento.id),
      gateway: 'mercadopago',
    });
    console.log('workshop-pagamento-webhook:', inscricaoId, ehUpsell ? 'upsell' : 'ingresso', res.motivo);

    // Valor divergente não é erro de rede: responder 200 para o MP parar de
    // reenviar, e deixar o motivo no log para conferência manual.
    return new Response('ok');
  } catch (error) {
    console.error('workshop-pagamento-webhook:', error);
    return new Response('retry', { status: 500 });
  }
});
