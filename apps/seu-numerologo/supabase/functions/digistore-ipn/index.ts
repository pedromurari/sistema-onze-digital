/**
 * digistore-ipn — IPN da Digistore24 (Ano Maestro 2027, Espanha).
 * on_payment → e-mail de acesso em espanhol via Resend, com o link certo de cada produto.
 *
 * Secrets (Supabase → Edge Functions → Secrets):
 *   DIGISTORE_IPN_PASSPHRASE  mesma senha da conexão IPN na Digistore (obrigatória)
 *   RESEND_API_KEY / EMAIL_FROM  opcionais: sem eles usa a conta Resend ativa da tabela email_config (CRM)
 *   EMAIL_FROM_NAME           ex.: Rodrygo Murari · Año Maestro 2027
 *   SITE_URL                  default https://mapa.seunumerologo.com.br/2027
 * Deploy sem verificação de JWT (a Digistore não manda token; a segurança é o sha_sign).
 */

const SITE = Deno.env.get("SITE_URL") ?? "https://mapa.seunumerologo.com.br/2027";

type P = { title: string; path: string; intro: string; wa?: boolean };
const PRODUCTS: Record<string, P> = {
  "784418": { title: "Tu Mapa del Año Maestro 2027", path: "/es/mapa/", intro: "Tu panel 2027 ya está listo, calculado con tu fecha de nacimiento: tu Año Personal y, según tu plan, tus meses, tus Días de Oro y tus extras. Guarda este email para volver cuando quieras." },
  "784421": { title: "Tu regalo: un Mapa 2027 para quien quieras", path: "/es/planner/acceso/", intro: "Escribe el nombre y la fecha de nacimiento de la persona, creamos su panel 2027 Completo y te damos el enlace para enviárselo por WhatsApp." },
  "784423": { title: "Tu Mapa de Prosperidad 2027", path: "/es/prosperidad/acceso/", intro: "Escribe tu nombre completo y tu fecha de nacimiento y descubre tu Número del Dinero, tu Tríada de la Prosperidad, tu perfil con el dinero y tu calendario del dinero 2027. Puedes guardarlo en PDF." },
  "784427": { title: "Tu Número del Dinero 2027", path: "/es/numero-del-dinero/acceso/", intro: "Escribe tu nombre completo y tu fecha de nacimiento y descubre tu Número del Dinero, tu perfil y tus meses de dinero en 2027. Puedes guardarlo en PDF." },
  "784425": { title: "Tu Mapa de las 7 Esferas", path: "/es/mapa-de-vida/acceso/", intro: "Tu lectura completa de las 7 Esferas te espera." },
};

async function sha512Upper(s: string) {
  const buf = await crypto.subtle.digest("SHA-512", new TextEncoder().encode(s));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
}

const decode = (s: string) =>
  s.replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/** Algoritmo oficial da Digistore (digistore_signature): ignora sha_sign/SHASIGN e valores vazios,
 * ordena as chaves, concatena key=value+passphrase e faz SHA-512 em maiúsculas.
 * O padrão do IPN é ordenação case-sensitive e sem html-decode; as outras variantes ficam como fallback. */
export async function signature(params: Record<string, string>, pass: string, opts = { upper: false, html: false }) {
  const cmp = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);
  const keys = Object.keys(params).filter((k) => k !== "sha_sign" && k !== "SHASIGN")
    .sort((a, b) => (opts.upper ? cmp(a.toUpperCase(), b.toUpperCase()) : cmp(a, b)));
  let s = "";
  for (const k of keys) {
    const v = opts.html ? decode(params[k]) : params[k];
    if (v === "") continue;
    s += `${opts.upper ? k.toUpperCase() : k}=${v}${pass}`;
  }
  return sha512Upper(s);
}

async function validSignature(params: Record<string, string>, pass: string) {
  const got = (params.sha_sign ?? params.SHASIGN ?? "").toUpperCase();
  if (!got) return false;
  for (const upper of [false, true]) for (const html of [false, true]) {
    if ((await signature(params, pass, { upper, html })) === got) return true;
  }
  return false;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));

