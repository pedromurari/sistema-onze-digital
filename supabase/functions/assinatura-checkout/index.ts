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
import { consultarCobrancaPix, removerCobrancaPix } from '../_shared/efi-pix.ts';
import { AMB, COB, UA, diasUteis, gerarCobranca, hojeSP, somarDias, somarMeses, tokenCobrancas } from '../_shared/assinatura-cobranca.ts';
import { MP_PUBLIC, cobrarCartao, consultarCartao } from '../_shared/assinatura-cartao.ts';
import { baixarFaturaAssinatura } from '../_shared/assinatura-baixa.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const texto = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

function cpfValido(cpf: string) {
  if (!/^\d{11}$/.test(cpf) || /^(\d)\1{10}$/.test(cpf)) return false;
  const dv = (base: string, peso: number) => {
    const s = base.split('').reduce((t, c, i) => t + Number(c) * (peso - i), 0);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  return dv(cpf.slice(0, 9), 10) === Number(cpf[9]) && dv(cpf.slice(0, 10), 11) === Number(cpf[10]);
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
      return json({ planos: data ?? [], ambiente: AMB, mp_public_key: MP_PUBLIC() || null });
    }

    if (body?.acao === 'status') {
      const token = texto(body?.token, 36);
      if (!/^[0-9a-f-]{36}$/i.test(token)) return json({ erro: 'token inválido' }, 400);
      const { data: a } = await db.from('assinaturas').select('*, assinatura_planos(*)').eq('token_publico', token).maybeSingle();
      if (!a) return json({ erro: 'assinatura não encontrada' }, 404);
      let { data: f } = await db
        .from('assinatura_faturas').select('*').eq('assinatura_id', a.id).order('periodo_inicio', { ascending: false }).limit(1).maybeSingle();
      if (f?.status === 'aberta' && a.metodo === 'cartao') {
        try {
          if (a.mp_preapproval_id) {
            await consultarCartao(db, a);
          } else if (String(f.gateway_referencia ?? '').startsWith('mp:')) {
            const id = String(f.gateway_referencia).slice(3);
            const tok = Deno.env.get(AMB === 'producao' ? 'MP_ACCESS_TOKEN' : 'MP_ACCESS_TOKEN_TEST');
            const r = await fetch(`https://api.mercadopago.com/v1/payments/${id}`, { headers: { Authorization: `Bearer ${tok}` } });
            const pag = await r.json().catch(() => null);
            if (pag?.status === 'approved') {
              await baixarFaturaAssinatura(db, { faturaId: f.id, valorPagoCentavos: Math.round(Number(pag.transaction_amount) * 100), referencia: `mp:${id}`, metodo: 'cartao' });
            }
          }
        } catch { /* consulta falhou: devolve o que tem */ }
        const r1 = await db.from('assinaturas').select('*, assinatura_planos(*)').eq('id', a.id).single();
        const r2 = await db.from('assinatura_faturas').select('*').eq('id', f.id).single();
        return json(publico(r1.data, r1.data.assinatura_planos, r2.data));
      }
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
      const metodo = body?.metodo === 'boleto' ? 'boleto' : body?.metodo === 'cartao' ? 'cartao' : 'pix';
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

      if (metodo === 'cartao') {
        // Trocou para cartão: derruba o Pix/boleto que estiver vivo nesta fatura.
        if (f.efi_txid && f.pix_copia_cola) {
          await removerCobrancaPix(AMB, f.efi_txid);
          await db.from('assinatura_faturas').update({ pix_copia_cola: null, pix_qr_base64: null, pix_expira_em: null }).eq('id', f.id);
        }
        if (f.efi_charge_id && f.boleto_url) {
          const t = await tokenCobrancas();
          await fetch(`${COB[AMB]}/v1/charge/${f.efi_charge_id}/cancel`, {
            method: 'PUT',
            headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json', Accept: 'application/json', 'User-Agent': UA },
          });
          await db.from('assinatura_faturas').update({ boleto_url: null, boleto_linha: null }).eq('id', f.id);
        }
        let resultado: string;
        try {
          resultado = await cobrarCartao(db, a, plano, f, body?.cartao ?? {});
        } catch (e) {
          console.error('assinatura-checkout cartão', e);
          return json({ erro: 'O cartão não foi aceito. Confira os dados ou tente outro cartão.' }, 422);
        }
        if (resultado === 'recusado') return json({ erro: 'O cartão foi recusado. Tente outro cartão ou pague com Pix.' }, 422);
        const r1 = await db.from('assinaturas').select('*, assinatura_planos(*)').eq('id', a.id).single();
        const r2 = await db.from('assinatura_faturas').select('*').eq('id', f.id).single();
        return json(publico(r1.data, r1.data.assinatura_planos, r2.data));
      }

      await gerarCobranca(db, f, a, plano, metodo as 'pix' | 'boleto');
      const { data: f2 } = await db.from('assinatura_faturas').select('*').eq('id', f.id).single();
      return json(publico(a, plano, f2));
    }

    return json({ erro: 'ação desconhecida' }, 400);
  } catch (e) {
    console.error('assinatura-checkout', e);
    return json({ erro: 'Não foi possível gerar a cobrança agora. Tente de novo em instantes.' }, 500);
  }
});
