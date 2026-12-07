/**
 * lead-2027 — captura de e-mail da LP Año Maestro 2027 (Espanha) + sequência de recuperação.
 *   POST {email,name,day,month,year?,consent:true}  → grava lead e manda D0 (resultado + mejor mes)
 *   GET  ?u=<token>                                   → baixa (unsubscribe)
 *   POST ?job=followups                               → D+1 e D+3 (chamado de hora em hora pelo pg_cron); idempotente
 * O conteúdo do e-mail é calculado aqui (nunca vem do navegador), então a função não serve para mandar texto arbitrário.
 * Deploy sem JWT (a LP é estática).
 */
import content from "./content.json" with { type: "json" };

const SITE = "https://mapa.seunumerologo.com.br/2027";
const FN = "https://usqiyekfmwwnvkmkdlej.supabase.co/functions/v1/lead-2027";
const CHECKOUT = {
  e: "https://www.checkout-ds24.com/product/784418?plan=1595407&hide_plans=1",
  c: "https://www.checkout-ds24.com/product/784418?plan=1594397&hide_plans=1",
};
const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
const C = content as { years: Record<string, { name: string; keyword: string; teaser: string }>; months: Record<string, { name: string; text: string }> };

const SB_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SB_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const sb = (path: string, init: RequestInit = {}) =>
  fetch(`${SB_URL}/rest/v1/${path}`, { ...init, headers: { apikey: SB_KEY, Authorization: `Bearer ${SB_KEY}`, "Content-Type": "application/json", ...(init.headers ?? {}) } });

const CORS = {
  "Access-Control-Allow-Origin": "https://mapa.seunumerologo.com.br",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "content-type",
};

// ---------- numerologia (igual a src/lib/numerology.ts) ----------
const digitSum = (n: number) => String(Math.abs(n)).split("").reduce((s, d) => s + Number(d), 0);
const reduce = (n: number) => { let x = n; while (x > 9) x = digitSum(x); return x; };
const py = (d: number, m: number, y: number) => reduce(digitSum(d) + digitSum(m) + digitSum(y));
const months = (d: number, m: number) => { const b = py(d, m, 2026), a = py(d, m, 2027); return Array.from({ length: 12 }, (_, i) => reduce((i + 1 < m ? b : a) + i + 1)); };
const best = (d: number, m: number) => { const ms = months(d, m); for (const w of [8, 1, 3]) { const i = ms.indexOf(w); if (i >= 0) return { index: i, number: w }; } return { index: 0, number: ms[0] }; };
const validDate = (d: number, m: number) => Number.isInteger(d) && Number.isInteger(m) && m >= 1 && m <= 12 && d >= 1 && d <= new Date(Date.UTC(2000, m, 0)).getUTCDate();

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]!));
const first = (n: string | null) => (n ?? "").trim().split(/\s+/)[0]?.slice(0, 30) ?? "";

type Lead = { id: string; email: string; nome: string | null; dia: number; mes: number; ano: number | null; token: string };

function custom(l: Lead, t: string) {
  const p = new URLSearchParams({ n: first(l.nome), d: `${String(l.dia).padStart(2, "0")}-${String(l.mes).padStart(2, "0")}`, t });
  if (l.ano) p.set("y", String(l.ano));
  return p.toString();
}
const back = (l: Lead, step: string) => {
  const p = new URLSearchParams({ n: first(l.nome), r: `${l.dia}-${l.mes}`, utm_source: "email", utm_medium: "lead", utm_campaign: step });
  return `${SITE}/es/?${p}#planes`;
};
const buy = (l: Lead, t: "e" | "c", step: string) => `${CHECKOUT[t]}&custom=${encodeURIComponent(custom(l, t))}&campaignkey=email-${step}`;

