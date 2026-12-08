/**
 * Pós-compra → área de membros (08/12/2026). Um lugar só, chamado na baixa de
 * todo checkout do Instituto (Mapa 2027, workshop, Sociedade IDM).
 *
 * O que faz, nesta ordem, para cada compra aprovada:
 *  1. grava/atualiza a linha em `membros_acessos_compra` (origem + pedido +
 *     produto) -- é a memória do que já foi feito;
 *  2. chama /api/liberar-acesso da área de membros: cria a conta com o e-mail
 *     da compra (ou reaproveita a que já existe), matricula no produto e
 *     grava as entregas pessoais (links do mapa, grupo, sala). Sem expiraEm =
 *     acesso para sempre;
 *  3. manda o e-mail "Compra concluída" com o link de primeiro acesso
 *     (/api/entrar-direto: não expira e cai em "criar sua senha");
 *  4. manda o WhatsApp (número do Financeiro, mesmo padrão de
 *     membros-liberar-acesso-aluno), se tiver número.
 *
 * A conta é a do e-mail: quem depois usar "criar conta" ou "esqueci a senha"
 * com o mesmo e-mail cai nela e já enxerga o que comprou.
 *
 * Nunca desfaz a baixa: falhou, grava o erro e o varredor
 * (`membros-acesso-compra`, cron a cada 5 min) tenta de novo.
 * Cada envio é "reservado" com UPDATE ... WHERE x_em IS NULL antes de sair,
 * então webhook + polling + cron juntos não mandam duas vezes.
 */

// deno-lint-ignore no-explicit-any
type Db = any;

export const SITE_MEMBROS = 'https://institutodespertamente.com.br';
export const MAX_TENTATIVAS = 8;

export interface Entrega {
  titulo: string;
  url: string;
}

export interface AcessoCompra {
  origem: 'mapa2027' | 'workshop' | 'sociedade' | string;
  refId: string;
  email: string;
  nome: string;
  whatsapp?: string | null;
  produtoSlug: string;
  produtoNome: string;
  entregas?: Entrega[];
  expiraEm?: string | null;
  enviarEmail?: boolean;
  enviarWhatsapp?: boolean;
}

const encoder = new TextEncoder();
async function hmacHex(value: string, secret: string) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const bytes = await crypto.subtle.sign('HMAC', key, encoder.encode(value));
  return Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Link de primeiro acesso: não expira, entra, cai na tela de criar senha e,
 * depois dela, em `next` (o produto comprado). `next` fica fora da chave e a
 * área de membros só aceita caminho interno.
 */
export async function linkPrimeiroAcesso(email: string, next?: string): Promise<string> {
  const secret = Deno.env.get('AREA_MEMBROS_API_KEY');
  const e = email.trim().toLowerCase();
  if (!secret) return `${SITE_MEMBROS}/forgot-password`;
  const chave = await hmacHex(`entrar-direto:${e}`, secret);
  const n = next && next.startsWith('/') && !next.startsWith('//') ? `&next=${encodeURIComponent(next)}` : '';
  return `${SITE_MEMBROS}/api/entrar-direto?email=${encodeURIComponent(e)}&chave=${chave}${n}`;
}

/** Página do produto na área de membros. */
export const paginaProduto = (slug: string) => `/cursos/${slug}`;

const esc = (s: string) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

/** Bloco "sua área de membros" para embutir em outro e-mail (ex.: o do Mapa 2027). */
export function blocoAreaMembrosHtml(email: string, link: string) {
  return `<div style="margin:22px 0;padding:18px;border:1px solid #c9a45c55;border-radius:12px">
<p style="margin:0 0 8px;font-weight:bold">Seu acesso está na área de membros</p>
<p style="margin:0 0 12px;line-height:1.6;font-size:14px">Tudo o que você comprou fica guardado na área de membros do Instituto, com o e-mail <b>${esc(email)}</b>. No primeiro acesso você cria a sua senha e já cai no seu material:</p>
<p style="margin:0"><a href="${link}" style="display:inline-block;background:#FFB800;color:#0D1638;padding:12px 20px;border-radius:999px;text-decoration:none;font-weight:bold">Criar minha senha e entrar</a></p>
</div>`;
}

