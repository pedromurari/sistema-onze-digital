/**
 * meta-compras-servidor (cron a cada 5 min)
 *
 * Manda pro Meta (API de Conversões, pixel do site 1472969447740954) TODA
 * venda paga como `Purchase`, com valor e dados do comprador (hash), mesmo
 * quando o navegador não mediu:
 *   - ingresso e upsell de workshop (workshop_inscricoes) -- Pix pago depois
 *     de fechar a aba nunca chegava ao Meta;
 *   - primeira parcela paga de matrícula (pagamentos.numero_parcela = 1) --
 *     inclusive venda fechada no WhatsApp da Helen, que o Meta nunca via.
 *
 * event_id = chave fixa (`compra-ws-<inscrição>`, `compra-ws-up-<inscrição>`,
 * `compra-mat-<parcela>`), a mesma que o checkout usa no navegador: quando os
 * dois chegam, a Meta conta uma vez só.
 *
 * Casa o comprador com o visitante do site (site_eventos) pelo WhatsApp ou
 * e-mail -> junta fbp/fbc/external_id (o que mais melhora a atribuição ao
 * anúncio) e registra de qual campanha veio (meta_compras_enviadas).
 *
 * Auth: x-cron-key = cron_segredos_internos.meta_compras.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const PIXEL_ID = '1472969447740954';
const GRAPH = 'v21.0';
// Compras de workshop antes disto já tinham ido pelo navegador com id
// aleatório; reenviar duplicaria. Matrícula não tem esse problema.
const INICIO_WORKSHOP = '2026-12-02T21:00:00Z';
const JANELA_DIAS = 6; // Meta só aceita evento com até 7 dias

async function sha256(v: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function e164(raw: string | null | undefined): string | null {
  const d = (raw ?? '').replace(/\D/g, '');
  if (d.length === 12 || d.length === 13) return d;
  if (d.length === 10 || d.length === 11) return `55${d}`;
  return null;
}

type Compra = {
  chave: string; origem: string; referencia_id: string; valor: number; produto: string;
  pago_em: string; nome?: string | null; email?: string | null; whatsapp?: string | null;
};

Deno.serve(async (req) => {
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const { data: segredo } = await admin.from('cron_segredos_internos').select('valor').eq('nome', 'meta_compras').maybeSingle();
  if (!segredo || req.headers.get('x-cron-key') !== segredo.valor) return new Response('forbidden', { status: 403 });

  const token = Deno.env.get('CURSO_META_CAPI_TOKEN') ?? '';
  if (!token) return Response.json({ ok: false, erro: 'CURSO_META_CAPI_TOKEN ausente' }, { status: 500 });

  const desde = new Date(Date.now() - JANELA_DIAS * 86400_000).toISOString();
  const desdeWs = desde > INICIO_WORKSHOP ? desde : INICIO_WORKSHOP;
  const compras: Compra[] = [];

  // Workshops
  const { data: ws } = await admin.from('workshop_inscricoes')
    .select('id, nome, email, whatsapp_normalizado, valor_centavos, pago_em, upsell_valor_centavos, upsell_pago_em, workshop_id, workshop_edicoes(titulo, slug)')
    .or(`pago_em.gte.${desdeWs},upsell_pago_em.gte.${desdeWs}`)
    .limit(500);
  for (const i of ws ?? []) {
    const ed = (i as any).workshop_edicoes ?? {};
    if (i.pago_em && i.pago_em >= desdeWs && i.valor_centavos) {
      compras.push({ chave: `compra-ws-${i.id}`, origem: 'workshop', referencia_id: i.id, valor: i.valor_centavos / 100,
        produto: ed.titulo ?? 'Workshop', pago_em: i.pago_em, nome: i.nome, email: i.email, whatsapp: i.whatsapp_normalizado });
    }
    if (i.upsell_pago_em && i.upsell_pago_em >= desdeWs && i.upsell_valor_centavos) {
      compras.push({ chave: `compra-ws-up-${i.id}`, origem: 'workshop_upsell', referencia_id: i.id, valor: i.upsell_valor_centavos / 100,
        produto: `${ed.titulo ?? 'Workshop'} (upsell)`, pago_em: i.upsell_pago_em, nome: i.nome, email: i.email, whatsapp: i.whatsapp_normalizado });
    }
  }

  // Matrículas (1ª parcela paga = venda nova)
  const { data: pg } = await admin.from('pagamentos')
    .select('id, valor, data_pagamento, updated_at, produto, alunos(nome, email, whatsapp, produto)')
    .eq('status', 'pago').eq('numero_parcela', 1)
    .gte('data_pagamento', desde.slice(0, 10))
    .limit(500);
  for (const p of pg ?? []) {
    const a = (p as any).alunos ?? {};
    if (!p.valor || Number(p.valor) <= 0) continue;
    // data_pagamento é só a data; se a baixa foi no mesmo dia usa a hora da
    // baixa, senão meio da tarde daquele dia.
    const dia = String(p.data_pagamento).slice(0, 10);
    const pagoEm = String(p.updated_at ?? '').startsWith(dia) ? p.updated_at : `${dia}T15:00:00Z`;
    compras.push({ chave: `compra-mat-${p.id}`, origem: 'matricula', referencia_id: p.id, valor: Number(p.valor),
      produto: p.produto ?? a.produto ?? 'Matrícula', pago_em: pagoEm, nome: a.nome, email: a.email, whatsapp: a.whatsapp });
  }

  if (!compras.length) return Response.json({ ok: true, enviados: 0 });

  const { data: jaFeitas } = await admin.from('meta_compras_enviadas').select('chave').in('chave', compras.map((c) => c.chave));
  const feitas = new Set((jaFeitas ?? []).map((x) => x.chave));
  const pendentes = compras.filter((c) => !feitas.has(c.chave)).slice(0, 50);
  if (!pendentes.length) return Response.json({ ok: true, enviados: 0 });

  const eventos: Record<string, unknown>[] = [];
  const registros: Record<string, unknown>[] = [];
  const limiteTempo = Date.now() / 1000 - 7 * 86400 + 600;

  for (const c of pendentes) {
    const tel = e164(c.whatsapp);
    const email = c.email?.trim().toLowerCase() || null;

    // Visitante do site com esse contato (último evento com fbp/fbc).
    let vis: any = null;
    if (tel || email) {
      const filtros = [tel ? `contato_whatsapp.eq.${tel}` : null, email ? `contato_email.eq.${email}` : null].filter(Boolean).join(',');
      const { data: v } = await admin.from('site_eventos')
        .select('visitante_id, fbp, fbc, utm_campaign, utm_content, evento, host, pagina, criado_em')
        .or(filtros).order('criado_em', { ascending: false }).limit(1);
      vis = v?.[0] ?? null;
    }
    // Se achou o visitante, pega o fbp/fbc mais recente dele (pode estar em outro evento).
    if (vis && (!vis.fbp || !vis.fbc)) {
      const { data: v2 } = await admin.from('site_eventos').select('fbp, fbc')
        .eq('visitante_id', vis.visitante_id).or('fbp.not.is.null,fbc.not.is.null')
        .order('criado_em', { ascending: false }).limit(1);
      if (v2?.[0]) { vis.fbp = vis.fbp ?? v2[0].fbp; vis.fbc = vis.fbc ?? v2[0].fbc; }
    }

    const doSite = c.origem.startsWith('workshop') || !!vis;
    const user_data: Record<string, unknown> = { country: [await sha256('br')] };
    if (email && email.includes('@')) user_data.em = [await sha256(email)];
    if (tel) user_data.ph = [await sha256(tel)];
    const partes = (c.nome ?? '').trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (partes[0]) user_data.fn = [await sha256(partes[0])];
    if (partes.length > 1) user_data.ln = [await sha256(partes[partes.length - 1])];
    if (vis?.visitante_id) user_data.external_id = [await sha256(vis.visitante_id)];
    if (vis?.fbp) user_data.fbp = vis.fbp;
    if (vis?.fbc) user_data.fbc = vis.fbc;

    const t = Math.floor(new Date(c.pago_em).getTime() / 1000);
    const eventTime = Math.max(Math.min(t || Date.now() / 1000, Date.now() / 1000), limiteTempo);
    const ev: Record<string, unknown> = {
      event_name: 'Purchase',
      event_time: Math.floor(eventTime),
      event_id: c.chave,
      action_source: doSite ? 'website' : 'system_generated',
      user_data,
      custom_data: { value: c.valor, currency: 'BRL', content_name: c.produto, content_type: 'product', order_id: c.referencia_id },
    };
    if (doSite) ev.event_source_url = vis ? `https://${vis.host ?? 'institutodespertamente.com.br'}${vis.pagina}` : 'https://sistema.institutodespertamente.com.br/workshop';
    eventos.push(ev);
    registros.push({
      chave: c.chave, origem: c.origem, referencia_id: c.referencia_id, valor: c.valor, produto: c.produto,
      action_source: ev.action_source, visitante_id: vis?.visitante_id ?? null,
      utm_campaign: vis?.utm_campaign ?? null, utm_content: vis?.utm_content ?? null,
    });
  }

  let ok = false; let resposta = '';
  try {
    const r = await fetch(`https://graph.facebook.com/${GRAPH}/${PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ data: eventos }),
      signal: AbortSignal.timeout(15000),
    });
    ok = r.ok; resposta = (await r.text()).slice(0, 500);
    if (!ok) console.error('meta-compras-servidor: Meta recusou', r.status, resposta);
  } catch (e) { resposta = (e as Error).message; console.error('meta-compras-servidor:', resposta); }

  // Só grava como enviado se o Meta aceitou; senão tenta de novo no próximo ciclo.
  if (ok) {
    await admin.from('meta_compras_enviadas').insert(registros.map((r) => ({ ...r, ok, resposta })));
  }
  return Response.json({ ok, enviados: ok ? eventos.length : 0, resposta });
});