function shell(body: string, l: Lead) {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#0f0d0b;font-family:Georgia,serif;color:#efe6d6">
<div style="max-width:560px;margin:0 auto;padding:36px 24px">
<p style="letter-spacing:.2em;font-size:11px;color:#c9a45c;text-transform:uppercase;margin:0">Año Maestro 2027 · Método NPS</p>
${body}
<p style="font-size:15px;line-height:1.6;margin-top:28px">Un abrazo,<br>Rodrygo Murari</p>
<hr style="border:none;border-top:1px solid #2a2520;margin:28px 0">
<p style="font-size:11px;line-height:1.6;color:#7d7466">Recibes este email porque pediste tu resultado en mapa.seunumerologo.com.br. Contenido de autoconocimiento y entretenimiento.
<a href="${FN}?u=${l.token}" style="color:#a89f90">Darme de baja</a> · GRUPO DESPERTAMENTE · Av. Paulista 1636, sala 1105, São Paulo, Brasil.</p>
</div></body></html>`;
}
const btn = (href: string, label: string) =>
  `<p style="margin:26px 0"><a href="${href}" style="background:#c9a45c;color:#0f0d0b;padding:14px 26px;border-radius:999px;text-decoration:none;font-family:Arial,sans-serif;font-weight:bold;display:inline-block">${label}</a></p>`;
const p = (t: string) => `<p style="font-size:16px;line-height:1.6">${t}</p>`;

function d0(l: Lead) {
  const n = py(l.dia, l.mes, 2027), y = C.years[String(n)], ms = months(l.dia, l.mes), b = best(l.dia, l.mes), jan = C.months[String(ms[0])];
  const hi = first(l.nome) ? `${esc(first(l.nome))}, aquí` : "Aquí";
  return {
    subject: `Tu Año Personal 2027 es el ${n}: ${y.name}`,
    html: shell(`
<h1 style="font-weight:normal;font-size:28px;margin:16px 0">${hi} tienes tu 2027</h1>
<p style="font-size:64px;line-height:1;margin:10px 0;color:#e2c88f">${n}</p>
<p style="font-size:20px;margin:0">${esc(y.name)}</p>
<p style="font-size:12px;letter-spacing:.2em;text-transform:uppercase;color:#a89f90">${esc(y.keyword)} · en el Año Universal 11</p>
${p(esc(y.teaser))}
${p(`<strong>Tu año cambia el ${l.dia} de ${MONTHS[l.mes - 1].toLowerCase()}</strong>: hasta tu cumpleaños vives aún la energía de 2026.`)}
${p(`<strong>Tu mejor mes: ${MONTHS[b.index]}</strong> (Mes Personal ${b.number}). Apúntalo ya.`)}
${p(`<strong>Enero 2027 · ${esc(jan.name)}.</strong> ${esc(jan.text)}`)}
${p("Te quedan 11 meses por descubrir: qué hacer y qué evitar cada mes, tus 11 Días de Oro y tus metas alineadas con tu número.")}
${btn(back(l, "d0"), "Ver mi 2027 completo")}
<p style="font-size:13px;color:#a89f90">Pago único desde 9 €, acceso inmediato y 30 días de garantía.</p>`, l),
  };
}

function d1(l: Lead) {
  const b = best(l.dia, l.mes), ms = months(l.dia, l.mes), feb = C.months[String(ms[1])];
  const nm = first(l.nome);
  return {
    subject: `${nm ? nm + ", tu" : "Tu"} febrero 2027 ya está calculado`,
    html: shell(`
<h1 style="font-weight:normal;font-size:26px;margin:16px 0">Un adelanto de tu febrero</h1>
${p(`Ayer viste tu enero. Febrero es tu Mes Personal ${ms[1]}: <strong>${esc(feb.name)}</strong>. ${esc(feb.text.split(/(?<=[.!?])\s/).slice(0, 2).join(" "))}`)}
${p(`Y en ${MONTHS[b.index].toLowerCase()} llega tu mejor mes. Lo que hagas entre enero y ese mes decide cuánto aprovechas esa ventana.`)}
${p("En tu Panel 2027 tienes los 12 meses, tus 11 Días de Oro (las fechas para empezar, firmar o pedir) y un espacio para tus metas de cada mes. Funciona en el móvil.")}
${btn(buy(l, "c", "d1"), "Quiero mi Panel 2027 · 19 €")}
${p(`¿Solo quieres tu año explicado a fondo? <a href="${buy(l, "e", "d1")}" style="color:#c9a45c">Esencial por 9 €</a>.`)}`, l),
  };
}

function d3(l: Lead) {
  const n = py(l.dia, l.mes, 2027);
  const nm = first(l.nome);
  return {
    subject: `${nm ? nm + ", el" : "El"} Año Maestro 11 empieza en pocas semanas`,
    html: shell(`
<h1 style="font-weight:normal;font-size:26px;margin:16px 0">Antes de que empiece tu 2027</h1>
${p(`2027 suma 11, un año maestro para todo el mundo. Y tú lo vives como Año Personal ${n}. La mayoría lo empezará a ciegas, como cada enero.`)}
${p("Tu Panel 2027 te dice, mes a mes, en qué centrarte y qué evitar, con tus 11 Días de Oro marcados. Es un pago único, sin suscripción, y si no te aporta tienes 30 días para pedir el reembolso.")}
${btn(buy(l, "c", "d3"), "Abrir mi Panel 2027 · 19 €")}
${p(`O empieza por lo esencial: <a href="${buy(l, "e", "d3")}" style="color:#c9a45c">tu Año Personal 2027 a fondo por 9 €</a>.`)}
${p("Este es el último email sobre tu Mapa 2027.")}`, l),
  };
}

async function emailConfig(): Promise<{ api_key: string; from_email: string } | null> {
  const r = await sb("email_config?select=api_key,from_email&ativo=eq.true&provider=eq.resend&limit=1");
  return r.ok ? (await r.json())[0] ?? null : null;
}

async function send(l: Lead, m: { subject: string; html: string }, step: string) {
  const cfg = await emailConfig();
  const key = Deno.env.get("RESEND_API_KEY") ?? cfg?.api_key;
  if (!key) throw new Error("no resend key");
  const fromEmail = Deno.env.get("EMAIL_FROM") ?? cfg?.from_email;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", "Idempotency-Key": `lead-${l.id}-${step}` },
    body: JSON.stringify({
      from: `Rodrygo Murari · Año Maestro 2027 <${fromEmail}>`, to: [l.email], subject: m.subject, html: m.html,
      headers: { "List-Unsubscribe": `<${FN}?u=${l.token}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" },
    }),
  });
  if (!r.ok) throw new Error(`resend ${r.status} ${await r.text()}`);
  await sb(`leads_2027?id=eq.${l.id}`, { method: "PATCH", body: JSON.stringify({ [`${step}_sent_at`]: new Date().toISOString() }) });
}