export function emailCompraHtml(p: { nome: string; email: string; produtoNome: string; link: string; entregas: Entrega[] }) {
  const primeiro = esc((p.nome || '').trim().split(/\s+/)[0] || 'Olá');
  const itens = p.entregas.length
    ? `<p style="margin:0 0 8px 0;font-size:15px;line-height:24px;color:#3d4457;">Lá dentro você também encontra:</p><ul style="margin:0 0 16px 18px;padding:0;font-size:15px;line-height:24px;color:#3d4457;">${p.entregas.map((e) => `<li>${esc(e.titulo)}</li>`).join('')}</ul>`
    : '';
  return `<!DOCTYPE html>
<html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="color-scheme" content="light only"><title>Compra concluída</title></head>
<body style="margin:0;padding:0;background-color:#0D1638;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;color:transparent;">Compra concluída. Crie sua senha e acesse a área de membros.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#0D1638" style="background-color:#0D1638;"><tr><td align="center" style="padding:32px 16px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
<tr><td align="center" style="padding:8px 0 24px 0;">
<img src="${SITE_MEMBROS}/despertamente-simbolo-branco.png" width="64" alt="Instituto Despertamente" style="display:block;border:0;height:auto;width:64px;">
<div style="font-family:Georgia,'Times New Roman',serif;font-size:13px;letter-spacing:3px;text-transform:uppercase;color:#FFB800;margin-top:14px;">Instituto Despertamente</div>
</td></tr>
<tr><td bgcolor="#F6F0E6" style="background-color:#F6F0E6;border-radius:20px;padding:40px 36px;font-family:Arial,Helvetica,sans-serif;">
<div style="font-size:12px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#1f8a4c;margin:0 0 12px 0;">&#10003; Compra concluída</div>
<h1 style="margin:0 0 20px 0;font-family:Georgia,'Times New Roman',serif;font-size:28px;line-height:34px;color:#0D1638;font-weight:bold;">${primeiro}, seu acesso a ${esc(p.produtoNome)} está liberado</h1>
<p style="margin:0 0 16px 0;font-size:16px;line-height:26px;color:#3d4457;">Seu pagamento foi aprovado e a sua conta na área de membros do Instituto Despertamente já está pronta, com o e-mail <b>${esc(p.email)}</b>.</p>
<p style="margin:0 0 16px 0;font-size:16px;line-height:26px;color:#3d4457;">No primeiro acesso, clique no botão abaixo e crie a sua senha. Depois é só entrar em <a href="${SITE_MEMBROS}/login" style="color:#0D1638;">institutodespertamente.com.br/login</a> com este e-mail.</p>
${itens}
<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:28px 0 24px 0;"><tr><td align="center" bgcolor="#FFB800" style="background-color:#FFB800;border-radius:12px;">
<a href="${p.link}" target="_blank" style="display:inline-block;padding:16px 34px;font-family:Arial,Helvetica,sans-serif;font-size:16px;font-weight:bold;color:#0D1638;text-decoration:none;border-radius:12px;">Criar minha senha e entrar</a>
</td></tr></table>
<p style="margin:0 0 8px 0;font-size:13px;line-height:20px;color:#6b7280;">Se o botão não funcionar, copie e cole este link no navegador:</p>
<p style="margin:0 0 24px 0;font-size:12px;line-height:18px;color:#6b7280;word-break:break-all;"><a href="${p.link}" style="color:#6b7280;">${p.link}</a></p>
<div style="border-top:1px solid #e3d9c6;padding-top:18px;font-size:13px;line-height:20px;color:#6b7280;">Esqueceu a senha depois? Use "Esqueci a senha" na tela de login com este mesmo e-mail. O link acima é pessoal: não compartilhe.</div>
</td></tr>
<tr><td align="center" style="padding:28px 12px 8px 12px;font-family:Arial,Helvetica,sans-serif;">
<p style="margin:0 0 6px 0;font-size:13px;line-height:20px;color:#aab1c8;">Precisa de ajuda? Responda este e-mail ou fale com a nossa equipe.</p>
<p style="margin:0 0 6px 0;font-size:12px;line-height:18px;color:#7f88a8;">Este e-mail foi enviado para ${esc(p.email)}.</p>
<p style="margin:0;font-size:12px;line-height:18px;color:#7f88a8;">&copy; 2026 Instituto Despertamente &middot; <a href="${SITE_MEMBROS}" style="color:#FFB800;text-decoration:none;">institutodespertamente.com.br</a></p>
</td></tr>
</table></td></tr></table>
</body></html>`;
}

