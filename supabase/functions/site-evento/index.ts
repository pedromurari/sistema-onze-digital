/**
 * site-evento
 * Rastreamento próprio do site institucional (institutodespertamente.com.br) e das páginas
 * públicas de checkout (sistema.institutodespertamente.com.br). Recebe um lote de eventos do
 * navegador, grava em `site_eventos` e, quando o evento tem par no Meta
 * (`meta_evento`), repassa pela API de Conversões com o MESMO event_id que o
 * pixel do navegador usou -- a Meta deduplica.
 *
 * POR QUE EXISTE (02/12/2026): Pedro perguntou como foram as campanhas do dia
 * e o sistema não sabia responder -- só tinha o PageView do pixel, sem página,
 * sem clique, sem formulário, sem campanha. Agora cada passo do funil fica
 * gravado aqui, com UTM e identificador do visitante, e o Meta recebe sinal de
 * todos os passos (não só da compra) pelo servidor, que bloqueador não derruba.
 *
 * Corpo enviado como text/plain (sendBeacon não faz preflight de CORS):
 *   { eventos: [ { evento, visitante_id, sessao_id, pagina, host?, rotulo?, destino?,
 *       referrer?, dispositivo?, utm?: {source,medium,campaign,content,term},
 *       primeiro_toque?, fbclid?, gclid?, fbp?, fbc?, event_id?, meta_evento?, meta_params?,
 *       pessoa?: {nome,email,whatsapp}, valor?, pedido_id?, meta? } ] }
 *
 * Público (verify_jwt = false). Só aceita origem dos nossos domínios.
 */
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const PIXEL_ID = '1472969447740954';
const GRAPH = 'v21.0';

const EVENTOS = new Set([
  'page_view', 'view_content', 'cta_click', 'whatsapp_click', 'checkout_click', 'form_start', 'form_submit',
  'checkout_view', 'checkout_submit', 'purchase', 'scroll_25', 'scroll_50', 'scroll_75', 'scroll_90',
  'video_play', 'video_som', 'video_25', 'video_50', 'video_75', 'video_100',
  'tempo_30s', 'tempo_60s', 'tempo_180s',
  // Mapa 2027 (09/12/2026): funil da VSL e da página longa.
  'vsl_cena', 'vsl_progresso', 'vsl_som', 'vsl_nome', 'vsl_saida', 'vsl_pulou', 'plano_escolhido', 'secao_vista', 'calculo_ano',
]);

// Eventos que podem ir pro Meta. Padrão + alguns personalizados úteis pra
// público de remarketing e otimização (ex: quem rolou 75% da página).
const META_PERMITIDOS = new Set([
  'PageView', 'ViewContent', 'Contact', 'Lead', 'CompleteRegistration', 'InitiateCheckout',
  'AddPaymentInfo', 'Purchase', 'Schedule', 'SubmitApplication',
  'CliqueWhatsApp', 'CliqueCheckout', 'Rolou75', 'Assistiu50', 'Assistiu100', 'Tempo60s',
  'VslNome', 'CalculouAno',
]);

// Páginas que também alimentam o dataset da conta "IDM Pelo Brasil" (PIXEL - Presencial NPA),
// pra rodar a mesma oferta em duas contas de anúncio. Token próprio (gerado pelo Pedro em 09/12/2026).
const PIXEL_EXTRA = { id: '1165211125501519', token: 'MAPA2027_META_CAPI_TOKEN_NPA', paginas: /^\/mapa-2027(\/|$)/ };

function origemPermitida(origin: string | null): boolean {
  if (!origin) return false;
  try {
    const h = new URL(origin).hostname;
    return h === 'idmpsi.com.br' || h.endsWith('.idmpsi.com.br') || h === 'localhost' ||
      h === '127.0.0.1' || h.endsWith('.vercel.app') ||
      h === 'institutodespertamente.com.br' || h.endsWith('.institutodespertamente.com.br') ||
      h === 'seunumerologo.com.br' || h.endsWith('.seunumerologo.com.br');
  } catch { return false; }
}

