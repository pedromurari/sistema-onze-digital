/**
 * Cartão das assinaturas pelo Mercado Pago (03/12/2026, decisão do Pedro:
 * cartão no MP, que já cobra as formações e os workshops; Pix e boleto
 * seguem na Efí).
 *
 *  - Plano mensal: assinatura do MP (preapproval) com o cartão tokenizado no
 *    navegador pelo Brick. O MP cobra sozinho todo mês; quem dá baixa é
 *    `consultarCartao` (chamada pelo checkout enquanto a pessoa espera e
 *    pela rotina diária), conferindo os pagamentos autorizados na API.
 *  - Plano anual: um pagamento único no cartão, em até 12x.
 *
 * Ambiente acompanha a Efí: homologação usa as credenciais de teste do MP.
 * O número do cartão nunca passa por aqui, só o token do Brick.
 */
import { AMB, somarDias, somarMeses } from './assinatura-cobranca.ts';
import { baixarFaturaAssinatura } from './assinatura-baixa.ts';

// deno-lint-ignore no-explicit-any
type Db = any;

const API = 'https://api.mercadopago.com';
export const MP_TOKEN = () => Deno.env.get(AMB === 'producao' ? 'MP_ACCESS_TOKEN' : 'MP_ACCESS_TOKEN_TEST') ?? '';
export const MP_PUBLIC = () => Deno.env.get(AMB === 'producao' ? 'MP_PUBLIC_KEY' : 'MP_PUBLIC_KEY_TEST') ?? '';

async function mp(caminho: string, init: RequestInit = {}) {
  const r = await fetch(`${API}${caminho}`, {
    ...init,
    headers: { Authorization: `Bearer ${MP_TOKEN()}`, 'Content-Type': 'application/json', ...(init.headers ?? {}) },
    signal: AbortSignal.timeout(30_000),
  });
  // deno-lint-ignore no-explicit-any
  const j: any = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(`Mercado Pago ${r.status}: ${String(j?.message ?? j?.error ?? '').slice(0, 200)}`);
  return j;
}

export type DadosCartao = { token: string; payment_method_id?: string; issuer_id?: string | number; installments?: number; cpf?: string };

/** Primeira cobrança no cartão: assinatura mensal (preapproval) ou pagamento anual. */
// deno-lint-ignore no-explicit-any
export async function cobrarCartao(db: Db, assinatura: any, plano: any, fatura: any, cartao: DadosCartao): Promise<'aprovado' | 'pendente' | 'recusado'> {
  if (!cartao?.token) throw new Error('cartão sem token');
  if (plano.meses === 1) {
    const pre = await mp('/preapproval', {
      method: 'POST',
      body: JSON.stringify({
        reason: `${plano.nome} - Instituto Despertamente`,
        external_reference: assinatura.id,
        payer_email: assinatura.email,
        card_token_id: cartao.token,
        status: 'authorized',
        back_url: 'https://plataforma-terapeutas-snowy.vercel.app/dashboard/overview',
        auto_recurring: { frequency: 1, frequency_type: 'months', transaction_amount: Number(plano.valor), currency_id: 'BRL' },
      }),
    });
    await db.from('assinaturas').update({ metodo: 'cartao', mp_preapproval_id: String(pre.id) }).eq('id', assinatura.id);
    await db.from('assinatura_faturas').update({ metodo: 'cartao' }).eq('id', fatura.id);
    // A 1ª cobrança da assinatura do MP sai em seguida; confere já.
    const r = await consultarCartao(db, { ...assinatura, mp_preapproval_id: String(pre.id) });
    if (r.pagas > 0) return 'aprovado';
    return pre.status === 'authorized' ? 'pendente' : 'recusado';
  }

  // Anual: um pagamento, parcelado pelo emissor.
  const [primeiro, ...resto] = String(assinatura.nome).split(/\s+/);
  const cpf = String(cartao.cpf ?? assinatura.cpf ?? '').replace(/\D/g, '');
  const pag = await mp('/v1/payments', {
    method: 'POST',
    headers: { 'X-Idempotency-Key': `as-${fatura.id}` },
    body: JSON.stringify({
      transaction_amount: Number(fatura.valor),
      description: `${plano.nome} - Instituto Despertamente`,
      statement_descriptor: 'IDM DESPERTAWEB',
      token: cartao.token,
      payment_method_id: cartao.payment_method_id,
      issuer_id: cartao.issuer_id || undefined,
      installments: Math.min(Math.max(1, Number(cartao.installments) || 1), plano.parcelas_cartao ?? 1),
      external_reference: `as_${fatura.id}`,
      payer: { email: assinatura.email, first_name: primeiro, last_name: resto.join(' ') || primeiro, ...(cpf.length === 11 ? { identification: { type: 'CPF', number: cpf } } : {}) },
    }),
  });
  await db.from('assinatura_faturas').update({ metodo: 'cartao', gateway_referencia: `mp:${pag.id}` }).eq('id', fatura.id);
  await db.from('assinaturas').update({ metodo: 'cartao' }).eq('id', assinatura.id);
  if (pag.status === 'approved') {
    await baixarFaturaAssinatura(db, { faturaId: fatura.id, valorPagoCentavos: Math.round(Number(pag.transaction_amount) * 100), referencia: `mp:${pag.id}`, metodo: 'cartao' });
    return 'aprovado';
  }
  return pag.status === 'rejected' ? 'recusado' : 'pendente';
}

