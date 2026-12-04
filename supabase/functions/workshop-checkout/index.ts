/**
 * workshop-checkout -- checkout próprio de workshop pago (30/11/2026).
 *
 * Pix na Efí (cai direto na conta, sem taxa de saque) e cartão no Mercado
 * Pago institucional do IDM (secret MP_ACCESS_TOKEN, a mesma conta da
 * matrícula e das formações). Primeiro uso: "Seu Ano 2027" com o Rodrygo.
 *
 * Ações (campo `acao` no corpo):
 *
 *   pagar   -- registra o lead e a inscrição, aplica o order bump e cobra.
 *              Pix devolve copia-e-cola (+ QR quando a Efí entrega);
 *              cartão vem tokenizado do Brick do Mercado Pago.
 *   upsell  -- cobra o upgrade (Sala VIP) de quem JÁ pagou o ingresso,
 *              sem pedir os dados de novo. No Pix é literalmente um clique.
 *   status  -- o que a tela consulta enquanto espera o Pix cair. Se o Pix
 *              estiver pendente, consulta a Efí DIRETO e dá baixa: não
 *              depende do webhook (que em 30/11/2026 ainda não tinha
 *              recebido nenhum Pix pago -- ver `_shared/workshop-baixa.ts`).
 *
 * Travas:
 *  - nunca dois Pix vivos para a mesma compra: se a pessoa volta e muda o
 *    bump, a MESMA cobrança é revisada (PATCH), não criada outra;
 *  - antes de revisar, consulta: se já foi paga, dá baixa em vez de mexer;
 *  - a baixa confere o valor contra o valor gravado na inscrição;
 *  - edição desligada ou inscrições encerradas não vendem.
 *
 * O lead cai no Kanban da vendedora já etiquetado com a origem do workshop
 * mesmo se a pessoa não pagar -- é quem a vendedora vai procurar depois.
 */
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import {
  consultarCobrancaPix,
  criarCobrancaPix,
  removerCobrancaPix,
  txidWorkshop,
  type AmbienteEfi,
} from '../_shared/efi-pix.ts';
import { baixarWorkshop } from '../_shared/workshop-baixa.ts';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};
const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });

const texto = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const uuidOk = (v: unknown) => typeof v === 'string' && /^[0-9a-f-]{36}$/i.test(v);

// Produção por padrão. `WORKSHOP_EFI_AMBIENTE=homolog` só para teste.
const AMB: AmbienteEfi = Deno.env.get('WORKSHOP_EFI_AMBIENTE') === 'homolog' ? 'homolog' : 'producao';
const PIX_VALIDADE_S = 24 * 60 * 60;

// deno-lint-ignore no-explicit-any
type Db = any;

const STATUS_MP: Record<string, 'aprovado' | 'pendente' | 'recusado'> = {
  approved: 'aprovado', pending: 'pendente', in_process: 'pendente', authorized: 'pendente',
  rejected: 'recusado', cancelled: 'recusado',
};

/**
 * Pix da Efí para a inscrição, sem nunca deixar dois vivos.
 * Devolve `pago: true` se, ao consultar, a cobrança anterior já estava paga.
 */
async function pixDaInscricao(
  db: Db,
  opts: {
    inscricaoId: string;
    tipo: 'ingresso' | 'upsell';
    txidAtual: string | null;
    valorCentavos: number;
    descricao: string;
  },
): Promise<
  | { pago: true }
  | { pago: false; txid: string; copiaECola: string; qrCodeBase64: string | null; expiraEm: string }
> {
  const txid = txidWorkshop(opts.inscricaoId, opts.tipo);

  if (opts.txidAtual) {
    const cob = await consultarCobrancaPix(AMB, opts.txidAtual);
    if (String(cob?.status) === 'CONCLUIDA') {
      await baixarWorkshop(db, {
        inscricaoId: opts.inscricaoId,
        tipo: opts.tipo,
        valorPagoCentavos: Math.round(Number(cob?.valor?.original ?? 0) * 100),
        referencia: opts.txidAtual,
        gateway: 'efi',
      });
      return { pago: true };
    }
    // Ainda aberta: revisa a MESMA cobrança. O prazo do PATCH conta a
    // partir da criação, então soma o tempo que já passou.
    const criadaEm = Date.parse(cob?.calendario?.criacao ?? '') || Date.now();
    const jaPassou = Math.max(0, Math.round((Date.now() - criadaEm) / 1000));
    const cobr = await criarCobrancaPix({
      amb: AMB, txid: opts.txidAtual, valorCentavos: opts.valorCentavos,
      descricao: opts.descricao, expiracaoSegundos: jaPassou + PIX_VALIDADE_S, revisar: true,
    });
    return { pago: false, ...cobr };
  }

  const cobr = await criarCobrancaPix({
    amb: AMB, txid, valorCentavos: opts.valorCentavos,
    descricao: opts.descricao, expiracaoSegundos: PIX_VALIDADE_S,
  });
  return { pago: false, ...cobr };
}

