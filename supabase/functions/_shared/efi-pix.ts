/**
 * Pix da Efí para vendas avulsas (workshop, produto de preço único).
 *
 * Mesmas regras aprendidas em `efi-cobranca-gerar` (26/11/2026), que é a
 * versão presa a parcela de aluno -- aquela continua como está:
 *
 *  - Cloudflare na frente da API devolve 403 "error code: 1010" pra
 *    User-Agent de cliente HTTP padrão. Todo fetch manda UA explícito.
 *  - A API Pix exige mTLS em TODA requisição, inclusive a de autenticação,
 *    e o Deno quer o certificado em PEM (não o .p12 que a Efí entrega).
 *  - PUT /v2/cob/{txid} é idempotente: chamar duas vezes com o mesmo txid
 *    não cria duas cobranças.
 *
 * TXID: 26 a 35 caracteres alfanuméricos (regra do BC). Quem chama decide
 * o formato -- e o formato é o que o webhook usa pra saber de quem é o Pix.
 * Parcela de aluno usa o uuid puro em hexadecimal (32 caracteres); venda de
 * workshop usa prefixo `ws` / `wu` + uuid. Como `w` não é hexadecimal, as
 * duas famílias nunca colidem.
 */

export type AmbienteEfi = 'homolog' | 'producao';

const UA = 'IDM-CRM/1.0';
const HOST: Record<AmbienteEfi, string> = {
  homolog: 'https://pix-h.api.efipay.com.br',
  producao: 'https://pix.api.efipay.com.br',
};

const sufixo = (a: AmbienteEfi) => (a === 'homolog' ? '_HOMOLOG' : '');

function deB64(s: string): string {
  return new TextDecoder().decode(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)));
}

/** Cliente HTTP com o certificado da conta (mTLS). Fechar com `.close()`. */
export function clienteEfiPix(amb: AmbienteEfi) {
  const cert = Deno.env.get(`EFI_CERT${sufixo(amb)}`) ?? Deno.env.get(`EFI_CERT${sufixo(amb)}_PEM_B64`);
  const key = Deno.env.get(`EFI_KEY${sufixo(amb)}`) ?? Deno.env.get(`EFI_KEY${sufixo(amb)}_PEM_B64`);
  if (!cert || !key) throw new Error(`certificado PEM da Efí ausente para ${amb}`);
  // deno-lint-ignore no-explicit-any
  return (Deno as any).createHttpClient({ cert: deB64(cert), key: deB64(key) });
}

