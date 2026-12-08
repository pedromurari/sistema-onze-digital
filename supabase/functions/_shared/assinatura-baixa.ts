/**
 * Baixa de fatura de assinatura (Despertaweb / Sociedade IDM) -- 02/12/2026.
 *
 * Chamada por: `efi-pix-webhook` (txid `as` + uuid), `assinatura-efi-webhook`
 * (boleto) e `assinatura-checkout` (ação `status`, que consulta a Efí direto
 * enquanto a pessoa está na tela).
 *
 * Regras:
 *  - quem chama já confirmou na fonte (Efí CONCLUIDA / boleto `paid`);
 *  - o valor pago precisa cobrir o valor GRAVADO na fatura;
 *  - idempotente: o UPDATE só passa se a fatura ainda estiver aberta;
 *  - pagou => assinatura ativa, periodo_fim avança, acesso_ate = periodo_fim
 *    + 5 dias de carência (decisão do Pedro, 01/12/2026);
 *  - Sociedade: libera a área de membros (produto `sociedade-idm`) até
 *    acesso_ate. Despertaweb consulta o acesso sozinha (assinatura-acesso).
 *  - Falha ao liberar a área de membros NUNCA desfaz a baixa: dinheiro que
 *    entrou continua entrado; liberação pendente é reparável.
 */

import { registrarAcessoCompra } from './membros-compra.ts';

// deno-lint-ignore no-explicit-any
type Db = any;

export const CARENCIA_DIAS = 5;

export interface ResultadoBaixaAssinatura {
  aplicada: boolean;
  motivo: string;
  liberacao?: string;
}

function somarDias(data: string, dias: number) {
  const d = new Date(`${data}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + dias);
  return d.toISOString().slice(0, 10);
}

/** Fim do acesso: último dia do período + carência, às 23:59 de Brasília. */
export function acessoAte(periodoFim: string) {
  return new Date(`${somarDias(periodoFim, CARENCIA_DIAS)}T23:59:59-03:00`).toISOString();
}

export async function liberarAreaMembros(opts: {
  email: string;
  nome: string;
  whatsapp?: string | null;
  expiraEm: string;
  acao?: 'liberar' | 'revogar';
}): Promise<string> {
  const chave = Deno.env.get('AREA_MEMBROS_API_KEY');
  const base = Deno.env.get('AREA_MEMBROS_URL') ?? 'https://institutodespertamente.com.br';
  if (!chave) return 'AREA_MEMBROS_API_KEY ausente';
  try {
    const r = await fetch(`${base}/api/liberar-acesso`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: opts.email,
        nome: opts.nome,
        whatsapp: opts.whatsapp ?? undefined,
        produtoSlug: 'sociedade-idm',
        expiraEm: opts.expiraEm,
        acao: opts.acao ?? 'liberar',
      }),
      signal: AbortSignal.timeout(20_000),
    });
    const txt = await r.text();
    return r.ok ? 'liberado na área de membros' : `área de membros respondeu ${r.status}: ${txt.slice(0, 200)}`;
  } catch (e) {
    return `área de membros falhou: ${(e as Error).message}`;
  }
}

export async function baixarFaturaAssinatura(
  db: Db,
  opts: { faturaId: string; valorPagoCentavos: number; referencia: string; metodo: 'pix' | 'boleto' | 'cartao' | 'pix_automatico' },
): Promise<ResultadoBaixaAssinatura> {
  const { data: f, error } = await db
    .from('assinatura_faturas')
    .select('id, status, valor, periodo_fim, assinatura_id, assinaturas(id, nome, email, whatsapp, periodo_fim, plano_id, assinatura_planos(produto))')
    .eq('id', opts.faturaId)
    .maybeSingle();
  if (error) return { aplicada: false, motivo: `leitura falhou: ${error.message}` };
  if (!f) return { aplicada: false, motivo: 'fatura não encontrada' };
  if (f.status === 'paga') return { aplicada: false, motivo: 'fatura já estava paga' };

  const devido = Math.round(Number(f.valor) * 100);
  if (opts.valorPagoCentavos + 1 < devido) {
    return { aplicada: false, motivo: `valor menor que o devido: pago ${opts.valorPagoCentavos} x devido ${devido}` };
  }

  const agora = new Date().toISOString();
  const { data: atualizada, error: upErr } = await db
    .from('assinatura_faturas')
    .update({
      status: 'paga',
      pago_em: agora,
      valor_pago: opts.valorPagoCentavos / 100,
      metodo: opts.metodo,
      gateway_referencia: opts.referencia,
    })
    .eq('id', f.id)
    .in('status', ['aberta', 'expirada'])
    .select('id')
    .maybeSingle();
  if (upErr) return { aplicada: false, motivo: `baixa falhou: ${upErr.message}` };
  if (!atualizada) return { aplicada: false, motivo: 'outra baixa chegou antes' };

  const a = f.assinaturas;
  const periodoFim = a?.periodo_fim && a.periodo_fim > f.periodo_fim ? a.periodo_fim : f.periodo_fim;
  const ate = acessoAte(periodoFim);
  await db
    .from('assinaturas')
    .update({ status: 'ativa', periodo_fim: periodoFim, acesso_ate: ate })
    .eq('id', f.assinatura_id);

  let liberacao: string | undefined;
  if (a?.assinatura_planos?.produto === 'sociedade') {
    // Uma linha por assinatura: a 1ª fatura paga manda o e-mail "Compra
    // concluída" + WhatsApp; as renovações só estendem a validade.
    const r = await registrarAcessoCompra(db, {
      origem: 'sociedade',
      refId: f.assinatura_id,
      email: a.email,
      nome: a.nome,
      whatsapp: a.whatsapp,
      produtoSlug: 'sociedade-idm',
      produtoNome: 'Sociedade IDM',
      expiraEm: ate,
    });
    liberacao = r.ok ? 'liberado na área de membros' : `área de membros pendente: ${r.erros.join('; ')}`;
  }
  return { aplicada: true, motivo: `paga; acesso até ${ate}`, liberacao };
}
