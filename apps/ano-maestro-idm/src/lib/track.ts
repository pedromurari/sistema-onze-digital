import { rastrear } from "./rastreio";

declare global {
  interface Window { gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void; dataLayer?: unknown[] }
}

export const GADS_ID = process.env.NEXT_PUBLIC_GADS_ID; // AW-XXXXXXXXX
export const GADS_LABEL = process.env.NEXT_PUBLIC_GADS_PURCHASE_LABEL;
export const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;
export const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID; // GTM-XXXXXXX
export const TRACKING_ON = !!(GADS_ID || PIXEL_ID || GTM_ID);

/** GTM-style dataLayer event, so tags/conversions can be wired inside Tag Manager. */
const dl = (event: string, ecommerce?: Record<string, unknown>) => {
  window.dataLayer = window.dataLayer || [];
  if (ecommerce) window.dataLayer.push({ ecommerce: null });
  window.dataLayer.push(ecommerce ? { event, ecommerce } : { event });
};

/** Fires once per paid order of our own checkout (Pix/cartão). Value in BRL.
 *  Sai pelo rastreio do site: pixel + API de Conversões (mesmo event_id), Google Ads (compra) e site_eventos. */
export function trackPurchase(value: number, orderId: string | undefined, key: string) {
  if (typeof window === "undefined" || !orderId) return;
  const flag = `sn_tracked_${key}_${orderId}`;
  if (localStorage.getItem(flag)) return;
  localStorage.setItem(flag, "1");
  const eventID = `${key}-${orderId}`;
  dl("purchase", { transaction_id: eventID, value, currency: "BRL", items: [{ item_id: key, item_name: key, price: value, quantity: 1 }] });
  rastrear("purchase", { valor: value, pedidoId: eventID, rotulo: key, metaEvento: "Purchase", metaParams: { value, currency: "BRL", content_name: key } });
}

export function trackCheckout(value: number) {
  dl("begin_checkout", { value, currency: "BRL" });
  rastrear("checkout_view", { valor: value, metaEvento: "InitiateCheckout", metaParams: { value, currency: "BRL", content_name: "mapa-2027" } });
}

export function trackPaymentInfo(value: number, method: string) {
  dl("add_payment_info", { value, currency: "BRL", payment_type: method });
  rastrear("checkout_submit", { valor: value, rotulo: method, metaEvento: "AddPaymentInfo", metaParams: { value, currency: "BRL" } });
}

export function trackEmail() {
  dl("sign_up", { method: "email" });
  rastrear("form_submit", { rotulo: "email", metaEvento: "CompleteRegistration" });
}

/** A pessoa fez a conta do Ano Pessoal (grátis): micro-conversão pra otimizar campanha. */
export function trackLead(nome?: string, extra?: { nascimento?: string; ano?: number; ano2027?: number }) {
  dl("generate_lead");
  // 10/12/2026: guarda também a data e o número, para o relatório do funil (antes só o nome).
  rastrear("calculo_ano", { metaEvento: "CalculouAno", pessoa: nome ? { nome } : undefined, meta: { ...(nome ? { nome } : {}), ...(extra ?? {}) } });
}

const GRANT = { ad_storage: "granted", ad_user_data: "granted", ad_personalization: "granted", analytics_storage: "granted" };

export function setConsent(granted: boolean) {
  localStorage.setItem("sn_consent", granted ? "granted" : "denied");
  if (granted) window.gtag?.("consent", "update", GRANT);
  window.fbq?.("consent", granted ? "grant" : "revoke");
}

/** Inline head script: Consent Mode v2 defaults (denied) + Google tag + Meta Pixel, both waiting for consent. */
export function headScript(): string {
  const s: string[] = [];
  s.push(`var sc=null;try{sc=localStorage.getItem('sn_consent')}catch(e){}`);
  if (GADS_ID || GTM_ID) {
    s.push(`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)};window.gtag=gtag;`);
    s.push(`gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});`);
    s.push(`if(sc==='granted')gtag('consent','update',${JSON.stringify(GRANT)});`);
    s.push(`gtag('js',new Date());`);
  }
  if (GTM_ID) {
    s.push(`dataLayer.push({'gtm.start':new Date().getTime(),event:'gtm.js'});`);
    s.push(`var t=document.createElement('script');t.async=1;t.src='https://www.googletagmanager.com/gtm.js?id=${GTM_ID}';document.head.appendChild(t);`);
  }
  if (GADS_ID) {
    s.push(`gtag('config','${GADS_ID}');`);
    s.push(`var g=document.createElement('script');g.async=1;g.src='https://www.googletagmanager.com/gtag/js?id=${GADS_ID}';document.head.appendChild(g);`);
  }
  if (PIXEL_ID) {
    s.push(`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');`);
    s.push(`fbq('consent',sc==='granted'?'grant':'revoke');fbq('init','${PIXEL_ID}');fbq('track','PageView');`);
  }
  return s.join("");
}