// deno-lint-ignore no-explicit-any
export async function tokenEfiPix(client: any, amb: AmbienteEfi): Promise<string> {
  const id = Deno.env.get(`EFI_CLIENT_ID${sufixo(amb)}`);
  const secret = Deno.env.get(`EFI_CLIENT_SECRET${sufixo(amb)}`);
  if (!id || !secret) throw new Error(`credenciais da Efí ausentes para ${amb}`);
  const r = await fetch(`${HOST[amb]}/oauth/token`, {
    client,
    method: 'POST',
    headers: {
      Authorization: `Basic ${btoa(`${id}:${secret}`)}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'User-Agent': UA,
    },
    body: JSON.stringify({ grant_type: 'client_credentials' }),
    signal: AbortSignal.timeout(25_000),
  // deno-lint-ignore no-explicit-any
  } as any);
  const txt = await r.text();
  if (!r.ok) throw new Error(`oauth Efí ${r.status}: ${txt.slice(0, 200)}`);
  return JSON.parse(txt).access_token;
}

export interface CobrancaPixCriada {
  txid: string;
  copiaECola: string;
  qrCodeBase64: string | null;
  expiraEm: string;
}

/**
 * Cria (ou devolve, se já existir com este txid) uma cobrança Pix imediata.
 * Sem `devedor`: o BC não exige, e pedir CPF num ingresso de R$ 37 derruba
 * conversão à toa.
 */
export async function criarCobrancaPix(opts: {
  amb: AmbienteEfi;
  txid: string;
  valorCentavos: number;
  descricao: string;
  expiracaoSegundos?: number;
  /**
   * true = a cobrança com este txid JÁ EXISTE e só o valor/prazo mudam
   * (ex.: a pessoa voltou e marcou o bump). Usa PATCH, que revisa a mesma
   * cobrança -- o QR é dinâmico, então até um copia-e-cola antigo passa a
   * cobrar o valor novo. Nunca criar uma segunda cobrança para a mesma
   * compra: dois Pix vivos é pagamento em dobro esperando acontecer.
   */
  revisar?: boolean;
}): Promise<CobrancaPixCriada> {
  if (!/^[a-zA-Z0-9]{26,35}$/.test(opts.txid)) throw new Error(`txid fora do formato do BC: ${opts.txid}`);
  const chave = Deno.env.get(`EFI_PIX_CHAVE${sufixo(opts.amb)}`);
  if (!chave) throw new Error(`EFI_PIX_CHAVE${sufixo(opts.amb)} não configurada`);

  const expiracao = opts.expiracaoSegundos ?? 24 * 60 * 60;
  const client = clienteEfiPix(opts.amb);
  try {
    const t = await tokenEfiPix(client, opts.amb);
    const headers = {
      Authorization: `Bearer ${t}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
      'User-Agent': UA,
    };

    const corpo: Record<string, unknown> = {
      calendario: { expiracao },
      valor: { original: (opts.valorCentavos / 100).toFixed(2) },
      solicitacaoPagador: opts.descricao.slice(0, 140),
    };
    // A chave só vai na criação: o PATCH não aceita trocar a chave.
    if (!opts.revisar) corpo.chave = chave;

    const r = await fetch(`${HOST[opts.amb]}/v2/cob/${opts.txid}`, {
      client,
      method: opts.revisar ? 'PATCH' : 'PUT',
      headers,
      body: JSON.stringify(corpo),
      signal: AbortSignal.timeout(30_000),
    // deno-lint-ignore no-explicit-any
    } as any);
    const txt = await r.text();
    // deno-lint-ignore no-explicit-any
    let cob: any;
    try { cob = JSON.parse(txt); } catch { cob = { nao_json: txt.slice(0, 300) }; }
    if (!r.ok || !cob?.pixCopiaECola) {
      throw new Error(`Efí recusou a cobrança Pix (${r.status}): ${JSON.stringify(cob).slice(0, 300)}`);
    }

    // A imagem do QR vem de outro endpoint. No celular quase ninguém usa o
    // QR (não dá pra apontar a câmera pra própria tela), então falhar aqui
    // não derruba a venda: o copia-e-cola é o que importa.
    let qrCodeBase64: string | null = null;
    const locId = cob?.loc?.id;
    if (locId) {
      try {
        const q = await fetch(`${HOST[opts.amb]}/v2/loc/${locId}/qrcode`, {
          client, headers, signal: AbortSignal.timeout(15_000),
        // deno-lint-ignore no-explicit-any
        } as any);
        if (q.ok) {
          const qj = await q.json();
          qrCodeBase64 = typeof qj?.imagemQrcode === 'string' ? qj.imagemQrcode : null;
        }
      } catch { /* sem QR, segue com o copia-e-cola */ }
    }

    return {
      txid: cob.txid ?? opts.txid,
      copiaECola: cob.pixCopiaECola,
      qrCodeBase64,
      expiraEm: new Date(Date.now() + expiracao * 1000).toISOString(),
    };
  } finally {
    try { client.close(); } catch { /* ignora */ }
  }
}

/** Consulta de volta: a única fonte de verdade sobre um Pix pago. */
// deno-lint-ignore no-explicit-any
export async function consultarCobrancaPix(amb: AmbienteEfi, txid: string): Promise<any> {
  const client = clienteEfiPix(amb);
  try {
    const t = await tokenEfiPix(client, amb);
    const r = await fetch(`${HOST[amb]}/v2/cob/${encodeURIComponent(txid)}`, {
      client,
      headers: { Authorization: `Bearer ${t}`, Accept: 'application/json', 'User-Agent': UA },
      signal: AbortSignal.timeout(25_000),
    // deno-lint-ignore no-explicit-any
    } as any);
    if (!r.ok) throw new Error(`consulta Efí ${r.status}`);
    return await r.json();
  } finally {
    try { client.close(); } catch { /* ignora */ }
  }
}

/**
 * Derruba uma cobrança Pix que ficou aberta (ex.: a pessoa gerou o Pix,
 * desistiu e pagou no cartão). Sem isso, o QR antigo continua pagável e
 * vira pagamento em dobro. Só chamar DEPOIS que o outro meio aprovou.
 * Melhor esforço: devolve false em vez de lançar.
 */
export async function removerCobrancaPix(amb: AmbienteEfi, txid: string): Promise<boolean> {
  let client;
  try {
    client = clienteEfiPix(amb);
    const t = await tokenEfiPix(client, amb);
    const r = await fetch(`${HOST[amb]}/v2/cob/${encodeURIComponent(txid)}`, {
      client,
      method: 'PATCH',
      headers: {
        Authorization: `Bearer ${t}`, 'Content-Type': 'application/json',
        Accept: 'application/json', 'User-Agent': UA,
      },
      body: JSON.stringify({ status: 'REMOVIDA_PELO_USUARIO_RECEBEDOR' }),
      signal: AbortSignal.timeout(20_000),
    // deno-lint-ignore no-explicit-any
    } as any);
    return r.ok;
  } catch {
    return false;
  } finally {
    try { client?.close(); } catch { /* ignora */ }
  }
}

/** uuid -> txid de workshop. `ws` = ingresso (+bump), `wu` = upsell. */
export function txidWorkshop(inscricaoId: string, tipo: 'ingresso' | 'upsell'): string {
  return `${tipo === 'ingresso' ? 'ws' : 'wu'}${inscricaoId.replace(/-/g, '')}`;
}

/** txid de workshop -> { inscricaoId, tipo }. null se não for de workshop. */
export function lerTxidWorkshop(txid: string): { inscricaoId: string; tipo: 'ingresso' | 'upsell' } | null {
  const m = /^(ws|wu)([0-9a-f]{32})$/i.exec(txid);
  if (!m) return null;
  const h = m[2].toLowerCase();
  return {
    tipo: m[1].toLowerCase() === 'ws' ? 'ingresso' : 'upsell',
    inscricaoId: `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`,
  };
}

/** uuid da fatura de assinatura -> txid. Prefixo `as` (o `s` não é hexadecimal, então não colide com parcela). */
export function txidAssinatura(faturaId: string): string {
  return `as${faturaId.replace(/-/g, '')}`;
}

/** txid de assinatura -> id da fatura. null se não for de assinatura. */
export function lerTxidAssinatura(txid: string): string | null {
  const m = /^as([0-9a-f]{32})$/i.exec(txid);
  if (!m) return null;
  const h = m[1].toLowerCase();
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