function cors(origin: string | null) {
  return {
    'Access-Control-Allow-Origin': origin && origemPermitida(origin) ? origin : 'https://institutodespertamente.com.br',
    'Access-Control-Allow-Headers': 'content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Vary': 'Origin',
  };
}

const txt = (v: unknown, max = 300): string | null => {
  if (typeof v !== 'string') return null;
  const s = v.trim();
  return s ? s.slice(0, max) : null;
};

async function sha256(v: string): Promise<string> {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(v));
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function telefoneE164(raw: string): string | null {
  const d = raw.replace(/\D/g, '');
  if (d.length === 12 || d.length === 13) return d;
  if (d.length === 10 || d.length === 11) return `55${d}`;
  return null;
}

const BOT = /bot|crawl|spider|slurp|facebookexternalhit|lighthouse|headless|preview|vercel-screenshot|pingdom|uptime/i;

Deno.serve(async (req) => {
  const origin = req.headers.get('origin');
  const headers = cors(origin);
  if (req.method === 'OPTIONS') return new Response('ok', { headers });
  if (req.method !== 'POST') return new Response('use POST', { status: 405, headers });
  if (!origemPermitida(origin)) return new Response('origem não permitida', { status: 403, headers });

  const ua = req.headers.get('user-agent') ?? '';
  if (BOT.test(ua)) return new Response(JSON.stringify({ ok: true, ignorado: 'bot' }), { headers });

  let corpo: { eventos?: unknown[] };
  try { corpo = JSON.parse(await req.text()); } catch { return new Response('corpo inválido', { status: 400, headers }); }
  const lista = Array.isArray(corpo?.eventos) ? corpo.eventos.slice(0, 30) : [];
  if (!lista.length) return new Response(JSON.stringify({ ok: true, gravados: 0 }), { headers });

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || undefined;
  const linhas: Record<string, unknown>[] = [];
  const paraMeta: Record<string, unknown>[] = [];
  const paraMetaExtra: Record<string, unknown>[] = [];

  for (const bruto of lista) {
    const e = bruto as Record<string, any>;
    const evento = txt(e.evento, 40);
    const visitante = txt(e.visitante_id, 80);
    const sessao = txt(e.sessao_id, 80);
    const pagina = txt(e.pagina, 300);
    if (!evento || !EVENTOS.has(evento) || !visitante || !sessao || !pagina) continue;

    const utm = (e.utm && typeof e.utm === 'object') ? e.utm : {};
    const pessoa = (e.pessoa && typeof e.pessoa === 'object') ? e.pessoa : {};
    const email = txt(pessoa.email, 200)?.toLowerCase() ?? null;
    const whatsapp = txt(pessoa.whatsapp, 40) ? telefoneE164(pessoa.whatsapp) : null;
    const metaEvento = txt(e.meta_evento, 40);
    const eventId = txt(e.event_id, 100);
    const valor = typeof e.valor === 'number' && isFinite(e.valor) ? Math.round(e.valor * 100) / 100 : null;

    linhas.push({
      visitante_id: visitante, sessao_id: sessao, evento, pagina,
      host: txt(e.host, 120), rotulo: txt(e.rotulo, 200), destino: txt(e.destino, 500),
      referrer: txt(e.referrer, 500), dispositivo: txt(e.dispositivo, 20),
      utm_source: txt(utm.source, 120), utm_medium: txt(utm.medium, 120), utm_campaign: txt(utm.campaign, 200),
      utm_content: txt(utm.content, 200), utm_term: txt(utm.term, 200),
      fbclid: txt(e.fbclid, 300), gclid: txt(e.gclid, 300), fbp: txt(e.fbp, 120), fbc: txt(e.fbc, 400),
      event_id: eventId, meta_evento: metaEvento,
      contato_email: email && email.includes('@') ? email : null, contato_whatsapp: whatsapp,
      valor, pedido_id: txt(e.pedido_id, 80),
      primeiro_toque: (e.primeiro_toque && typeof e.primeiro_toque === 'object') ? e.primeiro_toque : null,
      meta: (e.meta && typeof e.meta === 'object') ? e.meta : null,
    });

    if (metaEvento && eventId && META_PERMITIDOS.has(metaEvento)) {
      const user_data: Record<string, unknown> = {
        client_user_agent: ua || undefined,
        client_ip_address: ip,
        external_id: [await sha256(visitante)],
        country: [await sha256('br')],
      };
      if (txt(e.fbp, 120)) user_data.fbp = txt(e.fbp, 120);
      if (txt(e.fbc, 400)) user_data.fbc = txt(e.fbc, 400);
      if (email && email.includes('@')) user_data.em = [await sha256(email)];
      if (whatsapp) user_data.ph = [await sha256(whatsapp)];
      const nome = txt(pessoa.nome, 120)?.toLowerCase().split(/\s+/) ?? [];
      if (nome[0]) user_data.fn = [await sha256(nome[0])];
      if (nome.length > 1) user_data.ln = [await sha256(nome[nome.length - 1])];

      const custom = (e.meta_params && typeof e.meta_params === 'object') ? { ...e.meta_params } : {};
      if (utm.campaign) custom.utm_campaign = String(utm.campaign).slice(0, 100);
      const evMeta = {
        event_name: metaEvento,
        event_time: Math.floor(Date.now() / 1000),
        event_id: eventId,
        action_source: 'website',
        event_source_url: txt(e.url, 500) ?? `https://${txt(e.host, 120) ?? 'institutodespertamente.com.br'}${pagina}`,
        user_data,
        custom_data: custom,
      };
      paraMeta.push(evMeta);
      if (PIXEL_EXTRA.paginas.test(pagina)) paraMetaExtra.push(evMeta);
    }
  }

  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  let metaOk: boolean | null = null;
  const token = Deno.env.get('CURSO_META_CAPI_TOKEN') ?? '';
  if (paraMeta.length && token) {
    try {
      const r = await fetch(`https://graph.facebook.com/${GRAPH}/${PIXEL_ID}/events?access_token=${encodeURIComponent(token)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: paraMeta }), signal: AbortSignal.timeout(8000),
      });
      metaOk = r.ok;
      if (!r.ok) console.error('site-evento: Meta recusou', r.status, (await r.text()).slice(0, 300));
    } catch (err) { metaOk = false; console.error('site-evento: Meta falhou', (err as Error).message); }
  }
  // Segunda conta (Mapa 2027): mesmo evento, mesmo event_id, outro dataset. Falha aqui não muda meta_ok.
  const tokenExtra = Deno.env.get(PIXEL_EXTRA.token) ?? '';
  if (paraMetaExtra.length && tokenExtra) {
    try {
      const r = await fetch(`https://graph.facebook.com/${GRAPH}/${PIXEL_EXTRA.id}/events?access_token=${encodeURIComponent(tokenExtra)}`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: paraMetaExtra }), signal: AbortSignal.timeout(8000),
      });
      if (!r.ok) console.error('site-evento: Meta (pixel extra) recusou', r.status, (await r.text()).slice(0, 300));
    } catch (err) { console.error('site-evento: Meta (pixel extra) falhou', (err as Error).message); }
  }
  if (metaOk !== null) for (const l of linhas) if (l.meta_evento) l.meta_ok = metaOk;

  const { error } = await supabase.from('site_eventos').insert(linhas);
  if (error) {
    console.error('site-evento: insert falhou', error.message);
    return new Response(JSON.stringify({ ok: false }), { status: 500, headers });
  }
  return new Response(JSON.stringify({ ok: true, gravados: linhas.length, meta: metaOk }), { headers });
});
