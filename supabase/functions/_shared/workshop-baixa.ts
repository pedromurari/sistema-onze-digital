/**
 * Baixa de pagamento de workshop -- um lugar só, chamado por três caminhos:
 *
 *  1. `efi-pix-webhook`, quando a Efí notifica um Pix com txid `ws`/`wu`;
 *  2. `workshop-checkout` (ação `status`), que consulta a Efí direto
 *     enquanto a pessoa está na tela esperando o Pix cair;
 *  3. `workshop-pagamento-webhook` e o retorno síncrono do cartão, no
 *     Mercado Pago.
 *
 * Por que os três: em 30/11/2026 o webhook Pix da Efí ainda não tinha
 * registrado nenhuma notificação de Pix pago. Depender só dele seria deixar
 * quem pagou olhando para um QR Code que nunca confirma.
 *
 * Regras, em todos os caminhos:
 *  - quem chama já confirmou na fonte (Efí `CONCLUIDA` / MP `approved`);
 *    o corpo de webhook nunca é tratado como fato;
 *  - o valor pago tem que bater com o valor GRAVADO na inscrição (que já
 *    inclui o bump), nunca com o preço de tabela;
 *  - idempotente: a atualização só acontece se ainda não estava paga, e
 *    o filtro de status vai no próprio UPDATE (corrida entre webhook e
 *    polling não paga duas vezes).
 */

import { registrarAcessoCompra } from './membros-compra.ts';

// deno-lint-ignore no-explicit-any
type Db = any;

/**
 * Ingresso pago => conta na área de membros com o e-mail da inscrição e o
 * produto da edição (`workshop_edicoes.membros_produto_slug`), para sempre.
 * E-mail "Compra concluída" com o link de criar senha. WhatsApp não: a
 * confirmação do workshop já sai pelo workshop-notificar, na instância de
 * marketing (o número do Financeiro não fala de workshop).
 */
export async function liberarMembrosWorkshop(db: Db, inscricaoId: string) {
  const { data: i } = await db.from('workshop_inscricoes')
    .select('id, nome, email, whatsapp_normalizado, status, workshop_edicoes(titulo, membros_produto_slug, grupo_link, pagina_url)')
    .eq('id', inscricaoId).maybeSingle();
  const ed = i?.workshop_edicoes;
  if (!i || i.status !== 'pago' || !i.email) return { ok: false, erros: ['inscrição sem e-mail ou não paga'] };
  if (!ed?.membros_produto_slug) {
    console.error('workshop membros: edição sem membros_produto_slug', inscricaoId);
    return { ok: false, erros: ['edição sem produto na área de membros'] };
  }
  const entregas = [
    ed.grupo_link ? { titulo: 'Grupo do workshop no WhatsApp', url: ed.grupo_link } : null,
    ed.pagina_url ? { titulo: 'Página do workshop (data e horário)', url: ed.pagina_url } : null,
  ].filter(Boolean) as { titulo: string; url: string }[];
  return await registrarAcessoCompra(db, {
    origem: 'workshop',
    refId: i.id,
    email: i.email,
    nome: i.nome ?? '',
    whatsapp: i.whatsapp_normalizado,
    produtoSlug: ed.membros_produto_slug,
    produtoNome: `Workshop ${ed.titulo}`.replace(/^Workshop Workshop/, 'Workshop'),
    entregas,
    enviarEmail: true,
    enviarWhatsapp: false,
  });
}

export interface ResultadoBaixa {
  aplicada: boolean;
  motivo: string;
}

export async function baixarWorkshop(
  db: Db,
  opts: {
    inscricaoId: string;
    tipo: 'ingresso' | 'upsell';
    valorPagoCentavos: number;
    referencia: string; // txid da Efí ou id do pagamento no MP
    gateway: 'efi' | 'mercadopago';
  },
): Promise<ResultadoBaixa> {
  const { data: insc, error } = await db
    .from('workshop_inscricoes')
    .select('id, status, valor_centavos, upsell_status, upsell_valor_centavos')
    .eq('id', opts.inscricaoId)
    .maybeSingle();

  if (error) return { aplicada: false, motivo: `leitura falhou: ${error.message}` };
  if (!insc) return { aplicada: false, motivo: 'inscrição não encontrada' };

  const agora = new Date().toISOString();

  if (opts.tipo === 'ingresso') {
    if (insc.status === 'pago') return { aplicada: false, motivo: 'ingresso já estava pago' };
    const devido = Number(insc.valor_centavos);
    if (!devido || Math.abs(opts.valorPagoCentavos - devido) > 1) {
      return { aplicada: false, motivo: `valor divergente: pago ${opts.valorPagoCentavos} x devido ${devido}` };
    }
    const { data: atualizada, error: upErr } = await db
      .from('workshop_inscricoes')
      .update({
        status: 'pago',
        pago_em: agora,
        pagamento_id: opts.gateway === 'mercadopago' ? opts.referencia : null,
        atualizado_em: agora,
      })
      .eq('id', insc.id)
      .neq('status', 'pago')
      .select('id');
    if (upErr) return { aplicada: false, motivo: `baixa falhou: ${upErr.message}` };
    if (!atualizada?.length) return { aplicada: false, motivo: 'outra chamada baixou primeiro' };
    const membros = await liberarMembrosWorkshop(db, insc.id);
    return { aplicada: true, motivo: `ingresso pago via ${opts.gateway}${membros.ok ? '' : ` (área de membros pendente: ${membros.erros.join('; ')})`}` };
  }

  // Upsell
  if (insc.upsell_status === 'pago') return { aplicada: false, motivo: 'upsell já estava pago' };
  const devidoUp = Number(insc.upsell_valor_centavos);
  if (!devidoUp || Math.abs(opts.valorPagoCentavos - devidoUp) > 1) {
    return { aplicada: false, motivo: `valor divergente no upsell: pago ${opts.valorPagoCentavos} x devido ${devidoUp}` };
  }
  const { data: up, error: upErr } = await db
    .from('workshop_inscricoes')
    .update({
      upsell_status: 'pago',
      upsell_pago_em: agora,
      upsell_pagamento_id: opts.referencia,
      atualizado_em: agora,
    })
    .eq('id', insc.id)
    // `neq` sozinho descarta NULL (NULL <> 'pago' não é verdadeiro em SQL).
    .or('upsell_status.is.null,upsell_status.neq.pago')
    .select('id');
  if (upErr) return { aplicada: false, motivo: `baixa do upsell falhou: ${upErr.message}` };
  return up?.length
    ? { aplicada: true, motivo: `upsell pago via ${opts.gateway}` }
    : { aplicada: false, motivo: 'outra chamada baixou primeiro' };
}
