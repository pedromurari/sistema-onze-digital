/**
 * Rastreamento próprio do funil — site institucional (institutodespertamente.com.br) e
 * páginas públicas de checkout (sistema.institutodespertamente.com.br).
 *
 * CÓPIA IDÊNTICA em `src/lib/rastreio.ts` (app do CRM/checkout) e em
 * `apps/ano-maestro-idm/src/lib/rastreio.ts` (Mapa 2027). Mudou aqui,
 * muda lá — os dois domínios compartilham cookies (.institutodespertamente.com.br), então o
 * mesmo visitante e a mesma campanha atravessam do site pro checkout.
 *
 * O que mede, sem precisar marcar nada nas páginas:
 *  - page_view (a cada troca de rota), tempo na página (30s/60s/3min),
 *    rolagem (25/50/75/90%), vídeo (play, som, 25/50/75/100%)
 *  - clique em botão/link (cta_click), clique pro WhatsApp (whatsapp_click),
 *    clique pro checkout (checkout_click)
 *  - formulário começado (form_start) e enviado (form_submit, com nome/e-mail/
 *    WhatsApp lidos dos campos pra casar com o lead depois)
 * Páginas podem chamar `rastrear()` pra eventos que só elas sabem (pedido
 * gerado, compra aprovada).
 *
 * Cada evento com par no Meta sai nos DOIS canais com o mesmo event_id: pixel
 * do navegador (fbq) e API de Conversões (via edge function `site-evento`).
 */

const ENDPOINT = 'https://usqiyekfmwwnvkmkdlej.supabase.co/functions/v1/site-evento';

// Google Ads: conta Grupo Despertamente (918-406-7733). Rótulos em Metas >
// Conversões ("IDM BR - ..."). Mudou a ação lá, muda o rótulo aqui.
const GOOGLE_ADS_ID = 'AW-18617178326';
const GOOGLE_CONVERSAO = {
  lead: `${GOOGLE_ADS_ID}/S6zeCL646sYdENaxrq1F`,
  contato: `${GOOGLE_ADS_ID}/29yaCMG46sYdENaxrq1F`,
  checkout: `${GOOGLE_ADS_ID}/MHQXCMe46sYdENaxrq1F`,
  compra: `${GOOGLE_ADS_ID}/6MKbCMS46sYdENaxrq1F`,
} as const;

type Utm = { source?: string; medium?: string; campaign?: string; content?: string; term?: string };
export type Pessoa = { nome?: string; email?: string; whatsapp?: string };
export type OpcoesEvento = {
  rotulo?: string;
  destino?: string;
  metaEvento?: string;
  metaParams?: Record<string, unknown>;
  pessoa?: Pessoa;
  valor?: number;
  pedidoId?: string;
  meta?: Record<string, unknown>;
};

declare global {
  interface Window {
    fbq?: (...args: unknown[]) => void;
    gtag?: (...args: unknown[]) => void;
    dataLayer?: unknown[];
  }
}

const ehNavegador = () => typeof window !== 'undefined' && typeof document !== 'undefined';

function dominioCookie(): string {
  const h = location.hostname;
  if (h === 'institutodespertamente.com.br' || h.endsWith('.institutodespertamente.com.br')) return '; domain=.institutodespertamente.com.br';
  if (h === 'idmpsi.com.br' || h.endsWith('.idmpsi.com.br')) return '; domain=.idmpsi.com.br';
  return '';
}
function lerCookie(nome: string): string | undefined {
  const c = document.cookie.split('; ').find((x) => x.startsWith(`${nome}=`));
  return c ? decodeURIComponent(c.slice(nome.length + 1)) : undefined;
}
function gravarCookie(nome: string, valor: string, segundos: number) {
  document.cookie = `${nome}=${encodeURIComponent(valor)}; max-age=${segundos}; path=/${dominioCookie()}; SameSite=Lax`;
}
function novoId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function visitanteId(): string {
  let v = lerCookie('idm_vid');
  if (!v) v = novoId();
  gravarCookie('idm_vid', v, 60 * 60 * 24 * 395);
  return v;
}
/** Sessão = 30 min sem atividade. */
function sessaoId(): string {
  let s = lerCookie('idm_sid');
  if (!s) s = novoId();
  gravarCookie('idm_sid', s, 60 * 30);
  return s;
}

