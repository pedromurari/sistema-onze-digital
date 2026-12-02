/**
 * assinatura-checkout -- checkout próprio das assinaturas (02/12/2026).
 * Despertaweb (mensal / anual) e Sociedade IDM, cobrança na Efí.
 * Plano: docs/plataforma-terapeutas/PLANO-ASSINATURAS.md
 *
 * Pública (verify_jwt=false). Ações (campo `acao`):
 *   planos   -> lista os planos ativos (preço vem do banco, nunca do navegador)
 *   assinar  -> cria (ou reaproveita) a assinatura pendente + a 1ª fatura e
 *               gera o Pix ou o boleto da Efí
 *   status   -> { token } situação da assinatura; se o Pix estiver aberto,
 *               consulta a Efí direto e dá baixa (não depende só do webhook)
 *
 * Travas:
 *  - nunca dois Pix vivos na mesma fatura: o txid é fixo por fatura
 *    (`as` + uuid) e o PUT da Efí é idempotente;
 *  - a pessoa que volta com o mesmo e-mail e plano reaproveita a assinatura
 *    pendente em vez de criar outra;
 *  - devolve só o necessário para pagar; nunca CPF, e-mail ou ids internos
 *    de outras pessoas.
 *
 * Ambiente Efí: homologação até o Pedro liberar produção
 * (ASSINATURA_EFI_AMBIENTE=producao).
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { consultarCobrancaPix, criarCobrancaPix, removerCobrancaPix, txidAssinatura, type AmbienteEfi } from '../_shared/efi-pix.ts';
import { baixarFaturaAssinatura } from '../_shared/assinatura-baixa.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const AMB: AmbienteEfi = Deno.env.get('ASSINATURA_EFI_AMBIENTE') === 'producao' ? 'producao' : 'homolog';
const UA = 'IDM-CRM/1.0';
const COB = { homolog: 'https://cobrancas-h.api.efipay.com.br', producao: 'https://cobrancas.api.efipay.com.br' };
const PIX_VALIDADE_S = 3 * 24 * 60 * 60;

const texto = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function hojeSP() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}
function somarMeses(data: string, meses: number) {
  const [a, m, d] = data.split('-').map(Number);
  const alvo = new Date(Date.UTC(a, m - 1 + meses, 1));
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(d, ultimo));
  return alvo.toISOString().slice(0, 10);
}
function somarDias(data: string, dias: number) {
  const x = new Date(`${data}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() + dias);
  return x.toISOString().slice(0, 10);
}
function diasUteis(n: number) {
  let d = hojeSP();
  let restam = n;
  while (restam > 0) {
    d = somarDias(d, 1);
    const dow = new Date(`${d}T12:00:00Z`).getUTCDay();
    if (dow !== 0 && dow !== 6) restam--;
  }
  return d;
}

function cpfValido(cpf: string) {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const dv = (base: string, peso: number) => {
    const s = base.split('').reduce((t, c, i) => t + Number(c) * (peso - i), 0);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(cpf.slice(0, 9), 10) === Number(cpf[9]) && dv(cpf.slice(0, 10), 11) === Number(cpf[10]);
}

async function tokenCobrancas(): Promise<string> {
  const suf = AMB === 'homolog' ? '_HOMOLOG' : '';
  const id = Deno.env.get(`EFI_CLIENT_ID${suf}`);
  const secret = Deno.env.get(`EFI_CLIENT_SECRET${suf}`);
  if (!id || !secret) throw new Error('credenciais da Efí ausentes');
  const r = await fetch(`${COB[AMB]}/v1/authorize`, {
    method: 'POST',
    headers: { Authorization: `Basic ${btoa(`${id}:${secret}`)}`, 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': UA },
    body: JSON.stringify({ grant_type: 'client_credentials' }),
    signal: AbortSignal.timeout(25_000),
  });
  const t = await r.text();
  if (!r.ok) throw new Error(`auth boleto ${r.status}: ${t.slice(0, 200)}`);
  return JSON.parse(t).access_token;
}

// deno-lint-ignore no-explicit-any
type Db = any;

// deno-lint-ignore no-explicit-any
async function gerarCobranca(db: Db, fatura: any, assinatura: any, plano: any, metodo: 'pix' | 'boleto') {
  const valorCentavos = Math.round(Number(fatura.valor) * 100);

  // Trocou de forma de pagamento: derruba a cobrança anterior antes de criar
  // a nova. Dois meios vivos na mesma fatura é pagamento em dobro esperando.
  if (metodo === 'boleto' && fatura.efi_txid && fatura.pix_copia_cola) {
    const ok = await removerCobrancaPix(AMB, fatura.efi_txid);
    if (!ok) throw new Error('não deu para cancelar o Pix anterior');
    await db.from('assinatura_faturas').update({ pix_copia_cola: null, pix_qr_base64: null, pix_expira_em: null }).eq('id', fatura.id);
    fatura.pix_copia_cola = null;
  }
  if (metodo === 'pix' && fatura.efi_charge_id && fatura.boleto_url) {
    const t = await tokenCobrancas();
    const r = await fetch(`${COB[AMB]}/v1/charge/${fatura.efi_charge_id}/cancel`, {
      method: 'PUT',
      headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': UA },
      signal: AbortSignal.timeout(20_000),
    });
    if (!r.ok) throw new Error(`não deu para cancelar o boleto anterior (${r.status})`);
    await db.from('assinatura_faturas').update({ boleto_url: null, boleto_linha: null, efi_charge_id: null }).eq('id', fatura.id);
    fatura.boleto_url = null;
  }

  if (metodo === 'pix') {
    if (fatura.pix_copia_cola && fatura.pix_expira_em && new Date(fatura.pix_expira_em) > new Date()) return;
    const cob = await criarCobrancaPix({
      amb: AMB,
      txid: txidAssinatura(fatura.id),
      valorCentavos,
      descricao: `${plano.nome} - IDM`,
      expiracaoSegundos: PIX_VALIDADE_S,
      revisar: Boolean(fatura.efi_txid && fatura.pix_copia_cola),
    });
    await db
      .from('assinatura_faturas')
      .update({ metodo: 'pix', efi_txid: cob.txid, pix_copia_cola: cob.copiaECola, pix_qr_base64: cob.qrCodeBase64, pix_expira_em: cob.expiraEm })
      .eq('id', fatura.id);
    return;
  }
  if (fatura.boleto_url) return;
  const t = await tokenCobrancas();
  const r = await fetch(`${COB[AMB]}/v1/charge/one-step`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': UA },
    body: JSON.stringify({
      items: [{ name: `${plano.nome} - Instituto Despertamente`, value: valorCentavos, amount: 1 }],
      metadata: {
        custom_id: `as_${fatura.id}`,
        notification_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/assinatura-efi-webhook?amb=${AMB}`,
      },
      payment: {
        banking_billet: {
          expire_at: fatura.vencimento,
          customer: {
            name: assinatura.nome,
            cpf: assinatura.cpf,
            email: assinatura.email,
            phone_number: String(assinatura.whatsapp ?? '').replace(/\D/g, '').slice(-11) || undefined,
          },
          message: `${plano.nome} - Instituto Despertamente`,
        },
      },
    }),
    signal: AbortSignal.timeout(30_000),
  });
  const txt = await r.text();
  // deno-lint-ignore no-explicit-any
  let res: any;
  try { res = JSON.parse(txt); } catch { res = { nao_json: txt.slice(0, 300) }; }
  const d = res?.data;
  if (!r.ok || !d?.link) throw new Error(`Efí recusou o boleto (${r.status}): ${JSON.stringify(res).slice(0, 300)}`);
  await db
    .from('assinatura_faturas')
    .update({ metodo: 'boleto', efi_charge_id: String(d.charge_id ?? ''), boleto_url: d.link, boleto_linha: d.barcode ?? null })
    .eq('id', fatura.id);
}

// deno-lint-ignore no-explicit-any
function publico(assinatura: any, plano: any, fatura: any) {
  return {
    token: assinatura.token_publico,
    status: assinatura.status,
    plano: { id: plano.id, nome: plano.nome, valor: Number(plano.valor), meses: plano.meses, produto: plano.produto },
    acesso_ate: assinatura.acesso_ate,
    fatura: fatura
      ? {
          status: fatura.status,
          valor: Number(fatura.valor),
          vencimento: fatura.vencimento,
          metodo: fatura.metodo,
          pix_copia_cola: fatura.status === 'aberta' ? fatura.pix_copia_cola : null,
          pix_qr_base64: fatura.status === 'aberta' ? fatura.pix_qr_base64 : null,
          boleto_url: fatura.status === 'aberta' ? fatura.boleto_url : null,
          boleto_linha: fatura.status === 'aberta' ? fatura.boleto_linha : null,
        }
      : null,
    ambiente: AMB,
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ erro: 'método não permitido' }, 405);

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  // deno-lint-ignore no-explicit-any
  let body: any;
  try { body = await req.json(); } catch { return json({ erro: 'corpo inválido' }, 400); }

  try {
    if (body?.acao === 'planos') {
      const { data } = await db.from('assinatura_planos').select('id, nome, produto, valor, meses, parcelas_cartao').eq('ativo', true).order('valor');
      return json({ planos: data ?? [], ambiente: AMB });
    }

    if (body?.acao === 'status') {
      const token = texto(body?.token, 36);
      if (!/^[0-9a-f-]{36}$/i.test(token)) return json({ erro: 'token inválido' }, 400);
      const { data: a } = await db.from('assinaturas').select('*, assinatura_planos(*)').eq('token_publico', token).maybeSingle();
      if (!a) return json({ erro: 'assinatura não encontrada' }, 404);
      let { data: f } = await db
        .from('assinatura_faturas').select('*').eq('assinatura_id', a.id).order('periodo_inicio', { ascending: false }).limit(1).maybeSingle();
      if (f?.status === 'aberta' && f.efi_txid) {
        try {
          const cob = await consultarCobrancaPix(AMB, f.efi_txid);
          if (String(cob?.status) === 'CONCLUIDA') {
            await baixarFaturaAssinatura(db, {
              faturaId: f.id,
              valorPagoCentavos: Math.round(Number(cob?.valor?.original ?? 0) * 100),
              referencia: f.efi_txid,
              metodo: 'pix',
            });
            const r1 = await db.from('assinaturas').select('*, assinatura_planos(*)').eq('id', a.id).single();
            const r2 = await db.from('assinatura_faturas').select('*').eq('id', f.id).single();
            return json(publico(r1.data, r1.data.assinatura_planos, r2.data));
          }
        } catch { /* consulta falhou: devolve o que tem */ }
      }
      return json(publico(a, a.assinatura_planos, f));
    }

    if (body?.acao === 'assinar') {
      const planoId = texto(body?.plano_id, 40);
      const nome = texto(body?.nome, 120);
      const email = texto(body?.email, 160).toLowerCase();
      const cpf = texto(body?.cpf, 20).replace(/\D/g, '');
      const whatsapp = texto(body?.whatsapp, 20).replace(/\D/g, '');
      const metodo = body?.metodo === 'boleto' ? 'boleto' : 'pix';
      const origem = texto(body?.origem, 60) || null;

      const { data: plano } = await db.from('assinatura_planos').select('*').eq('id', planoId).eq('ativo', true).maybeSingle();
      if (!plano) return json({ erro: 'Plano não encontrado.' }, 400);
      if (nome.split(' ').filter(Boolean).length < 2) return json({ erro: 'Coloque nome e sobrenome.' }, 400);
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ erro: 'E-mail inválido.' }, 400);
      if (!cpfValido(cpf)) return json({ erro: 'CPF inválido.' }, 400);
      if (whatsapp.length < 10) return json({ erro: 'WhatsApp com DDD.' }, 400);

      // Já tem acesso ativo neste plano? Não vende de novo.
      const { data: ativa } = await db
        .from('assinaturas').select('id').eq('email', email).eq('plano_id', plano.id).eq('status', 'ativa').gt('acesso_ate', new Date().toISOString()).maybeSingle();
      if (ativa) return json({ erro: 'Este e-mail já tem esta assinatura ativa.' }, 409);

      let { data: a } = await db
        .from('assinaturas').select('*').eq('email', email).eq('plano_id', plano.id).eq('status', 'pendente').order('criado_em', { ascending: false }).limit(1).maybeSingle();
      if (!a) {
        const ins = await db.from('assinaturas').insert({ plano_id: plano.id, nome, email, cpf, whatsapp, metodo, origem }).select('*').single();
        if (ins.error) throw new Error(ins.error.message);
        a = ins.data;
      } else {
        await db.from('assinaturas').update({ nome, cpf, whatsapp, metodo }).eq('id', a.id);
        a = { ...a, nome, cpf, whatsapp, metodo };
      }

      let { data: f } = await db.from('assinatura_faturas').select('*').eq('assinatura_id', a.id).eq('status', 'aberta').maybeSingle();
      if (!f) {
        const inicio = hojeSP();
        const ins = await db
          .from('assinatura_faturas')
          .insert({
            assinatura_id: a.id,
            periodo_inicio: inicio,
            periodo_fim: somarDias(somarMeses(inicio, plano.meses), -1),
            valor: plano.valor,
            vencimento: metodo === 'boleto' ? diasUteis(3) : inicio,
            metodo,
          })
          .select('*')
          .single();
        if (ins.error) throw new Error(ins.error.message);
        f = ins.data;
      }

      await gerarCobranca(db, f, a, plano, metodo);
      const { data: f2 } = await db.from('assinatura_faturas').select('*').eq('id', f.id).single();
      return json(publico(a, plano, f2));
    }

    return json({ erro: 'ação desconhecida' }, 400);
  } catch (e) {
    console.error('assinatura-checkout', e);
    return json({ erro: 'Não foi possível gerar a cobrança agora. Tente de novo em instantes.' }, 500);
  }
});