async function liberarNaArea(row: Db): Promise<string | null> {
  const chave = Deno.env.get('AREA_MEMBROS_API_KEY');
  const base = (Deno.env.get('AREA_MEMBROS_URL') ?? SITE_MEMBROS).replace(/\/$/, '');
  if (!chave) return 'AREA_MEMBROS_API_KEY ausente';
  try {
    const r = await fetch(`${base}/api/liberar-acesso`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: row.email,
        nome: row.nome,
        whatsapp: row.whatsapp ?? undefined,
        produtoSlug: row.produto_slug,
        expiraEm: row.expira_em ?? undefined,
        entregas: row.entregas ?? [],
        origem: row.origem,
        refId: row.ref_id,
      }),
      signal: AbortSignal.timeout(20_000),
    });
    if (r.ok) return null;
    return `área de membros ${r.status}: ${(await r.text()).slice(0, 200)}`;
  } catch (e) {
    return `área de membros falhou: ${(e as Error).message}`;
  }
}

async function enviarEmail(db: Db, row: Db): Promise<string | null> {
  const link = await linkPrimeiroAcesso(row.email, paginaProduto(row.produto_slug));
  try {
    const { data, error } = await db.functions.invoke('email-enviar', {
      body: {
        to: row.email,
        to_name: row.nome || undefined,
        subject: `Compra concluída: seu acesso a ${row.produto_nome}`,
        html: emailCompraHtml({ nome: row.nome, email: row.email, produtoNome: row.produto_nome, link, entregas: row.entregas ?? [] }),
      },
    });
    const erro = error?.message ?? (data as { error?: string } | null)?.error;
    return erro ? `e-mail: ${erro}` : null;
  } catch (e) {
    return `e-mail: ${(e as Error).message}`;
  }
}

async function enviarWhatsapp(db: Db, row: Db): Promise<string | null> {
  const primeiro = String(row.nome ?? '').trim().split(/\s+/)[0];
  const mensagem = `Oi${primeiro ? ', ' + primeiro : ''}! 💛\n\nCompra concluída! Seu acesso a *${row.produto_nome}* já está liberado na área de membros do Instituto Despertamente.\n\nTe mandamos um e-mail em *${row.email}* com o link pra criar sua senha e entrar. Não achou? Olha também o spam/promoções 🙏\n\nDepois é só entrar em ${SITE_MEMBROS}/login com esse e-mail.`;
  try {
    const financeiroKey = Deno.env.get('FINANCEIRO_INSTANCE_KEY') ?? 'financeiro-only-idm-2026';
    const { data, error } = await db.functions.invoke('wpp-enviar', {
      body: { numero: row.whatsapp, mensagem, instance_name: 'Financeiro IDM', typing_delay_ms: 1000 },
      headers: { 'x-financeiro-key': financeiroKey },
    });
    const erro = error?.message ?? (data as { ok?: boolean; error?: string } | null)?.error;
    return !data?.ok && erro ? `whatsapp: ${erro}` : null;
  } catch (e) {
    return `whatsapp: ${(e as Error).message}`;
  }
}

/** Reserva um envio: só quem conseguir carimbar a coluna (ainda nula) envia. */
async function reservar(db: Db, id: string, coluna: 'email_em' | 'wpp_em') {
  const { data } = await db.from('membros_acessos_compra')
    .update({ [coluna]: new Date().toISOString() }).eq('id', id).is(coluna, null).select('id');
  return !!data?.length;
}