function lerJsonCookie<T>(nome: string): T | undefined {
  try { const v = lerCookie(nome); return v ? (JSON.parse(v) as T) : undefined; } catch { return undefined; }
}

/** Lê UTM/fbclid da URL; guarda último toque (30d) e primeiro toque (1 ano). */
function capturarOrigem() {
  const p = new URLSearchParams(location.search);
  const utm: Utm = {};
  for (const k of ['source', 'medium', 'campaign', 'content', 'term'] as const) {
    const v = p.get(`utm_${k}`);
    if (v) utm[k] = v.slice(0, 200);
  }
  const fbclid = p.get('fbclid');
  const gclid = p.get('gclid');
  if (!utm.source && fbclid) { utm.source = 'facebook'; utm.medium = utm.medium ?? 'paid'; }
  if (!utm.source && gclid) { utm.source = 'google'; utm.medium = utm.medium ?? 'cpc'; }
  if (!utm.source && document.referrer) {
    try {
      const ref = new URL(document.referrer).hostname;
      if (!ref.endsWith('institutodespertamente.com.br') && !ref.endsWith('idmpsi.com.br') && ref !== location.hostname) {
        utm.source = ref.replace(/^www\./, '');
        utm.medium = /google|bing|duckduckgo|yahoo/.test(ref) ? 'organic' : 'referral';
      }
    } catch { /* referrer inválido */ }
  }
  // gclid amarra o lead/compra no CRM ao clique do Google (importação off-line).
  if (gclid) gravarCookie('idm_gclid', gclid, 60 * 60 * 24 * 90);
  if (fbclid) {
    gravarCookie('idm_fbclid', fbclid, 60 * 60 * 24 * 90);
    // _fbc no formato da Meta, válido no domínio inteiro (site + checkout),
    // mesmo se o fbevents.js for bloqueado.
    if (!lerCookie('_fbc') || !lerCookie('_fbc')!.endsWith(fbclid)) {
      gravarCookie('_fbc', `fb.1.${Date.now()}.${fbclid}`, 60 * 60 * 24 * 90);
    }
  }
  if (utm.source) {
    const toque = { ...utm, pagina: location.pathname, em: new Date().toISOString() };
    gravarCookie('idm_ut', JSON.stringify(toque), 60 * 60 * 24 * 30);
    if (!lerCookie('idm_ft')) gravarCookie('idm_ft', JSON.stringify(toque), 60 * 60 * 24 * 395);
  }
}

function dispositivo(): string {
  const ua = navigator.userAgent;
  if (/iPad|Tablet/i.test(ua)) return 'tablet';
  return /Mobi|Android|iPhone/i.test(ua) ? 'mobile' : 'desktop';
}

function referrerExterno(): string | undefined {
  if (!document.referrer) return undefined;
  try {
    const h = new URL(document.referrer).hostname;
    return h.endsWith('institutodespertamente.com.br') || h.endsWith('idmpsi.com.br') ? undefined : document.referrer.slice(0, 400);
  } catch { return undefined; }
}

// --------------------------------------------------------------- google ads