/** Cartão no Mercado Pago institucional. Token vem do Brick, no navegador. */
async function cobrarCartao(opts: {
  valorCentavos: number;
  descricao: string;
  externalReference: string;
  email: string;
  nome: string;
  // deno-lint-ignore no-explicit-any
  cartao: any;
  /** Teto de parcelas da edição (`workshop_edicoes.max_parcelas`). Sem ele, à vista. */
  maxParcelas?: number;
}) {
  const token = Deno.env.get('MP_ACCESS_TOKEN');
  if (!token) throw new Error('MP_ACCESS_TOKEN ausente');
  const [primeiro, ...resto] = opts.nome.split(/\s+/);
  const cpf = String(opts.cartao?.cpf ?? '').replace(/\D/g, '');

  const r = await fetch('https://api.mercadopago.com/v1/payments', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'X-Idempotency-Key': crypto.randomUUID(),
    },
    body: JSON.stringify({
      transaction_amount: opts.valorCentavos / 100,
      description: opts.descricao,
      statement_descriptor: 'IDM WORKSHOP',
      token: opts.cartao?.token,
      payment_method_id: opts.cartao?.payment_method_id,
      issuer_id: opts.cartao?.issuer_id || undefined,
      // Parcelas vêm do Brick, mas nunca passam do teto da edição (03/12/2026).
      installments: Math.min(Math.max(Math.trunc(Number(opts.cartao?.installments)) || 1, 1), opts.maxParcelas ?? 1),
      external_reference: opts.externalReference,
      notification_url: `${Deno.env.get('SUPABASE_URL')}/functions/v1/workshop-pagamento-webhook`,
      payer: {
        email: opts.email,
        first_name: primeiro,
        last_name: resto.join(' ') || primeiro,
        ...(cpf.length === 11 ? { identification: { type: 'CPF', number: cpf } } : {}),
      },
    }),
  });
  const mp = await r.json();
  if (!r.ok) throw new Error(mp?.message || 'Mercado Pago recusou a requisição');
  return {
    id: String(mp.id),
    status: STATUS_MP[String(mp.status)] ?? 'pendente',
    statusDetail: mp.status_detail ?? null,
    valorCentavos: Math.round(Number(mp.transaction_amount) * 100),
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ erro: 'Método inválido.' }, 405);

  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  try {
    // deno-lint-ignore no-explicit-any
    const body: any = await req.json().catch(() => ({}));
    if (body?.website) return json({ ok: true }); // honeypot
    const acao = String(body?.acao ?? '');

    // ───────────────────────────────────────────────────────────── STATUS
    if (acao === 'status') {
      if (!uuidOk(body?.inscricao_id)) return json({ erro: 'inscrição inválida' }, 400);
      const { data: i } = await db.from('workshop_inscricoes')
        .select('id, status, efi_txid, upsell_status, upsell_efi_txid')
        .eq('id', body.inscricao_id).maybeSingle();
      if (!i) return json({ erro: 'inscrição não encontrada' }, 404);

      // Consulta de volta na Efí: é o que garante a baixa mesmo sem webhook.
      for (const alvo of [
        { tipo: 'ingresso' as const, pendente: i.status === 'pendente_pagamento', txid: i.efi_txid },
        { tipo: 'upsell' as const, pendente: i.upsell_status === 'pendente', txid: i.upsell_efi_txid },
      ]) {
        if (!alvo.pendente || !alvo.txid) continue;
        try {
          const cob = await consultarCobrancaPix(AMB, alvo.txid);
          if (String(cob?.status) === 'CONCLUIDA') {
            await baixarWorkshop(db, {
              inscricaoId: i.id, tipo: alvo.tipo,
              valorPagoCentavos: Math.round(Number(cob?.valor?.original ?? 0) * 100),
              referencia: alvo.txid, gateway: 'efi',
            });
          }
        } catch (e) {
          console.error('workshop-checkout status: consulta Efí falhou', (e as Error).message);
        }
      }

      const { data: agora } = await db.from('workshop_inscricoes')
        .select('status, upsell_status').eq('id', i.id).maybeSingle();
      return json({ ok: true, status: agora?.status, upsell_status: agora?.upsell_status ?? null });
    }

    // ─────────────────────────────────────────────────────────────── MAPA
    // Chamada pela página do Mapa 7 Esferas (apps/seu-numerologo) quando a
    // pessoa abre o link `?ws=<inscricao>`. Devolve SÓ o nome e a data que
    // ela mesma informou, e só se a inscrição estiver paga numa edição que
    // entrega mapa. O id é um uuid aleatório (não dá pra adivinhar), e quem
    // tem o link é quem comprou: é o mesmo nível de um link de ingresso.
    if (acao === 'mapa') {
      if (!uuidOk(body?.inscricao_id)) return json({ ok: false, erro: 'Link inválido.' }, 400);
      const { data: i } = await db.from('workshop_inscricoes')
        .select('status, nome_nascimento, data_nascimento, upsell_status, bump_incluido, workshop_id')
        .eq('id', body.inscricao_id).maybeSingle();
      if (!i || i.status !== 'pago') {
        return json({ ok: false, erro: 'Não encontramos uma inscrição confirmada com este link.' }, 404);
      }
      const { data: ed } = await db.from('workshop_edicoes')
        .select('titulo, pede_dados_nascimento, ano_ciclo').eq('id', i.workshop_id).maybeSingle();
      if (!ed?.pede_dados_nascimento || !i.nome_nascimento || !i.data_nascimento) {
        return json({ ok: false, erro: 'Esta inscrição não inclui o Mapa 7 Esferas.' }, 404);
      }
      const [a, m, d] = String(i.data_nascimento).split('-');
      return json({
        ok: true,
        titulo: ed.titulo,
        nome_nascimento: i.nome_nascimento,
        data_nascimento: `${d}/${m}/${a}`,
        // Ano do ciclo que o mapa mostra ("Seu Ano 2027"), não o ano de hoje.
        ano_referencia: ed.ano_ciclo ?? null,
        sala_vip: i.upsell_status === 'pago',
        // Order bump "As 11 Datas de Ouro": a página do mapa monta a lista
        // a partir da data de nascimento, só para quem comprou.
        datas_de_ouro: Boolean(i.bump_incluido),
      });
    }

    // ───────────────────────────────────────────────────────────── UPSELL
    if (acao === 'upsell') {
      if (!uuidOk(body?.inscricao_id)) return json({ erro: 'inscrição inválida' }, 400);
      const metodo = body?.metodo === 'cartao' ? 'cartao' : 'pix';

      const { data: i } = await db.from('workshop_inscricoes')
        .select('id, workshop_id, status, nome, email, upsell_status, upsell_efi_txid')
        .eq('id', body.inscricao_id).maybeSingle();
      if (!i) return json({ erro: 'inscrição não encontrada' }, 404);
      if (i.status !== 'pago') return json({ erro: 'O ingresso ainda não foi confirmado.' }, 409);
      if (i.upsell_status === 'pago') return json({ ok: true, upsell_status: 'pago' });

      const { data: ed } = await db.from('workshop_edicoes')
        .select('titulo, upsell_ativo, upsell_nome, upsell_valor_centavos')
        .eq('id', i.workshop_id).maybeSingle();
      if (!ed?.upsell_ativo || !ed.upsell_valor_centavos) return json({ erro: 'Oferta indisponível.' }, 404);

      const valor = Number(ed.upsell_valor_centavos);
      const descricao = `${ed.upsell_nome} - ${ed.titulo} - Instituto Despertamente`;

      await db.from('workshop_inscricoes').update({
        upsell_status: 'pendente', upsell_metodo: metodo, upsell_valor_centavos: valor,
        atualizado_em: new Date().toISOString(),
      }).eq('id', i.id).or('upsell_status.is.null,upsell_status.neq.pago');

      if (metodo === 'pix') {
        const pix = await pixDaInscricao(db, {
          inscricaoId: i.id, tipo: 'upsell', txidAtual: i.upsell_efi_txid, valorCentavos: valor, descricao,
        });
        if (pix.pago) return json({ ok: true, upsell_status: 'pago' });
        await db.from('workshop_inscricoes').update({
          upsell_efi_txid: pix.txid, upsell_pix_copia_cola: pix.copiaECola,
        }).eq('id', i.id);
        return json({
          ok: true, upsell_status: 'pendente', valor_centavos: valor,
          pix: { copia_e_cola: pix.copiaECola, qr_code_base64: pix.qrCodeBase64, expira_em: pix.expiraEm },
        });
      }

      const cartao = await cobrarCartao({
        valorCentavos: valor, descricao, externalReference: `upsell:${i.id}`,
        email: i.email, nome: i.nome, cartao: body?.cartao,
      });
      if (cartao.status === 'recusado') {
        await db.from('workshop_inscricoes').update({ upsell_status: 'recusado' }).eq('id', i.id);
        return json({ ok: false, upsell_status: 'recusado', status_detail: cartao.statusDetail });
      }
      if (cartao.status === 'aprovado') {
        await baixarWorkshop(db, {
          inscricaoId: i.id, tipo: 'upsell', valorPagoCentavos: cartao.valorCentavos,
          referencia: cartao.id, gateway: 'mercadopago',
        });
        // Pagou no cartão: o Pix do upsell gerado antes não pode continuar pagável.
        if (i.upsell_efi_txid) await removerCobrancaPix(AMB, i.upsell_efi_txid);
      }
      return json({ ok: true, upsell_status: cartao.status === 'aprovado' ? 'pago' : 'pendente' });
    }

    // ────────────────────────────────────────────────────────────── PAGAR
    if (acao !== 'pagar') return json({ erro: 'ação inválida' }, 400);

    const slug = texto(body?.slug, 80);
    const nome = texto(body?.nome, 120);
    const email = texto(body?.email, 200).toLowerCase();
    const digitos = texto(body?.whatsapp, 30).replace(/\D/g, '');
    const whatsapp = digitos.startsWith('55') ? digitos : `55${digitos}`;
    const nomeNascimento = texto(body?.nome_nascimento, 200);
    const dataNascimento = texto(body?.data_nascimento, 10);
    const incluirBump = Boolean(body?.incluir_bump);
    const metodo = body?.metodo === 'cartao' ? 'cartao' : 'pix';

    if (!slug || nome.length < 2) return json({ erro: 'Confira o seu nome.' }, 400);
    if (!/^55\d{10,11}$/.test(whatsapp)) return json({ erro: 'Confira o WhatsApp com DDD.' }, 400);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ erro: 'Confira o e-mail.' }, 400);

    const { data: ed } = await db.from('workshop_edicoes')
      .select('id, titulo, modalidade, valor_centavos, ativo, inscricoes_fecham_em, pede_dados_nascimento, ' +
        'bump_ativo, bump_nome, bump_valor_centavos, produto_id, max_parcelas')
      .eq('slug', slug).eq('ativo', true).maybeSingle();
    if (!ed || ed.modalidade !== 'pago' || !ed.valor_centavos) {
      return json({ erro: 'Este workshop não está com inscrições abertas.' }, 404);
    }
    if (ed.inscricoes_fecham_em && new Date(ed.inscricoes_fecham_em) < new Date()) {
      return json({ erro: 'As inscrições para este workshop já foram encerradas.' }, 410);
    }

    if (ed.pede_dados_nascimento) {
      if (nomeNascimento.split(/\s+/).filter(Boolean).length < 2) {
        return json({ erro: 'Escreva o nome completo com que você foi registrada ao nascer.' }, 400);
      }
      const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dataNascimento);
      const d = m ? new Date(`${dataNascimento}T12:00:00Z`) : null;
      if (!m || !d || isNaN(d.getTime()) || Number(m[1]) < 1900 || d > new Date()
          || d.getUTCDate() !== Number(m[3])) {
        return json({ erro: 'Confira a sua data de nascimento.' }, 400);
      }
    }

    const bump = incluirBump && ed.bump_ativo && ed.bump_valor_centavos ? Number(ed.bump_valor_centavos) : 0;
    const valor = Number(ed.valor_centavos) + bump;

    // Lead + inscrição (uma inscrição por WhatsApp por edição).
    let { data: i } = await db.from('workshop_inscricoes')
      .select('id, status, efi_txid')
      .eq('workshop_id', ed.id).eq('whatsapp_normalizado', whatsapp).maybeSingle();

    if (i?.status === 'pago') {
      return json({ ok: true, inscricao_id: i.id, status: 'pago', ja_inscrito: true });
    }

    if (!i) {
      let interesse = ed.titulo;
      if (ed.produto_id) {
        const { data: p } = await db.from('produtos').select('nome').eq('id', ed.produto_id).maybeSingle();
        if (p?.nome) interesse = p.nome;
      }
      const { data: lead, error: errLead } = await db.from('leads').insert({
        nome, email, whatsapp: `+${whatsapp}`, canal: 'Workshop',
        origem: `workshop:${slug}`, produto: 'time_comercial',
        interesse_produto: interesse, status: 'novo',
      }).select('id').single();
      if (errLead || !lead) throw errLead ?? new Error('lead não criado');

      const { data: criada, error: errIns } = await db.from('workshop_inscricoes').insert({
        workshop_id: ed.id, lead_id: lead.id, whatsapp_normalizado: whatsapp,
        status: 'pendente_pagamento',
      }).select('id, status, efi_txid').single();
      if (errIns || !criada) throw errIns ?? new Error('inscrição não criada');
      i = criada;
    }

    await db.from('workshop_inscricoes').update({
      nome, email,
      nome_nascimento: nomeNascimento || null,
      data_nascimento: dataNascimento || null,
      bump_incluido: bump > 0,
      valor_centavos: valor,
      metodo,
      status: 'pendente_pagamento',
      atualizado_em: new Date().toISOString(),
    // Nunca rebaixar uma inscrição paga: se o webhook ou a consulta de
    // status confirmou entre a leitura acima e esta escrita, fica 'pago'.
    }).eq('id', i!.id).neq('status', 'pago');

    const descricao = bump > 0
      ? `${ed.titulo} + ${ed.bump_nome} - Instituto Despertamente`
      : `Workshop ${ed.titulo} - Instituto Despertamente`;

    if (metodo === 'pix') {
      let pix;
      try {
        pix = await pixDaInscricao(db, {
          inscricaoId: i!.id, tipo: 'ingresso', txidAtual: i!.efi_txid, valorCentavos: valor, descricao,
        });
      } catch (e) {
        console.error('workshop-checkout: Efí falhou', (e as Error).message);
        return json({ erro: 'O Pix está instável agora. Tente de novo em instantes ou pague com cartão.' }, 502);
      }
      if (pix.pago) return json({ ok: true, inscricao_id: i!.id, status: 'pago' });
      await db.from('workshop_inscricoes').update({
        efi_txid: pix.txid, pix_copia_cola: pix.copiaECola, pix_expira_em: pix.expiraEm,
      }).eq('id', i!.id);
      return json({
        ok: true, inscricao_id: i!.id, status: 'pendente_pagamento', valor_centavos: valor,
        pix: { copia_e_cola: pix.copiaECola, qr_code_base64: pix.qrCodeBase64, expira_em: pix.expiraEm },
      });
    }

    const cartao = await cobrarCartao({
      valorCentavos: valor, descricao, externalReference: i!.id,
      email, nome, cartao: body?.cartao, maxParcelas: Number(ed.max_parcelas) || 1,
    });
    await db.from('workshop_inscricoes').update({ pagamento_id: cartao.id }).eq('id', i!.id);
    if (cartao.status === 'recusado') {
      return json({ ok: false, inscricao_id: i!.id, status: 'recusado', status_detail: cartao.statusDetail });
    }
    if (cartao.status === 'aprovado') {
      await baixarWorkshop(db, {
        inscricaoId: i!.id, tipo: 'ingresso', valorPagoCentavos: cartao.valorCentavos,
        referencia: cartao.id, gateway: 'mercadopago',
      });
      // Pagou no cartão: o Pix gerado antes não pode continuar pagável.
      if (i!.efi_txid) await removerCobrancaPix(AMB, i!.efi_txid);
    }
    return json({
      ok: true, inscricao_id: i!.id,
      status: cartao.status === 'aprovado' ? 'pago' : 'pendente_pagamento',
    });
  } catch (e) {
    console.error('workshop-checkout:', e);
    return json({ erro: 'Não foi possível concluir agora. Tente de novo em instantes.' }, 500);
  }
});