function html(name: string, p: P, url: string, orderId: string) {
  const hi = name ? `Hola, ${esc(name)}:` : "Hola:";
  return `<!doctype html><html lang="es"><body style="margin:0;background:#0f0d0b;font-family:Georgia,serif;color:#efe6d6">
<div style="max-width:560px;margin:0 auto;padding:40px 24px">
<p style="letter-spacing:.2em;font-size:11px;color:#c9a45c;text-transform:uppercase;margin:0">Año Maestro 2027 · Instituto Despertamente</p>
<h1 style="font-weight:normal;font-size:28px;margin:16px 0">${esc(p.title)}</h1>
<p style="font-size:16px;line-height:1.6">${hi}</p>
<p style="font-size:16px;line-height:1.6">Gracias por tu compra. ${esc(p.intro)}</p>
<p style="margin:32px 0"><a href="${url}" style="background:#c9a45c;color:#0f0d0b;padding:14px 28px;border-radius:999px;text-decoration:none;font-family:Arial,sans-serif;font-weight:bold">${p.wa ? "Abrir mi acceso" : "Abrir mi contenido"}</a></p>
<p style="font-size:13px;line-height:1.6;color:#a89f90">Si el botón no funciona, copia este enlace en tu navegador:<br><a href="${url}" style="color:#c9a45c;word-break:break-all">${url}</a></p>
<p style="font-size:13px;line-height:1.6;color:#a89f90">Pedido ${esc(orderId)}. Tienes 30 días de garantía: si no te aporta claridad, responde a este email y te devolvemos el dinero.</p>
<p style="font-size:15px;line-height:1.6;margin-top:32px">Un abrazo,<br>Rodrygo Murari</p>
<hr style="border:none;border-top:1px solid #2a2520;margin:32px 0">
<p style="font-size:11px;line-height:1.6;color:#7d7466">GRUPO DESPERTAMENTE · Av. Paulista 1636, sala 1105, São Paulo, Brasil. El cobro lo realizó Digistore24.com.</p>
</div></body></html>`;
}

/** Reaproveita a conta Resend do CRM (tabela email_config) quando não há secret próprio. */
async function emailConfig(): Promise<{ api_key: string; from_email: string } | null> {
  const url = Deno.env.get("SUPABASE_URL"), sk = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!url || !sk) return null;
  const r = await fetch(`${url}/rest/v1/email_config?select=api_key,from_email&ativo=eq.true&provider=eq.resend&limit=1`, {
    headers: { apikey: sk, Authorization: `Bearer ${sk}` },
  });
  if (!r.ok) return null;
  return (await r.json())[0] ?? null;
}

