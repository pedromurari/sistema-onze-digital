declare global {
  interface Window { gtag?: (...a: unknown[]) => void; fbq?: (...a: unknown[]) => void }
}

export const GADS_ID = process.env.NEXT_PUBLIC_GADS_ID; // AW-XXXXXXXXX
export const GADS_LABEL = process.env.NEXT_PUBLIC_GADS_PURCHASE_LABEL;
export const PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID;
export const TRACKING_ON = !!(GADS_ID || PIXEL_ID);

/** Fires once per Digistore order (only when Digistore sent an order_id back). */
export function trackPurchase(value: number, orderId: string | undefined, key: string) {
  if (typeof window === "undefined" || !orderId) return;
  const flag = `sn_tracked_${key}_${orderId}`;
  if (localStorage.getItem(flag)) return;
  localStorage.setItem(flag, "1");
  const eventID = `${key}-${orderId}`;
  if (GADS_ID && GADS_LABEL) window.gtag?.("event", "conversion", { send_to: `${GADS_ID}/${GADS_LABEL}`, value, currency: "EUR", transaction_id: eventID });
  window.fbq?.("track", "Purchase", { value, currency: "EUR", content_name: key }, { eventID });
}

export function trackCheckout(value: number) {
  window.gtag?.("event", "begin_checkout", { value, currency: "EUR" });
  window.fbq?.("track", "InitiateCheckout", { value, currency: "EUR" });
}

export function trackLead() {
  window.fbq?.("track", "Lead");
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
  if (GADS_ID) {
    s.push(`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)};window.gtag=gtag;`);
    s.push(`gtag('consent','default',{ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied',analytics_storage:'denied',wait_for_update:500});`);
    s.push(`if(sc==='granted')gtag('consent','update',${JSON.stringify(GRANT)});`);
    s.push(`gtag('js',new Date());gtag('config','${GADS_ID}');`);
    s.push(`var g=document.createElement('script');g.async=1;g.src='https://www.googletagmanager.com/gtag/js?id=${GADS_ID}';document.head.appendChild(g);`);
  }
  if (PIXEL_ID) {
    s.push(`!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');`);
    s.push(`fbq('consent',sc==='granted'?'grant':'revoke');fbq('init','${PIXEL_ID}');fbq('track','PageView');`);
  }
  return s.join("");
}