/**
 * Confere no MP as cobranças aprovadas de uma assinatura mensal no cartão e
 * dá baixa em cada uma que ainda não está no sistema: a mais antiga paga a
 * fatura aberta; as seguintes criam a fatura do período seguinte já paga.
 */
// deno-lint-ignore no-explicit-any
export async function consultarCartao(db: Db, assinatura: any): Promise<{ pagas: number }> {
  if (!assinatura.mp_preapproval_id) return { pagas: 0 };
  const busca = await mp(`/authorized_payments/search?preapproval_id=${encodeURIComponent(assinatura.mp_preapproval_id)}`);
  // deno-lint-ignore no-explicit-any
  const aprovadas = (busca?.results ?? []).filter((p: any) => p?.payment?.status === 'approved' || p?.status === 'processed')
    // deno-lint-ignore no-explicit-any
    .sort((a: any, b: any) => String(a.date_created).localeCompare(String(b.date_created)));
  let pagas = 0;
  for (const p of aprovadas) {
    const ref = `mp:${p.payment?.id ?? p.id}`;
    const { data: ja } = await db.from('assinatura_faturas').select('id').eq('gateway_referencia', ref).maybeSingle();
    if (ja) continue;
    const valor = Math.round(Number(p.transaction_amount ?? p.payment?.transaction_amount ?? 0) * 100);
    let { data: aberta } = await db
      .from('assinatura_faturas').select('*').eq('assinatura_id', assinatura.id).eq('status', 'aberta')
      .order('periodo_inicio').limit(1).maybeSingle();
    if (!aberta) {
      const { data: atual } = await db.from('assinaturas').select('periodo_fim, plano_id, assinatura_planos(meses, valor)').eq('id', assinatura.id).single();
      const inicio = atual?.periodo_fim ? somarDias(atual.periodo_fim, 1) : new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
      const ins = await db.from('assinatura_faturas').insert({
        assinatura_id: assinatura.id,
        periodo_inicio: inicio,
        periodo_fim: somarDias(somarMeses(inicio, atual?.assinatura_planos?.meses ?? 1), -1),
        valor: atual?.assinatura_planos?.valor ?? valor / 100,
        vencimento: inicio,
        metodo: 'cartao',
      }).select('*').single();
      if (ins.error) continue;
      aberta = ins.data;
    }
    const r = await baixarFaturaAssinatura(db, { faturaId: aberta.id, valorPagoCentavos: valor, referencia: ref, metodo: 'cartao' });
    if (r.aplicada) pagas++;
  }
  return { pagas };
}