// ---------- Financeiro do CRM (tabela pagamentos) ----------
const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const sb = (path: string, init: RequestInit = {}) =>
  fetch(`${SB_URL}/rest/v1/${path}`, { ...init, headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json", ...(init.headers ?? {}) } });

async function eurBrl(cur: string): Promise<number> {
  if (cur === "BRL") return 1;
  try {
    const r = await fetch(`https://economia.awesomeapi.com.br/json/last/${cur}-BRL`);
    const j = await r.json();
    const v = Number(j[`${cur}BRL`]?.bid);
    if (v > 0) return v;
  } catch (_) { /* usa fallback */ }
  return Number(Deno.env.get("CAMBIO_FALLBACK") ?? "6.2");
}

/** Compra de teste não é receita. 06/12/2026 o teste da integração lançou 14
 * vendas (R$1.525,20) como pagas e inflou o relatório do grupo e o DRE.
 * Teste = flag de teste da Digistore, e-mail de teste dela (@test-ds24.com)
 * ou e-mail interno da casa (secret DIGISTORE_EMAILS_INTERNOS, separados por vírgula). */
function compraDeTeste(params: Record<string, string>): boolean {
  const flag = (params.test_mode ?? params.is_test ?? params.testmode ?? "").toLowerCase();
  if (["1", "y", "yes", "true", "j"].includes(flag)) return true;
  const email = (params.email ?? params.buyer_email ?? "").trim().toLowerCase();
  if (email.endsWith("@test-ds24.com")) return true;
  const internos = (Deno.env.get("DIGISTORE_EMAILS_INTERNOS") ?? "")
    .split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  return internos.includes(email);
}

async function registrarVenda(params: Record<string, string>, title: string) {
  if (!SB_URL || !SB_KEY) return;
  if (compraDeTeste(params)) {
    console.log("compra de teste, fora do financeiro", params.order_id, params.product_id);
    return;
  }
  const ref = `${params.order_id}-${params.product_id}`;
  const cur = (params.currency ?? "EUR").toUpperCase();
  const bruto = Number(params.amount ?? params.transaction_amount ?? "0");
  const rate = await eurBrl(cur);
  const hoje = new Date().toISOString().slice(0, 10);
  const r = await sb("pagamentos", {
    method: "POST",
    headers: { Prefer: "return=minimal" },
    body: JSON.stringify({
      produto: "ano-maestro-2027-es",
      valor: Math.round(bruto * rate * 100) / 100,
      valor_original: bruto, moeda_original: cur, cambio: rate,
      status: "pago", numero_parcela: 1,
      mes_referencia: hoje.slice(0, 8) + "01", data_vencimento: hoje, data_pagamento: hoje,
      forma_pagamento: (params.pay_method ?? "digistore").slice(0, 30),
      conta_recebimento: "digistore", categoria_contabil: "receita_curso",
      digistore_ref: ref,
      observacoes: `Digistore24 · ${title} · pedido ${params.order_id} · ${params.email ?? ""} · ${bruto} ${cur} x ${rate}`,
    }),
  });
  if (!r.ok && r.status !== 409) console.error("pagamentos insert", r.status, await r.text());
}

async function estornarVenda(params: Record<string, string>) {
  if (!SB_URL || !SB_KEY) return;
  const ref = encodeURIComponent(`${params.order_id}-${params.product_id}`);
  const r = await sb(`pagamentos?digistore_ref=eq.${ref}`, {
    method: "PATCH", headers: { Prefer: "return=minimal" },
    body: JSON.stringify({ status: "estornado", observacoes: `Estorno Digistore24 (${params.event}) em ${new Date().toISOString().slice(0, 10)}` }),
  });
  if (!r.ok) console.error("pagamentos estorno", r.status, await r.text());
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("OK");
  const pass = Deno.env.get("DIGISTORE_IPN_PASSPHRASE");
  if (!pass) return new Response("ERROR: passphrase not configured", { status: 500 });

  const form = new URLSearchParams(await req.text());
  const params: Record<string, string> = {};
  for (const [k, v] of form) params[k] = v;

  if (!(await validSignature(params, pass))) {
    console.error("sha_sign invalido", params.event, Object.keys(params).join(","));
    return new Response("ERROR: invalid sha signature", { status: 403 });
  }

  const event = params.event ?? "";
  if (event === "connection_test") return new Response("OK");
  if (event === "on_refund" || event === "on_chargeback") { await estornarVenda(params); return new Response("OK"); }
  if (event !== "on_payment") return new Response("OK");

  // Só a primeira parcela/pagamento manda e-mail (pagamento único aqui).
  if (params.pay_sequence_no && params.pay_sequence_no !== "1" && params.pay_sequence_no !== "0") return new Response("OK");

  const p = PRODUCTS[params.product_id ?? ""];
  const to = params.email ?? params.buyer_email ?? "";
  if (!p?.path) return new Response("OK");
  await registrarVenda(params, p.title);
  if (!to) return new Response("OK");

  const custom = params.custom ?? "";
  const orderId = params.order_id ?? "";
  const qs = new URLSearchParams({ order_id: orderId });
  if (custom) qs.set("custom", custom);
  const plan = params.payplan_id ?? params.pay_plan_id ?? "";
  if (plan) qs.set("payplan_id", plan); // o painel usa o plano para liberar Esencial/Completo/Premium
  const url = `${SITE}${p.path}?${qs}`;
  const name = (new URLSearchParams(custom).get("n") || params.address_first_name || params.buyer_first_name || "").slice(0, 40);

  const cfg = await emailConfig();
  const key = Deno.env.get("RESEND_API_KEY") ?? cfg?.api_key;
  if (!key) return new Response("ERROR: no Resend key", { status: 500 });
  const fromEmail = Deno.env.get("EMAIL_FROM") ?? cfg?.from_email ?? "hola@seunumerologo.com.br";
  const from = `${Deno.env.get("EMAIL_FROM_NAME") ?? "Rodrygo Murari · Instituto Despertamente"} <${fromEmail}>`;

  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `ds-${orderId}-${params.product_id}` },
    body: JSON.stringify({ from, to: [to], subject: `${p.title} · acceso`, html: html(name, p, url, orderId) }),
  });
  if (!r.ok) {
    console.error("resend", r.status, await r.text());
    return new Response("ERROR: email failed", { status: 502 }); // Digistore tenta de novo
  }
  return new Response("OK");
});