function carregarGoogle() {
  if (window.gtag) return;
  window.dataLayer = window.dataLayer || [];
  // O gtag.js só entende o objeto `arguments`, não um array.
  window.gtag = function gtag() {
    // eslint-disable-next-line prefer-rest-params
    window.dataLayer!.push(arguments);
  };
  window.gtag('js', new Date());
  window.gtag('config', GOOGLE_ADS_ID, {
    send_page_view: false,
    allow_enhanced_conversions: true,
    linker: { domains: ['institutodespertamente.com.br', 'idmpsi.com.br'] },
  });
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GOOGLE_ADS_ID}`;
  document.head.appendChild(s);
}

/** Mesmos pontos do Meta: Lead, Contato (WhatsApp), Iniciar checkout, Compra. */
function enviarGoogle(evento: string, o: OpcoesEvento) {
  if (!window.gtag) return;
  const destino =
    evento === 'purchase' ? GOOGLE_CONVERSAO.compra
    : evento === 'checkout_view' ? GOOGLE_CONVERSAO.checkout
    : evento === 'whatsapp_click' ? GOOGLE_CONVERSAO.contato
    : evento === 'form_submit' && o.metaEvento === 'Lead' ? GOOGLE_CONVERSAO.lead
    : null;
  if (!destino) return;
  // Conversão otimizada: o gtag faz o hash do e-mail/telefone antes de enviar.
  const p = o.pessoa;
  const dados: Record<string, string> = {};
  if (p?.email?.includes('@')) dados.email = p.email.trim().toLowerCase();
  const tel = p?.whatsapp?.replace(/\D/g, '') ?? '';
  if (tel.length === 10 || tel.length === 11) dados.phone_number = `+55${tel}`;
  else if (tel.length === 12 || tel.length === 13) dados.phone_number = `+${tel}`;
  if (Object.keys(dados).length) window.gtag('set', 'user_data', dados);
  window.gtag('event', 'conversion', {
    send_to: destino,
    value: o.valor ?? 1,
    currency: 'BRL',
    ...(o.pedidoId ? { transaction_id: o.pedidoId } : {}),
  });
}

// ---------------------------------------------------------------- envio

const fila: Record<string, unknown>[] = [];
let timer: ReturnType<typeof setTimeout> | null = null;

function despachar() {
  if (timer) { clearTimeout(timer); timer = null; }
  if (!fila.length) return;
  const corpo = JSON.stringify({ eventos: fila.splice(0, 30) });
  try {
    const blob = new Blob([corpo], { type: 'text/plain' });
    if (!(navigator.sendBeacon && navigator.sendBeacon(ENDPOINT, blob))) {
      void fetch(ENDPOINT, { method: 'POST', body: corpo, keepalive: true, headers: { 'Content-Type': 'text/plain' } }).catch(() => {});
    }
  } catch { /* medição nunca quebra a página */ }
  if (fila.length) despachar();
}

/** Registra um evento. Eventos com `metaEvento` também vão pro pixel do navegador. */
export function rastrear(evento: string, o: OpcoesEvento = {}) {
  if (!ehNavegador()) return;
  // Teste local não vai pro CRM nem pros pixels (sujava a campanha com evento falso).
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') { console.info('[rastreio local]', evento, o.rotulo ?? '', o.metaEvento ?? ''); return; }
  if (ignorar?.test(location.pathname)) return;
  try {
    const eventId = o.metaEvento ? novoId() : undefined;
    if (o.metaEvento && window.fbq) {
      const padrao = ['PageView', 'ViewContent', 'Contact', 'Lead', 'CompleteRegistration', 'InitiateCheckout', 'AddPaymentInfo', 'Purchase', 'Schedule', 'SubmitApplication'];
      const params = { ...(o.metaParams ?? {}) };
      window.fbq(padrao.includes(o.metaEvento) ? 'track' : 'trackCustom', o.metaEvento, params, { eventID: eventId });
    }
    enviarGoogle(evento, o);
    const ut = lerJsonCookie<Utm>('idm_ut') ?? {};
    fila.push({
      evento,
      visitante_id: visitanteId(),
      sessao_id: sessaoId(),
      host: location.hostname,
      pagina: location.pathname,
      url: location.href.slice(0, 500),
      referrer: referrerExterno(),
      dispositivo: dispositivo(),
      utm: { source: ut.source, medium: ut.medium, campaign: ut.campaign, content: ut.content, term: ut.term },
      primeiro_toque: lerJsonCookie('idm_ft'),
      fbclid: lerCookie('idm_fbclid'),
      gclid: lerCookie('idm_gclid'),
      fbp: lerCookie('_fbp'),
      fbc: lerCookie('_fbc'),
      event_id: eventId,
      meta_evento: o.metaEvento,
      meta_params: o.metaParams,
      rotulo: o.rotulo?.slice(0, 200),
      destino: o.destino?.slice(0, 500),
      pessoa: o.pessoa,
      valor: o.valor,
      pedido_id: o.pedidoId,
      meta: o.meta,
    });
    // Clique que pode sair da página e envio de formulário vão na hora.
    const urgente = /click|submit|purchase|saida/.test(evento);
    if (urgente || fila.length >= 20) despachar();
    else if (!timer) timer = setTimeout(despachar, 2500);
  } catch { /* idem */ }
}

// ------------------------------------------------------- medição automática

const PAGINAS_PRODUTO = /^\/(programas|workshop|curso|cicatrizes|dependencia|npa-presencial|jocimara-anjos|comecar|metodo|matricula|inscricao|diva)/;
const CHECKOUT = /(sistema\.(?:institutodespertamente|idmpsi)\.com\.br|^)\/(matricula\/|workshop\/[^/]+\/inscricao|inscricao\/|pagar\/|assinar)/;

let marcos = new Set<string>();
let temporizadores: ReturnType<typeof setTimeout>[] = [];
let formsComecados = new WeakSet<HTMLFormElement>();
let instalado = false;
// No app do checkout o PageView do pixel já sai pelo `carregarPixel()` das
// próprias páginas; lá a gente desliga o nosso pra não contar duas vezes.
let pageViewNoMeta = true;
// Rotas que nunca entram no funil (área logada): os ouvintes são globais e
// continuam vivos quando o visitante loga e navega lá dentro.
let ignorar: RegExp | null = null;
export function configurarRastreio(o: { pageViewNoMeta?: boolean; ignorar?: RegExp }) {
  if (typeof o.pageViewNoMeta === 'boolean') pageViewNoMeta = o.pageViewNoMeta;
  if (o.ignorar) ignorar = o.ignorar;
}

function ehPaginaDeCheckout(): boolean {
  return location.hostname.startsWith('sistema.') && CHECKOUT.test(location.pathname);
}

/** Chamar a cada troca de rota (e na primeira carga). */
export function paginaVista() {
  if (!ehNavegador()) return;
  capturarOrigem();
  marcos = new Set();
  temporizadores.forEach(clearTimeout);
  formsComecados = new WeakSet();
  const caminho = location.pathname;

  // Liga a gravação do Clarity ao nosso visitante e à campanha: dá pra abrir a
  // sessão de quem veio de um anúncio específico ou de quem comprou.
  try {
    const clarity = (window as unknown as { clarity?: (...a: unknown[]) => void }).clarity;
    if (clarity) {
      clarity('identify', visitanteId());
      const ut = lerJsonCookie<Utm>('idm_ut');
      if (ut?.campaign) clarity('set', 'campanha', ut.campaign);
      if (ut?.source) clarity('set', 'origem', ut.source);
    }
  } catch { /* opcional */ }

  // page_view no Google alimenta os públicos de remarketing (visitantes do site).
  window.gtag?.('event', 'page_view', { send_to: GOOGLE_ADS_ID, page_location: location.href, page_path: caminho });
  rastrear('page_view', { metaEvento: pageViewNoMeta ? 'PageView' : undefined });
  if (ehPaginaDeCheckout()) {
    // InitiateCheckout no Meta só pra páginas que não disparam o próprio
    // (o checkout de workshop já manda o dele, com valor).
    rastrear('checkout_view', { metaEvento: /\/workshop\//.test(caminho) ? undefined : 'InitiateCheckout', metaParams: { content_name: caminho } });
  } else if (PAGINAS_PRODUTO.test(caminho)) {
    rastrear('view_content', { metaEvento: 'ViewContent', metaParams: { content_name: caminho, content_type: 'product' } });
  }

  const tempos: [number, string, string | undefined][] = [[30, 'tempo_30s', undefined], [60, 'tempo_60s', 'Tempo60s'], [180, 'tempo_180s', undefined]];
  temporizadores = tempos.map(([s, ev, meta]) => setTimeout(() => {
    if (document.visibilityState === 'visible') rastrear(ev, { metaEvento: meta });
  }, s * 1000));
}

function textoDoElemento(el: Element): string {
  const aria = el.getAttribute('aria-label') || el.getAttribute('title') || el.getAttribute('data-track');
  const t = (aria || (el as HTMLElement).innerText || el.textContent || '').replace(/\s+/g, ' ').trim();
  return t.slice(0, 120);
}

function aoClicar(ev: MouseEvent) {
  const alvo = (ev.target as Element | null)?.closest?.('a, button, [role="button"], [data-track]');
  if (!alvo) return;
  const href = (alvo as HTMLAnchorElement).href || alvo.getAttribute('data-href') || '';
  const rotulo = textoDoElemento(alvo);
  if (/wa\.me\/|api\.whatsapp\.com|whatsapp:\/\//i.test(href)) {
    rastrear('whatsapp_click', { rotulo, destino: href, metaEvento: 'Contact', metaParams: { content_name: location.pathname } });
  } else if (href && CHECKOUT.test(href.replace(/^https?:\/\//, '')) && !ehPaginaDeCheckout()) {
    rastrear('checkout_click', { rotulo, destino: href, metaEvento: 'CliqueCheckout', metaParams: { content_name: location.pathname } });
  } else {
    rastrear('cta_click', { rotulo, destino: href || undefined });
  }
}

function camposDaPessoa(form: HTMLFormElement): Pessoa {
  const p: Pessoa = {};
  form.querySelectorAll('input').forEach((i) => {
    const v = (i.value || '').trim();
    if (!v || i.type === 'password' || i.type === 'hidden') return;
    const chave = `${i.name} ${i.id} ${i.type} ${i.placeholder} ${i.autocomplete}`.toLowerCase();
    if (!p.email && (i.type === 'email' || /e-?mail/.test(chave)) && v.includes('@')) p.email = v;
    else if (!p.whatsapp && (i.type === 'tel' || /whats|telefone|celular|fone|phone|tel/.test(chave)) && v.replace(/\D/g, '').length >= 10) p.whatsapp = v;
    else if (!p.nome && /nome|name/.test(chave) && !/sobre|user/.test(chave)) p.nome = v;
  });
  return p;
}

function aoEnviarFormulario(ev: Event) {
  const form = ev.target as HTMLFormElement | null;
  if (!form || form.tagName !== 'FORM') return;
  const pessoa = camposDaPessoa(form);
  const temContato = !!(pessoa.email || pessoa.whatsapp);
  rastrear('form_submit', {
    rotulo: form.getAttribute('aria-label') || form.id || form.getAttribute('name') || undefined,
    pessoa,
    // Só é Lead pro Meta quando deixou contato (formulário de busca não conta).
    metaEvento: temContato && !ehPaginaDeCheckout() ? 'Lead' : undefined,
    metaParams: { content_name: location.pathname },
  });
}

function aoFocar(ev: FocusEvent) {
  const form = (ev.target as Element | null)?.closest?.('form') as HTMLFormElement | null;
  if (!form || formsComecados.has(form)) return;
  formsComecados.add(form);
  rastrear('form_start', { rotulo: form.id || form.getAttribute('name') || undefined });
}

function aoRolar() {
  const total = document.documentElement.scrollHeight - window.innerHeight;
  if (total <= 0) return;
  const pct = (window.scrollY / total) * 100;
  for (const m of [25, 50, 75, 90]) {
    const k = `scroll_${m}`;
    if (pct >= m && !marcos.has(k)) {
      marcos.add(k);
      rastrear(k, { metaEvento: m === 75 ? 'Rolou75' : undefined });
    }
  }
}

function aoVideo(ev: Event) {
  const v = ev.target as HTMLVideoElement | null;
  if (!v || v.tagName !== 'VIDEO') return;
  const nome = (v.currentSrc || v.src || '').split('/').pop()?.slice(0, 120);
  if (ev.type === 'play' && !marcos.has(`play:${nome}`)) {
    marcos.add(`play:${nome}`);
    if (!v.muted) rastrear('video_play', { rotulo: nome });
  }
  if (ev.type === 'volumechange' && !v.muted && !marcos.has(`som:${nome}`)) {
    marcos.add(`som:${nome}`);
    rastrear('video_som', { rotulo: nome });
  }
  if (ev.type === 'timeupdate' && v.duration > 0 && !v.muted) {
    const pct = (v.currentTime / v.duration) * 100;
    for (const m of [25, 50, 75, 100]) {
      const k = `video_${m}:${nome}`;
      if (pct >= (m === 100 ? 97 : m) && !marcos.has(k)) {
        marcos.add(k);
        rastrear(`video_${m}`, { rotulo: nome, metaEvento: m === 50 ? 'Assistiu50' : m === 100 ? 'Assistiu100' : undefined });
      }
    }
  }
}

/** Instala os ouvintes globais uma vez. Chamar no layout/raiz do app. */
export function iniciarRastreio() {
  if (!ehNavegador() || instalado) return;
  instalado = true;
  carregarGoogle();
  document.addEventListener('click', aoClicar, true);
  document.addEventListener('submit', aoEnviarFormulario, true);
  document.addEventListener('focusin', aoFocar, true);
  window.addEventListener('scroll', aoRolar, { passive: true });
  for (const t of ['play', 'volumechange', 'timeupdate']) document.addEventListener(t, aoVideo, true);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') despachar(); });
  window.addEventListener('pagehide', despachar);
}
