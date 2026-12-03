/**
 * Cobrança das faturas de assinatura na Efí (Pix e boleto) -- 02/12/2026.
 * Usado por `assinatura-checkout` (1ª fatura) e `assinatura-rotina`
 * (renovação). Ambiente: homologação até ASSINATURA_EFI_AMBIENTE=producao.
 */
import { criarCobrancaPix, removerCobrancaPix, txidAssinatura, type AmbienteEfi } from './efi-pix.ts';

export const AMB: AmbienteEfi = Deno.env.get('ASSINATURA_EFI_AMBIENTE') === 'producao' ? 'producao' : 'homolog';
export const UA = 'IDM-CRM/1.0';
export const COB = { homolog: 'https://cobrancas-h.api.efipay.com.br', producao: 'https://cobrancas.api.efipay.com.br' };
export const PIX_VALIDADE_S = 3 * 24 * 60 * 60;


export function hojeSP() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo' }).format(new Date());
}
export function somarMeses(data: string, meses: number) {
  const [a, m, d] = data.split('-').map(Number);
  const alvo = new Date(Date.UTC(a, m - 1 + meses, 1));
  const ultimo = new Date(Date.UTC(alvo.getUTCFullYear(), alvo.getUTCMonth() + 1, 0)).getUTCDate();
  alvo.setUTCDate(Math.min(d, ultimo));
  return alvo.toISOString().slice(0, 10);
}
export function somarDias(data: string, dias: number) {
  const x = new Date(`${data}T00:00:00Z`);
  x.setUTCDate(x.getUTCDate() + dias);
  return x.toISOString().slice(0, 10);
}
export function diasUteis(n: number) {
  let d = hojeSP();
  let restam = n;
  while (restam > 0) {
    d = somarDias(d, 1);
    const dow = new Date(`${d}T12:00:00Z`).getUTCDay();
    if (dow !== 0 && dow !== 6) restam--;
  }
  return d;
}

export async function tokenCobrancas(): Promise<string> {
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
export async function gerarCobranca(db: Db, fatura: any, assinatura: any, plano: any, metodo: 'pix' | 'boleto') {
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
