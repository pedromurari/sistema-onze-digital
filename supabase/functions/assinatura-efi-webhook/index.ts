/**
 * assinatura-efi-webhook -- aviso de boleto da Efí para faturas de
 * assinatura (Despertaweb / Sociedade IDM), 02/12/2026.
 *
 * Separado do `efi-webhook` (parcelas de aluno) de propósito: o boleto de
 * assinatura aponta para cá na própria cobrança (notification_url), então
 * nada do fluxo de matrícula é tocado.
 *
 * Mesma regra do `efi-webhook`: o POST da Efí traz só um token; a verdade
 * vem de GET /v1/notification/{token}. Status `paid` ou `settled` dão baixa.
 * O custom_id da cobrança é `as:<id da fatura>`.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { baixarFaturaAssinatura } from '../_shared/assinatura-baixa.ts';

const UA = 'IDM-CRM/1.0';
const HOSTS = { homolog: 'https://cobrancas-h.api.efipay.com.br', producao: 'https://cobrancas.api.efipay.com.br' };
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*' };
const ok = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

async function token(amb: 'homolog' | 'producao') {
  const suf = amb === 'homolog' ? '_HOMOLOG' : '';
  const id = Deno.env.get(`EFI_CLIENT_ID${suf}`);
  const secret = Deno.env.get(`EFI_CLIENT_SECRET${suf}`);
  if (!id || !secret) throw new Error('credenciais ausentes');
  const r = await fetch(`${HOSTS[amb]}/v1/authorize`, {
    method: 'POST',
    headers: { Authorization: `Basic ${btoa(`${id}:${secret}`)}`, 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': UA },
    body: JSON.stringify({ grant_type: 'client_credentials' }),
    signal: AbortSignal.timeout(20_000),
  });
  const txt = await r.text();
  if (!r.ok) throw new Error(`authorize ${r.status}: ${txt.slice(0, 200)}`);
  return JSON.parse(txt).access_token as string;
}

async function lerToken(req: Request) {
  const bruto = await req.text();
  if (!bruto) return null;
  try {
    const j = JSON.parse(bruto);
    if (j?.notification ?? j?.token) return String(j.notification ?? j.token);
  } catch { /* form */ }
  const p = new URLSearchParams(bruto);
  return p.get('notification') ?? p.get('token');
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const amb = new URL(req.url).searchParams.get('amb') === 'producao' ? 'producao' : 'homolog';
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  try {
    const notif = await lerToken(req);
    if (!notif) return ok({ recebido: true, acao: 'ignorado' });

    const t = await token(amb);
    const r = await fetch(`${HOSTS[amb]}/v1/notification/${encodeURIComponent(notif)}`, {
      headers: { Authorization: `Bearer ${t}`, Accept: 'application/json', 'User-Agent': UA },
      signal: AbortSignal.timeout(25_000),
    });
    // deno-lint-ignore no-explicit-any
    const corpo: any = await r.json().catch(() => null);
    if (!r.ok) return ok({ erro: 'consulta falhou' }, 500);

    // deno-lint-ignore no-explicit-any
    const itens: any[] = Array.isArray(corpo?.data) ? corpo.data : [];
    const ultimo = itens.at(-1);
    const status = String(ultimo?.status?.current ?? ultimo?.status ?? '').toLowerCase();
    const customId = String(ultimo?.custom_id ?? '');
    if (!['paid', 'settled'].includes(status)) return ok({ recebido: true, status, acao: 'ignorado' });

    const m = /^as_([0-9a-f-]{36})$/i.exec(customId);
    if (!m) return ok({ recebido: true, acao: 'ignorado', detalhe: 'custom_id não é de assinatura' });

    const { data: f } = await db.from('assinatura_faturas').select('valor, efi_charge_id').eq('id', m[1]).maybeSingle();
    if (!f) return ok({ recebido: true, acao: 'erro', detalhe: 'fatura não encontrada' });

    const chargeId = String(ultimo?.identifiers?.charge_id ?? ultimo?.charge_id ?? '');
    if (f.efi_charge_id && chargeId && f.efi_charge_id !== chargeId) {
      return ok({ recebido: true, acao: 'erro', detalhe: 'charge_id não bate com a fatura' });
    }
    const valor = Number(ultimo?.value ?? 0) || Math.round(Number(f.valor) * 100);
    const res = await baixarFaturaAssinatura(db, { faturaId: m[1], valorPagoCentavos: valor, referencia: chargeId || notif, metodo: 'boleto' });
    return ok({ recebido: true, ...res });
  } catch (e) {
    console.error('assinatura-efi-webhook', e);
    return ok({ erro: 'falha interna' }, 500);
  }
});