/** Faz o que falta para uma linha. Devolve o resumo (para log/teste). */
export async function processarAcessoCompra(db: Db, row: Db) {
  const erros: string[] = [];
  const agora = () => new Date().toISOString();

  // Liberar sempre que ainda não liberou OU a validade mudou (Sociedade renova).
  if (!row.liberado_em || row._reliberar) {
    const erro = await liberarNaArea(row);
    if (erro) erros.push(erro);
    else await db.from('membros_acessos_compra').update({ liberado_em: agora() }).eq('id', row.id);
  }
  const liberado = !!row.liberado_em || !erros.length;

  // E-mail e WhatsApp só depois de a conta existir (o link de primeiro acesso depende dela).
  if (liberado && row.enviar_email && !row.email_em && await reservar(db, row.id, 'email_em')) {
    const erro = await enviarEmail(db, row);
    if (erro) {
      erros.push(erro);
      await db.from('membros_acessos_compra').update({ email_em: null }).eq('id', row.id);
    }
  }
  if (liberado && row.enviar_whatsapp && row.whatsapp && !row.wpp_em && await reservar(db, row.id, 'wpp_em')) {
    const erro = await enviarWhatsapp(db, row);
    // WhatsApp que falhou não volta para a fila: e-mail é o canal garantido,
    // e reenviar WhatsApp a cada 5 min é pior que não mandar.
    if (erro) erros.push(erro);
  }

  await db.from('membros_acessos_compra').update({
    erro: erros.length ? erros.join(' | ').slice(0, 1000) : null,
    tentativas: (row.tentativas ?? 0) + (erros.length ? 1 : 0),
    atualizado_em: agora(),
  }).eq('id', row.id);

  return { id: row.id, ok: !erros.length, erros };
}

/**
 * Registra a compra e já tenta liberar + avisar. Nunca lança: a baixa de quem
 * chama não pode cair por causa disso.
 */
export async function registrarAcessoCompra(db: Db, a: AcessoCompra) {
  try {
    const email = a.email.trim().toLowerCase();
    if (!email || !a.produtoSlug) return { ok: false, erros: ['sem e-mail ou produto'] };
    const { data: antes } = await db.from('membros_acessos_compra')
      .select('*').eq('origem', a.origem).eq('ref_id', a.refId).eq('produto_slug', a.produtoSlug).maybeSingle();

    const dados = {
      origem: a.origem,
      ref_id: a.refId,
      email,
      nome: a.nome,
      whatsapp: a.whatsapp ? String(a.whatsapp).replace(/\D/g, '') || null : null,
      produto_slug: a.produtoSlug,
      produto_nome: a.produtoNome,
      entregas: a.entregas ?? [],
      expira_em: a.expiraEm ?? null,
      enviar_email: a.enviarEmail !== false,
      enviar_whatsapp: a.enviarWhatsapp !== false,
      atualizado_em: new Date().toISOString(),
    };
    const { data: row, error } = await db.from('membros_acessos_compra')
      .upsert(dados, { onConflict: 'origem,ref_id,produto_slug' }).select('*').single();
    if (error) return { ok: false, erros: [`gravar: ${error.message}`] };

    const mudou = antes && (
      (antes.expira_em ?? null) !== (row.expira_em ?? null) ||
      JSON.stringify(antes.entregas ?? []) !== JSON.stringify(row.entregas ?? [])
    );
    return await processarAcessoCompra(db, { ...row, _reliberar: !!mudou });
  } catch (e) {
    console.error('membros-compra', (e as Error).message);
    return { ok: false, erros: [(e as Error).message] };
  }
}

/** Varredor: refaz o que falhou nas últimas 2 semanas. */
export async function varrerAcessosCompra(db: Db, limite = 30) {
  const desde = new Date(Date.now() - 14 * 24 * 3600 * 1000).toISOString();
  const { data } = await db.from('membros_acessos_compra')
    .select('*')
    .gt('criado_em', desde)
    .lt('tentativas', MAX_TENTATIVAS)
    .or('liberado_em.is.null,and(enviar_email.eq.true,email_em.is.null)')
    .order('criado_em')
    .limit(limite);
  const out = [];
  for (const row of data ?? []) out.push(await processarAcessoCompra(db, row));
  return out;
}
