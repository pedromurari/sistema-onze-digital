/**
 * mapa2027-checkout -- checkout próprio do "Mapa do Ano Mestre 2027" BR (07/12/2026).
 *
 * Página: mapa.seunumerologo.com.br/2027/br/ (app em agencia-11ds/produtos/numerologia-2027/app-br).
 * Pix na Efí (mesmo helper do workshop) e cartão no Mercado Pago institucional.
 *
 * Ações (campo `acao`, ou ?acao= na URL para o webhook do MP e o cron):
 *   config  -- preços e chave pública do MP (o preço vale SEMPRE o daqui, nunca o do navegador)
 *   pagar   -- plano (e|c|p) + bumps; cria o pedido e cobra
 *   upsell  -- produto extra para quem já pagou (pai_id); sem pedir dados de novo
 *   status  -- a tela consulta enquanto espera; consulta Efí/MP direto e dá baixa
 *   varrer  -- cron: confere Pix/cartões pendentes das últimas 48h (não depende de webhook)
 *   mp      -- notificação do Mercado Pago (o corpo nunca é fato: consulta a API)
 *   entrar  -- acesso ao painel só com o e-mail (09/12/2026): devolve os pedidos
 *              PAGOS desse e-mail (plano + bumps + upsells), com limite por IP
 *
 * Travas: nunca dois Pix vivos por pedido (txid fixo `mb` + uuid, PUT idempotente);
 * baixa só com valor igual ao gravado; UPDATE com filtro de status (corrida não paga 2x);
 * quem ganha a baixa grava em `pagamentos` e manda o e-mail de acesso, uma vez só.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { consultarCobrancaPix, criarCobrancaPix, removerCobrancaPix, type AmbienteEfi } from '../_shared/efi-pix.ts';
import { linkPrimeiroAcesso, paginaProduto, registrarAcessoCompra } from '../_shared/membros-compra.ts';

const SITE = 'https://mapa.seunumerologo.com.br/2027/br';
// Versão com a marca do Instituto (institutodespertamente.com.br/mapa-2027): o front manda utm._site = 'idm'.
const SITE_IDM = 'https://institutodespertamente.com.br/mapa-2027';
const ehIdm = (p: Pedido) => p?.utm?._site === 'idm';
const siteDe = (p: Pedido) => (ehIdm(p) ? SITE_IDM : SITE);
const AMB: AmbienteEfi = Deno.env.get('MAPA2027_EFI_AMBIENTE') === 'homolog' ? 'homolog' : 'producao';
// 11/12/2026 (Pedro): era 24h. Produto de impulso de R$ 44 nao precisa de codigo valido um
// dia inteiro -- so cria chance de a pessoa voltar num Pix velho. 15 min: curto pra expirar
// antes de ela sumir, e folgado pra quem esta no app do banco agora (senha, biometria,
// conferir, confirmar). Vencido, a tela avisa e gera outro sozinha.
const PIX_VALIDADE_S = 15 * 60;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...cors, 'Content-Type': 'application/json' } });
const texto = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
async function sha256(t: string) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
const ipDe = (req: Request) => req.headers.get('cf-connecting-ip') || req.headers.get('x-real-ip') ||
  req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'sem-ip';
const uuidOk = (v: unknown): v is string => typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v);

// ── Catálogo (centavos) ─────────────────────────────────────────────────
const PLANOS: Record<string, { nome: string; c: number }> = {
  e: { nome: 'Mapa 2027 Revelação', c: 1900 },
  c: { nome: 'Mapa 2027 Calendário de Ouro', c: 2900 }, // 10/12/2026: era 3900
  p: { nome: 'Mapa 2027 Mestre 11', c: 4400 }, // 10/12/2026: era 4700
};
const BUMPS: Record<string, { nome: string; c: number; naoCom?: string }> = {
  planner: { nome: 'Planner 2027 para imprimir', c: 990 },
  casal: { nome: 'Mapa do Casal 2027', c: 1490, naoCom: 'p' },
};
const UPSELLS: Record<string, { nome: string; c: number }> = {
  prosperidad: { nome: 'Mapa da Prosperidade 2027', c: 3700 },
  dinero: { nome: 'Seu Número do Dinheiro 2027', c: 1700 },
  'mapa-de-vida': { nome: 'Mapa das 7 Esferas', c: 4700 },
  'mapa-de-vida-esencial': { nome: '3 Esferas Essenciais', c: 2700 },
  pareja: { nome: 'Mapa do Casal 2027', c: 1490 },
};
const nomeProduto = (p: string) => PLANOS[p]?.nome ?? UPSELLS[p]?.nome ?? p;

// deno-lint-ignore no-explicit-any
type Db = any;
// deno-lint-ignore no-explicit-any
type Pedido = any;

const STATUS_MP: Record<string, 'pago' | 'pendente' | 'recusado'> = {
  approved: 'pago', pending: 'pendente', in_process: 'pendente', authorized: 'pendente', rejected: 'recusado', cancelled: 'recusado',
};

// ── Links de acesso ─────────────────────────────────────────────────────
function params(p: Pedido, extra: Record<string, string> = {}) {
  const q = new URLSearchParams();
  if (p.nome) q.set('n', String(p.nome).split(/\s+/)[0]);
  if (p.dia && p.mes) q.set('d', `${String(p.dia).padStart(2, '0')}-${String(p.mes).padStart(2, '0')}`);
  if (p.ano) q.set('y', String(p.ano));
  q.set('pedido', p.pai_id ?? p.id);
  for (const [k, v] of Object.entries(extra)) q.set(k, v);
  return q.toString();
}
const ROTA: Record<string, string> = {
  prosperidad: 'prosperidade/acesso', dinero: 'numero-do-dinheiro/acesso', 'mapa-de-vida': 'mapa-de-vida/acesso',
  'mapa-de-vida-esencial': 'mapa-de-vida-essencial/acesso', pareja: 'casal/acesso', planner: 'planner/acesso', casal: 'casal/acesso',
};
// Produto na área de membros (institutodespertamente.com.br) de cada item.
// Um produto por plano, bump e upsell (pedido do Pedro, 08/12/2026); o casal
// do bump e o do upsell são o mesmo produto. Criados na migration
// apps/membros/supabase/migrations/20261208130000_mapa_2027_produtos.sql.
const MEMBROS_SLUG: Record<string, string> = {
  e: 'mapa-2027-revelacao', c: 'mapa-2027-calendario-de-ouro', p: 'mapa-2027-mestre-11',
  planner: 'mapa-2027-planner', casal: 'mapa-2027-casal', pareja: 'mapa-2027-casal',
  prosperidad: 'mapa-2027-prosperidade', dinero: 'mapa-2027-numero-do-dinheiro',
  'mapa-de-vida': 'mapa-2027-7-esferas', 'mapa-de-vida-esencial': 'mapa-2027-3-esferas',
};
// O painel do produto na área de membros sempre usa a versão do Instituto
// (mesmo domínio, embutível), e o plano (t) vem daqui, do pedido pago.
function links(p: Pedido, site = siteDe(p)): { chave: string; nome: string; url: string }[] {
  const out: { chave: string; nome: string; url: string }[] = [];
  if (PLANOS[p.produto]) {
    out.push({ chave: p.produto, nome: PLANOS[p.produto].nome, url: `${site}/mapa/?${params(p, { t: p.produto })}` });
    for (const b of p.bumps ?? []) if (BUMPS[b]) out.push({ chave: b, nome: BUMPS[b].nome, url: `${site}/${ROTA[b]}/?${params(p)}` });
  } else if (UPSELLS[p.produto]) {
    out.push({ chave: p.produto, nome: UPSELLS[p.produto].nome, url: `${site}/${ROTA[p.produto]}/?${params(p)}` });
  }
  return out;
}

// ── E-mail de acesso ────────────────────────────────────────────────────
async function enviarAcesso(db: Db, p: Pedido) {
  const { data: cfg } = await db.from('email_config').select('api_key, from_email').eq('ativo', true).eq('provider', 'resend').limit(1).maybeSingle();
  const key = Deno.env.get('RESEND_API_KEY') ?? cfg?.api_key;
  const from = Deno.env.get('EMAIL_FROM') ?? cfg?.from_email;
  if (!key || !from) throw new Error('resend sem configuração');
  const primeiro = String(p.nome).split(/\s+/)[0];
  const lista = links(p);
  // Botão principal: primeiro acesso (criar senha) e dali direto para o produto.
  const acesso = await linkPrimeiroAcesso(p.email, paginaProduto(MEMBROS_SLUG[lista[0]?.chave] ?? 'mapa-2027-revelacao'));
  const itens = lista.map((l) => `<li style="margin:6px 0">${l.nome}</li>`).join('');
  const rapido = lista.map((l) => `<a href="${l.url}" style="color:#bdb3a6">${l.nome}</a>`).join(' · ');
  const html = `<div style="font-family:Georgia,serif;background:#141018;color:#f1e9dc;padding:28px;max-width:560px;margin:auto;border-radius:12px">
<p style="color:#c9a45c;letter-spacing:.2em;font-size:12px;text-transform:uppercase">${ehIdm(p) ? 'Instituto Despertamente · Mapa 2027' : 'Ano Mestre 2027'}</p>
<h1 style="font-weight:normal;font-size:26px;margin:12px 0">${primeiro}, seu pagamento foi confirmado ✦</h1>
<p style="line-height:1.6">Já está liberado no seu painel:</p>
<ul style="line-height:1.6;padding-left:18px">${itens}</ul>
<p style="line-height:1.6">Para entrar não precisa de senha: abra o painel e digite só este e-mail, <b>${p.email}</b>.</p>
<p style="margin:20px 0"><a href="${SITE_IDM}/acesso/" style="display:inline-block;background:#c9a45c;color:#141018;padding:14px 24px;border-radius:999px;text-decoration:none;font-weight:bold">Entrar no meu painel</a></p>
<p style="line-height:1.6;font-size:13px;color:#bdb3a6">Atalhos: ${rapido}<br>O material também fica na área de membros do Instituto: <a href="${acesso}" style="color:#bdb3a6">criar senha e acessar</a>.</p>
<p style="line-height:1.6;font-size:14px;color:#bdb3a6">Valor: R$ ${(p.valor_centavos / 100).toFixed(2).replace('.', ',')} · Pedido ${String(p.id).slice(0, 8)}<br>Garantia de 7 dias: se não fizer sentido pra você, é só responder este e-mail pedindo o reembolso.</p>
<p style="font-size:12px;color:#8d8476">Instituto Despertamente · Método NPS · Rodrygo Murari</p></div>`;
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', 'Idempotency-Key': `mapa2027-${p.id}` },
    body: JSON.stringify({ from: `${ehIdm(p) ? 'Instituto Despertamente' : 'Rodrygo Murari · Ano Mestre 2027'} <${from}>`, to: [p.email], subject: `Compra concluída: ${primeiro}, seu acesso ao ${nomeProduto(p.produto)}`, html }),
  });
  if (!r.ok) throw new Error(`resend ${r.status} ${await r.text()}`);
  await db.from('mapa2027_pedidos').update({ email_enviado_em: new Date().toISOString() }).eq('id', p.id);
}

// ── Baixa (um lugar só) ─────────────────────────────────────────────────
async function baixar(db: Db, pedidoId: string, valorPagoCentavos: number, referencia: string, gateway: 'efi' | 'mercadopago') {
  const { data: p } = await db.from('mapa2027_pedidos').select('*').eq('id', pedidoId).maybeSingle();
  if (!p) return 'pedido não encontrado';
  if (p.status === 'pago') return 'já pago';
  if (Math.abs(valorPagoCentavos - Number(p.valor_centavos)) > 1) return `valor divergente ${valorPagoCentavos} x ${p.valor_centavos}`;
  const agora = new Date().toISOString();
  const { data: up } = await db.from('mapa2027_pedidos')
    .update({ status: 'pago', pago_em: agora, atualizado_em: agora, ...(gateway === 'mercadopago' ? { mp_payment_id: referencia } : {}) })
    .eq('id', p.id).neq('status', 'pago').select('*');
  if (!up?.length) return 'outra chamada baixou primeiro';
  const pago = up[0];
  const hoje = agora.slice(0, 10);
  const { error } = await db.from('pagamentos').insert({
    produto: 'ano-maestro-2027-br', valor: pago.valor_centavos / 100, status: 'pago', numero_parcela: 1,
    mes_referencia: `${hoje.slice(0, 8)}01`, data_vencimento: hoje, data_pagamento: hoje,
    forma_pagamento: pago.metodo, conta_recebimento: gateway === 'efi' ? 'efi' : 'mercado_pago', categoria_contabil: 'receita_curso',
    ...(gateway === 'mercadopago' ? { mp_payment_id: referencia } : {}),
    observacoes: `Mapa 2027 BR · ${nomeProduto(pago.produto)}${pago.bumps?.length ? ' + ' + pago.bumps.join('+') : ''} · pedido ${pago.id} · ${pago.email}`,
  });
  if (error) console.error('mapa2027 pagamentos insert', error.message);
  if (!pago.pai_id) await registrarCrm(db, pago, agora);
  // Área de membros: conta com o e-mail da compra + produto do Mapa 2027, para
  // sempre, com os links do material guardados lá. O e-mail de boas-vindas é o
  // próprio e-mail de acesso abaixo (leva o link de criar senha), então aqui só
  // libera e avisa no WhatsApp.
  await liberarMembros(db, pago);
  try { await enviarAcesso(db, pago); } catch (e) { console.error('mapa2027 email', (e as Error).message); }
  // Pagou no cartão com Pix vivo: derruba o Pix.
  if (gateway === 'mercadopago' && pago.efi_txid) await removerCobrancaPix(AMB, pago.efi_txid);
  return 'baixa';
}

// Base de compradores no CRM (09/12/2026): o comprador do plano entra em
// seu_numerologo_leads (aparece em leads_unificados como "comprou"). Upsell
// (linha filha) não repete; mesmo e-mail + produto atualiza a linha existente.
async function registrarCrm(db: Db, p: Pedido, agora: string) {
  try {
    const PRODUTO = 'Mapa do Ano Pessoal 2027';
    const u = p.utm ?? {};
    const dd = String(p.dia ?? '').padStart(2, '0'), mm = String(p.mes ?? '').padStart(2, '0');
    const dados = {
      produto: PRODUTO, nome: p.nome, email: String(p.email).trim().toLowerCase(), whatsapp: p.whatsapp ?? null,
      data_nascimento: `${dd}/${mm}${p.ano ? '/' + p.ano : ''}`, status: 'comprou', comprou_at: agora, pago_at: agora,
      link_mapa: `${SITE_IDM}/mapa/?pedido=${p.id}`,
      utm_source: u.utm_source ?? null, utm_medium: u.utm_medium ?? null, utm_campaign: u.utm_campaign ?? null,
      utm_content: u.utm_content ?? null, utm_term: u.utm_term ?? null,
    };
    // 11/12/2026: era .eq('produto', PRODUTO) tambem, como se a chave fosse e-mail + produto.
    // A tabela tem UNIQUE(email) -- uma linha por pessoa, o produto e o ultimo dela. Quem ja era
    // lead de outro produto (Seu Numerologo, por exemplo) batia na constraint e NUNCA entrava
    // como comprador do Mapa 2027: o insert morria e so sobrava o erro no log. Procurar so pelo
    // e-mail e o que mp-webhook e vega-webhook ja fazem nesta mesma tabela.
    const { data: ja } = await db.from('seu_numerologo_leads').select('id').eq('email', dados.email).limit(1);
    const { error } = ja?.length
      ? await db.from('seu_numerologo_leads').update(dados).eq('id', ja[0].id)
      : await db.from('seu_numerologo_leads').insert(dados);
    if (error) console.error('mapa2027 crm', p.id, error.message);
  } catch (e) {
    console.error('mapa2027 crm', p.id, (e as Error).message);
  }
}

// Um produto na área de membros por item do pedido (plano, cada bump, ou o
// upsell), para sempre, com o painel do comprador. O e-mail é o de acesso
// (enviarAcesso); WhatsApp só uma vez por pedido.
async function liberarMembros(db: Db, p: Pedido) {
  const itens = links(p, SITE_IDM);
  for (const [i, l] of itens.entries()) {
    const slug = MEMBROS_SLUG[l.chave];
    if (!slug) continue;
    const r = await registrarAcessoCompra(db, {
      origem: 'mapa2027',
      refId: p.id,
      email: p.email,
      nome: p.nome,
      whatsapp: p.whatsapp,
      produtoSlug: slug,
      produtoNome: l.nome,
      entregas: [{ titulo: l.nome, url: l.url }],
      enviarEmail: false,
      enviarWhatsapp: i === 0,
    });
    if (!r.ok) console.error('mapa2027 membros', p.id, slug, r.erros);
  }
}

async function conferir(db: Db, p: Pedido) {
  if (p.status !== 'pendente') return;
  try {
    if (p.metodo === 'pix' && p.efi_txid) {
      const cob = await consultarCobrancaPix(AMB, p.efi_txid);
      if (String(cob?.status) === 'CONCLUIDA') await baixar(db, p.id, Math.round(Number(cob?.valor?.original ?? 0) * 100), p.efi_txid, 'efi');
    } else if (p.metodo === 'cartao' && p.mp_payment_id) {
      const mp = await consultarMp(p.mp_payment_id);
      if (mp?.status === 'approved') await baixar(db, p.id, Math.round(Number(mp.transaction_amount) * 100), String(mp.id), 'mercadopago');
      else if (STATUS_MP[mp?.status] === 'recusado') await db.from('mapa2027_pedidos').update({ status: 'recusado' }).eq('id', p.id).eq('status', 'pendente');
    }
  } catch (e) {
    console.error('mapa2027 conferir', p.id, (e as Error).message);
  }
}

async function consultarMp(id: string) {
  const r = await fetch(`https://api.mercadopago.com/v1/payments/${encodeURIComponent(id)}`, {
    headers: { Authorization: `Bearer ${Deno.env.get('MP_ACCESS_TOKEN')}` },
  });
  return r.ok ? await r.json() : null;
}

// ── Cobrança ────────────────────────────────────────────────────────────
const txidDe = (id: string) => `mb${id.replace(/-/g, '')}`;

// deno-lint-ignore no-explicit-any
async function cobrar(db: Db, p: Pedido, cartao: any) {
  const descricao = `${nomeProduto(p.produto)}${p.bumps?.length ? ' + extras' : ''} - Instituto Despertamente`;
  if (p.metodo === 'pix') {
    const pix = await criarCobrancaPix({ amb: AMB, txid: txidDe(p.id), valorCentavos: p.valor_centavos, descricao, expiracaoSegundos: PIX_VALIDADE_S });
    await db.from('mapa2027_pedidos').update({ efi_txid: pix.txid, pix_copia_cola: pix.copiaECola, pix_expira_em: pix.expiraEm }).eq('id', p.id);
    return { pedido_id: p.id, status: 'pendente', valor_centavos: p.valor_centavos, pix: { copia_e_cola: pix.copiaECola, qr_code_base64: pix.qrCodeBase64, expira_em: pix.expiraEm } };
  }
  const token = Deno.env.get('MP_ACCESS_TOKEN');
  if (!token) throw new Error('MP_ACCESS_TOKEN ausente');
  const [primeiro, ...resto] = String(p.nome).split(/\s+/);
  const cpf = String(cartao?.cpf ?? '').replace(/\D/g, '');
  const r = await fetch('https://api.mercadopago.com/v1/payments', {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json', 'X-Idempotency-Key': crypto.randomUUID() },
    body: JSON.stringify({
      transaction_amount: p.valor_centavos / 100,
      description: descricao,
      statement_descriptor: 'MAPA 2027',
      token: cartao?.token,
      payment_method_id: cartao?.payment_method_id,
      issuer_id: cartao?.issuer_id || undefined,
      installments: 1,
      external_reference: `mapa2027:${p.id}`,
      notification_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/mapa2027-checkout?acao=mp`,
      payer: { email: p.email, first_name: primeiro, last_name: resto.join(' ') || primeiro, ...(cpf.length === 11 ? { identification: { type: 'CPF', number: cpf } } : {}) },
    }),
  });
  const mp = await r.json();
  if (!r.ok) throw new Error(mp?.message || 'Mercado Pago recusou');
  await db.from('mapa2027_pedidos').update({ mp_payment_id: String(mp.id) }).eq('id', p.id);
  const st = STATUS_MP[String(mp.status)] ?? 'pendente';
  if (st === 'pago') await baixar(db, p.id, Math.round(Number(mp.transaction_amount) * 100), String(mp.id), 'mercadopago');
  if (st === 'recusado') {
    await db.from('mapa2027_pedidos').update({ status: 'recusado' }).eq('id', p.id);
    return { pedido_id: p.id, status: 'recusado', status_detail: mp.status_detail ?? null };
  }
  return { pedido_id: p.id, status: st };
}

async function resposta(db: Db, id: string) {
  const { data: p } = await db.from('mapa2027_pedidos').select('*').eq('id', id).maybeSingle();
  if (!p) return { erro: 'pedido não encontrado' };
  // Tudo o que este pedido liberou (plano + bumps + upsells pagos): o painel e as
  // telas de acesso conferem aqui em vez de confiar no `t` da URL (08/12/2026).
  let itens: string[] = [];
  if (p.status === 'pago' && !p.pai_id) {
    const { data: filhos } = await db.from('mapa2027_pedidos').select('produto').eq('pai_id', p.id).eq('status', 'pago');
    itens = [p.produto, ...(p.bumps ?? []), ...(filhos ?? []).map((f: { produto: string }) => f.produto)];
  }
  return {
    itens,
    pedido_id: p.id,
    status: p.status,
    produto: p.produto,
    bumps: p.bumps,
    valor_centavos: p.valor_centavos,
    acessos: p.status === 'pago' ? links(p) : [],
    pix: p.status === 'pendente' && p.pix_copia_cola ? { copia_e_cola: p.pix_copia_cola, expira_em: p.pix_expira_em } : null,
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const url = new URL(req.url);

  try {
    // deno-lint-ignore no-explicit-any
    const body: any = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
    const acao = String(url.searchParams.get('acao') ?? body?.acao ?? '');
    if (body?.website) return json({ ok: true }); // honeypot

    if (acao === 'config') {
      return json({
        mp_public_key: Deno.env.get('MP_PUBLIC_KEY') ?? null,
        planos: Object.fromEntries(Object.entries(PLANOS).map(([k, v]) => [k, v.c])),
        bumps: Object.fromEntries(Object.entries(BUMPS).map(([k, v]) => [k, v.c])),
        upsells: Object.fromEntries(Object.entries(UPSELLS).map(([k, v]) => [k, v.c])),
      });
    }

    if (acao === 'mp') {
      const paymentId = url.searchParams.get('data.id') ?? body?.data?.id ?? body?.id;
      const tipo = url.searchParams.get('type') ?? body?.type ?? body?.topic;
      if (tipo !== 'payment' || !paymentId) return new Response('ok');
      const mp = await consultarMp(String(paymentId));
      const ref = String(mp?.external_reference ?? '');
      if (mp?.status === 'approved' && ref.startsWith('mapa2027:')) {
        console.log('mapa2027 mp', await baixar(db, ref.slice(9), Math.round(Number(mp.transaction_amount) * 100), String(mp.id), 'mercadopago'));
      }
      return new Response('ok');
    }

    if (acao === 'varrer') {
      const desde = new Date(Date.now() - 48 * 3600 * 1000).toISOString();
      const { data: pend } = await db.from('mapa2027_pedidos').select('*').eq('status', 'pendente').gt('criado_em', desde).limit(60);
      for (const p of pend ?? []) await conferir(db, p);
      // E-mail que falhou na hora da baixa: tenta de novo.
      const { data: semEmail } = await db.from('mapa2027_pedidos').select('*').eq('status', 'pago').is('email_enviado_em', null).gt('pago_em', desde).limit(20);
      for (const p of semEmail ?? []) { try { await enviarAcesso(db, p); } catch (e) { console.error('mapa2027 reenvio', (e as Error).message); } }
      return json({ ok: true, pendentes: pend?.length ?? 0 });
    }

    if (acao === 'entrar') {
      // Acesso só com o e-mail, sem senha (pedido do Pedro, 09/12/2026). Mesmo
      // limitador do Pedagógico (ped_registrar_tentativa: N por hora por chave).
      // Sem compra paga: resposta genérica, igual para e-mail inexistente,
      // pendente ou recusado. Devolve só o necessário para abrir o painel.
      const email = texto(body?.email, 160).toLowerCase();
      if (!emailOk(email)) return json({ erro: 'Confira o e-mail.' }, 400);
      const ip = ipDe(req);
      const porIp = await db.rpc('ped_registrar_tentativa', { p_chave_hash: await sha256(`mapa2027-entrar:ip:${ip}`), p_limite: 15 });
      const porEmail = await db.rpc('ped_registrar_tentativa', { p_chave_hash: await sha256(`mapa2027-entrar:email:${email}`), p_limite: 20 });
      if (porIp.error || porEmail.error) console.error('mapa2027 entrar limite', porIp.error?.message ?? porEmail.error?.message);
      if (porIp.data === false || porEmail.data === false) return json({ erro: 'Muitas tentativas. Espere um pouco e tente de novo.' }, 429);
      const { data: pais } = await db.from('mapa2027_pedidos').select('*').eq('email', email).eq('status', 'pago').is('pai_id', null)
        .order('pago_em', { ascending: false }).limit(20);
      if (!pais?.length) return json({ pedidos: [] });
      const { data: filhos } = await db.from('mapa2027_pedidos').select('pai_id, produto').in('pai_id', pais.map((p: Pedido) => p.id)).eq('status', 'pago');
      const peso = (t: string) => ({ e: 1, c: 2, p: 3 } as Record<string, number>)[t] ?? 0;
      const pedidos = pais.map((p: Pedido) => {
        const itens = [...new Set([p.produto, ...(p.bumps ?? []), ...(filhos ?? []).filter((f: Pedido) => f.pai_id === p.id).map((f: Pedido) => f.produto)])];
        return {
          pedido_id: p.id,
          plano: p.produto,
          itens,
          nome: String(p.nome ?? '').split(/\s+/)[0],
          d: p.dia && p.mes ? `${String(p.dia).padStart(2, '0')}-${String(p.mes).padStart(2, '0')}` : '',
          qs: params(p, { t: p.produto }),
        };
      }).sort((a: { plano: string; itens: string[] }, b: { plano: string; itens: string[] }) => peso(b.plano) - peso(a.plano) || b.itens.length - a.itens.length);
      return json({ pedidos });
    }

    if (acao === 'status') {
      if (!uuidOk(body?.pedido_id)) return json({ erro: 'pedido inválido' }, 400);
      const { data: p } = await db.from('mapa2027_pedidos').select('*').eq('id', body.pedido_id).maybeSingle();
      if (!p) return json({ erro: 'pedido não encontrado' }, 404);
      await conferir(db, p);
      return json(await resposta(db, p.id));
    }

    if (acao === 'upsell') {
      if (!uuidOk(body?.pai_id)) return json({ erro: 'pedido inválido' }, 400);
      const produto = texto(body?.produto, 40);
      if (!UPSELLS[produto]) return json({ erro: 'Oferta indisponível.' }, 400);
      const metodo = body?.metodo === 'cartao' ? 'cartao' : 'pix';
      const { data: pai } = await db.from('mapa2027_pedidos').select('*').eq('id', body.pai_id).maybeSingle();
      if (!pai || pai.status !== 'pago' || pai.pai_id) return json({ erro: 'Seu pedido principal ainda não foi confirmado.' }, 409);
      // Não vende o que a pessoa já tem: o Mestre 11 inclui as 7 Esferas e o
      // Casal; 7 Esferas e 3 Esferas Essenciais são excludentes; Casal não
      // repete o bump.
      const esferas = produto === 'mapa-de-vida' || produto === 'mapa-de-vida-esencial';
      if ((esferas || produto === 'pareja') && pai.produto === 'p') return json({ erro: 'Isso já está incluído no seu Mapa Mestre 11.' }, 409);
      if (produto === 'pareja' && (pai.bumps ?? []).includes('casal')) return json({ erro: 'Você já tem o Mapa do Casal.' }, 409);
      if (esferas) {
        const outro = produto === 'mapa-de-vida' ? 'mapa-de-vida-esencial' : 'mapa-de-vida';
        const { data: jaTem } = await db.from('mapa2027_pedidos').select('id').eq('pai_id', pai.id).eq('produto', outro).eq('status', 'pago').limit(1);
        if (jaTem?.length) return json({ erro: 'Você já tem o seu Mapa das Esferas.' }, 409);
      }
      // Mais recente primeiro: com dois filhos vivos, maybeSingle() voltava vazio e criava um terceiro.
      const { data: filhos } = await db.from('mapa2027_pedidos').select('*').eq('pai_id', pai.id).eq('produto', produto).neq('status', 'recusado')
        .order('criado_em', { ascending: false }).limit(1);
      let filho = filhos?.[0] ?? null;
      if (filho?.status === 'pago') return json(await resposta(db, filho.id));
      if (filho && filho.metodo === 'pix' && metodo === 'pix' && filho.pix_copia_cola) return json(await resposta(db, filho.id));
      if (!filho) {
        const ins = await db.from('mapa2027_pedidos').insert({
          pai_id: pai.id, produto, nome: pai.nome, email: pai.email, whatsapp: pai.whatsapp,
          dia: pai.dia, mes: pai.mes, ano: pai.ano, valor_centavos: UPSELLS[produto].c, metodo, utm: pai.utm,
        }).select('*').single();
        if (ins.error) throw new Error(ins.error.message);
        filho = ins.data;
      } else if (filho.metodo !== metodo) {
        await db.from('mapa2027_pedidos').update({ metodo }).eq('id', filho.id);
        filho.metodo = metodo;
      }
      return json(await cobrar(db, filho, body?.cartao));
    }

    if (acao !== 'pagar') return json({ erro: 'ação inválida' }, 400);

    const plano = texto(body?.plano, 2);
    if (!PLANOS[plano]) return json({ erro: 'Plano inválido.' }, 400);
    const nome = texto(body?.nome, 120);
    const email = texto(body?.email, 160).toLowerCase();
    const whatsapp = texto(body?.whatsapp, 20).replace(/\D/g, '');
    const dia = Number(body?.dia), mes = Number(body?.mes);
    const ano = Number(body?.ano) || null;
    const metodo = body?.metodo === 'cartao' ? 'cartao' : 'pix';
    if (nome.length < 2) return json({ erro: 'Confira o seu nome.' }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ erro: 'Confira o e-mail.' }, 400);
    if (whatsapp && whatsapp.length < 10) return json({ erro: 'Confira o WhatsApp com DDD.' }, 400);
    if (!(dia >= 1 && dia <= 31 && mes >= 1 && mes <= 12)) return json({ erro: 'Confira a data de nascimento.' }, 400);
    if (ano && (ano < 1900 || ano > new Date().getFullYear())) return json({ erro: 'Confira o ano de nascimento.' }, 400);
    const bumps = (Array.isArray(body?.bumps) ? body.bumps : []).map(String).filter((b: string) => BUMPS[b] && BUMPS[b].naoCom !== plano);
    const uniq = [...new Set(bumps)] as string[];
    const valor = PLANOS[plano].c + uniq.reduce((s, b) => s + BUMPS[b].c, 0);
    const utm = body?.utm && typeof body.utm === 'object' ? Object.fromEntries(Object.entries(body.utm).slice(0, 12).map(([k, v]) => [String(k).slice(0, 30), String(v).slice(0, 200)])) : null;

    // Reaproveita o pedido pendente desta pessoa (mesmo e-mail) em vez de criar outro.
    let p: Pedido = null;
    if (uuidOk(body?.pedido_id)) {
      const { data } = await db.from('mapa2027_pedidos').select('*').eq('id', body.pedido_id).eq('email', email).is('pai_id', null).maybeSingle();
      p = data;
    }
    if (p?.status === 'pago') return json(await resposta(db, p.id));
    if (p && p.status === 'pendente' && p.efi_txid) {
      // Já tem Pix: se já foi pago, baixa; se não, derruba antes de mudar valor/método.
      await conferir(db, p);
      const { data: again } = await db.from('mapa2027_pedidos').select('status').eq('id', p.id).single();
      if (again?.status === 'pago') return json(await resposta(db, p.id));
      // 11/12/2026: o codigo Pix da Efi vence em PIX_VALIDADE_S. Devolver o que estava guardado
      // depois disso entrega um "QR Code invalido" pra pessoa, em qualquer banco -- foi o que
      // aconteceu no teste do Pedro, que voltou no dia seguinte com o pedido_id ainda no
      // navegador. Quem abre o checkout, nao paga na hora e volta depois caia exatamente nisso.
      // Vencido (ou faltando menos de 2 min), derruba a cobranca e gera uma nova.
      const pixVivo = !!p.pix_copia_cola && !!p.pix_expira_em
        && Date.parse(p.pix_expira_em) > Date.now() + 2 * 60 * 1000;
      if (p.valor_centavos !== valor || metodo === 'cartao' || !pixVivo) {
        await removerCobrancaPix(AMB, p.efi_txid);
        p = null; // pedido novo, txid novo
      } else {
        return json(await resposta(db, p.id));
      }
    }
    const dados = { produto: plano, bumps: uniq, nome, email, whatsapp: whatsapp || null, dia, mes, ano, valor_centavos: valor, metodo, utm, atualizado_em: new Date().toISOString() };
    if (p && p.status !== 'pago') {
      const up = await db.from('mapa2027_pedidos').update({ ...dados, status: 'pendente' }).eq('id', p.id).neq('status', 'pago').select('*').single();
      p = up.data;
    } else {
      const ins = await db.from('mapa2027_pedidos').insert(dados).select('*').single();
      if (ins.error) throw new Error(ins.error.message);
      p = ins.data;
    }
    try {
      return json(await cobrar(db, p, body?.cartao));
    } catch (e) {
      console.error('mapa2027 cobrar', (e as Error).message);
      return json({ erro: metodo === 'pix' ? 'O Pix está instável agora. Tente de novo em instantes ou pague com cartão.' : 'O cartão não foi aceito. Confira os dados ou pague com Pix.' }, 502);
    }
  } catch (e) {
    console.error('mapa2027-checkout', e);
    return json({ erro: 'Não foi possível concluir agora. Tente de novo em instantes.' }, 500);
  }
});