async function bought(email: string) {
  const r = await sb(`pagamentos?select=id&produto=eq.ano-maestro-2027-es&status=eq.pago&observacoes=ilike.*${encodeURIComponent(email)}*&limit=1`);
  return r.ok && (await r.json()).length > 0;
}

async function followups() {
  const now = Date.now(), H = 3600e3;
  const cols = "id,email,nome,dia,mes,ano,token";
  const due = async (step: "d1" | "d3", minH: number, maxH: number) => {
    const from = new Date(now - maxH * H).toISOString(), to = new Date(now - minH * H).toISOString();
    const r = await sb(`leads_2027?select=${cols}&${step}_sent_at=is.null&unsub_at=is.null&bought_at=is.null&created_at=gte.${from}&created_at=lte.${to}&limit=200`);
    return r.ok ? (await r.json()) as Lead[] : [];
  };
  let sent = 0;
  for (const [step, minH, maxH, fn] of [["d1", 22, 70, d1], ["d3", 70, 120, d3]] as const) {
    for (const l of await due(step, minH, maxH)) {
      if (await bought(l.email)) { await sb(`leads_2027?id=eq.${l.id}`, { method: "PATCH", body: JSON.stringify({ bought_at: new Date().toISOString() }) }); continue; }
      try { await send(l, fn(l), step); sent++; } catch (e) { console.error(step, l.id, String(e)); }
    }
  }
  return sent;
}

const page = (msg: string) => new Response(`<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><body style="background:#0f0d0b;color:#efe6d6;font-family:Georgia,serif;text-align:center;padding:60px 20px"><p>${msg}</p></body>`, { headers: { "Content-Type": "text/html; charset=utf-8" } });

Deno.serve(async (req) => {
  const url = new URL(req.url);
  if (req.method === "OPTIONS") return new Response(null, { headers: CORS });

  const u = url.searchParams.get("u");
  if (u && /^[0-9a-f-]{36}$/i.test(u)) {
    await sb(`leads_2027?token=eq.${u}`, { method: "PATCH", body: JSON.stringify({ unsub_at: new Date().toISOString() }) });
    return page("Listo. No recibirás más emails sobre tu Mapa 2027.");
  }
  if (url.searchParams.get("job") === "followups") return Response.json({ sent: await followups() });
  if (req.method !== "POST") return new Response("OK");

  const j = await req.json().catch(() => null) as Record<string, unknown> | null;
  const email = String(j?.email ?? "").trim().toLowerCase().slice(0, 120);
  const day = Number(j?.day), month = Number(j?.month), year = j?.year ? Number(j.year) : null;
  const name = String(j?.name ?? "").replace(/[<>]/g, "").trim().slice(0, 40);
  if (j?.consent !== true || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email) || !validDate(day, month) || (year !== null && !(year >= 1900 && year <= 2027)))
    return Response.json({ ok: false }, { status: 400, headers: CORS });

  // upsert: um e-mail recebe a sequência uma vez; quem se descadastrou não volta a receber
  const ex = await (await sb(`leads_2027?select=id,email,nome,dia,mes,ano,token,d0_sent_at,unsub_at&email=eq.${encodeURIComponent(email)}`)).json();
  let lead: Lead & { d0_sent_at?: string | null; unsub_at?: string | null };
  if (ex[0]) lead = ex[0];
  else {
    const ins = await sb("leads_2027", {
      method: "POST", headers: { Prefer: "return=representation" },
      body: JSON.stringify({ email, nome: name || null, dia: day, mes: month, ano: year, ip: req.headers.get("x-forwarded-for")?.split(",")[0] ?? null, utm: j?.utm ?? null }),
    });
    if (!ins.ok) { console.error("insert", ins.status, await ins.text()); return Response.json({ ok: false }, { status: 500, headers: CORS }); }
    lead = (await ins.json())[0];
  }
  if (!lead.d0_sent_at && !lead.unsub_at) {
    try { await send(lead, d0(lead), "d0"); } catch (e) { console.error("d0", String(e)); return Response.json({ ok: false }, { status: 502, headers: CORS }); }
  }
  return Response.json({ ok: true }, { headers: CORS });
});
