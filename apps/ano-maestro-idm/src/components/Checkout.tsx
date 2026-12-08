"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BUMPS, GUARANTEE_DAYS, TIERS, type Tier } from "@/lib/offer";
import { BASE, brl, chamar, mensagemRecusa, PixBox, useBrick, useConfig, usePolling, type Resp } from "@/lib/pay";
import { trackCheckout, trackPaymentInfo, trackPurchase } from "@/lib/track";
import Imprint from "@/components/Imprint";

const KEY = "am27br:pedido";

export default function Checkout() {
  const q = useSearchParams();
  const cfg = useConfig();
  const plano = (["e", "c", "p"].includes(q.get("plano") ?? "") ? q.get("plano") : "c") as Tier;
  const tier = TIERS.find((t) => t.key === plano)!;
  const [dd, mm] = (q.get("d") ?? "").split("-").map(Number);
  const ano = Number(q.get("y")) || undefined;

  const [nome, setNome] = useState((q.get("n") ?? "").slice(0, 60));
  const [email, setEmail] = useState("");
  const [whats, setWhats] = useState("");
  const [dia, setDia] = useState(dd ? String(dd) : "");
  const [mes, setMes] = useState(mm ? String(mm) : "");
  const [bumps, setBumps] = useState<string[]>([]);
  const [metodo, setMetodo] = useState<"pix" | "cartao">("pix");
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [pedido, setPedido] = useState<string | null>(null);
  const [pix, setPix] = useState<Resp["pix"]>(null);

  const bumpsVisiveis = BUMPS.filter((b) => !("hideFor" in b && b.hideFor === plano));
  const precoPlano = cfg?.planos[plano] ?? Math.round(tier.price * 100);
  const total = precoPlano + bumps.reduce((s, b) => s + (cfg?.bumps[b] ?? Math.round((BUMPS.find((x) => x.key === b)?.price ?? 0) * 100)), 0);

  const utm = useMemo(() => {
    const o: Record<string, string> = { _site: "idm" };
    for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gclid", "fbclid"]) {
      const v = q.get(k);
      if (v) o[k] = v;
    }
    return o;
  }, [q]);

  useEffect(() => { trackCheckout(precoPlano / 100); }, [precoPlano]);
  useEffect(() => { try { setPedido(localStorage.getItem(KEY)); } catch {} }, []);

  const dadosOk = nome.trim().length > 1 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && Number(dia) >= 1 && Number(mes) >= 1;

  const corpo = () => ({
    acao: "pagar", plano, bumps, nome: nome.trim(), email: email.trim(), whatsapp: whats,
    dia: Number(dia), mes: Number(mes), ano, utm, pedido_id: pedido ?? undefined,
  });

  const aposPago = (r: Resp) => {
    try { localStorage.removeItem(KEY); } catch {}
    const id = r.pedido_id ?? pedido ?? "";
    trackPurchase((r.valor_centavos ?? total) / 100, id, "mapa");
    const p = new URLSearchParams();
    p.set("pedido", id);
    p.set("n", nome.trim().split(/\s+/)[0]);
    p.set("d", `${String(dia).padStart(2, "0")}-${String(mes).padStart(2, "0")}`);
    if (ano) p.set("y", String(ano));
    p.set("t", plano);
    window.location.href = `${BASE}/prosperidade/?${p.toString()}`;
  };

  const guardar = (id?: string) => { if (id) { setPedido(id); try { localStorage.setItem(KEY, id); } catch {} } };

  async function pagarPix() {
    setErro(""); setEnviando(true);
    try {
      trackPaymentInfo(total / 100, "pix");
      const r = await chamar(corpo());
      if (r.erro && !r.status) throw new Error(r.erro);
      guardar(r.pedido_id);
      if (r.status === "pago") return aposPago(r);
      setPix(r.pix ?? null);
    } catch (e) { setErro((e as Error).message); } finally { setEnviando(false); }
  }

  useBrick({
    id: "brick-checkout", publicKey: cfg?.mp_public_key, valorCentavos: total, email,
    ativo: metodo === "cartao" && dadosOk && !pix,
    aoEnviar: async (cartao) => {
      setErro("");
      trackPaymentInfo(total / 100, "cartao");
      const r = await chamar({ ...corpo(), metodo: "cartao", cartao });
      guardar(r.pedido_id);
      if (r.status === "recusado") { const m = mensagemRecusa(r.status_detail); setErro(m); throw new Error(m); }
      if (r.erro && !r.status) { setErro(r.erro); throw new Error(r.erro); }
      if (r.status === "pago") aposPago(r);
      else setErro("Pagamento em análise pelo banco. O acesso chega no seu e-mail assim que for aprovado.");
    },
  });

  usePolling(pedido, !!pix, aposPago);

  return (
    <main className="mx-auto max-w-xl px-5 pb-16 pt-8">
      <header className="text-center">
        <p className="label">Instituto Despertamente · Checkout seguro</p>
        <h1 className="display mt-2 text-4xl">{tier.name}</h1>
        <p className="mt-1 text-muted">{tier.pitch}</p>
      </header>

      {!pix && (
        <form className="mt-8 space-y-5" onSubmit={(e) => { e.preventDefault(); if (metodo === "pix" && dadosOk) void pagarPix(); }}>
          <section className="card space-y-3 p-5">
            <p className="label">Seus dados</p>
            <input className="field" placeholder="Seu nome" autoComplete="name" value={nome} onChange={(e) => setNome(e.target.value)} />
            <input className="field" type="email" inputMode="email" autoComplete="email" placeholder="Seu melhor e-mail (o acesso chega aqui)" value={email} onChange={(e) => setEmail(e.target.value)} />
            <input className="field" type="tel" inputMode="tel" autoComplete="tel" placeholder="WhatsApp com DDD (opcional)" value={whats} onChange={(e) => setWhats(e.target.value)} />
            {!(dd && mm) && (
              <div className="grid grid-cols-2 gap-2">
                <select className="field" value={dia} onChange={(e) => setDia(e.target.value)}>
                  <option value="">Dia do nascimento</option>
                  {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
                </select>
                <select className="field" value={mes} onChange={(e) => setMes(e.target.value)}>
                  <option value="">Mês</option>
                  {Array.from({ length: 12 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
                </select>
              </div>
            )}
          </section>

          {bumpsVisiveis.map((b) => {
            const on = bumps.includes(b.key);
            return (
              <label key={b.key} className={`card flex cursor-pointer gap-3 border-dashed p-4 ${on ? "border-gold" : ""}`}>
                <input
                  type="checkbox" className="mt-1 size-5 accent-[#FFB800]" checked={on}
                  onChange={() => setBumps((x) => (on ? x.filter((k) => k !== b.key) : [...x, b.key]))}
                />
                <span>
                  <span className="block font-semibold text-gold-2">Sim, quero também: {b.name} · {brl(cfg?.bumps[b.key] ?? Math.round(b.price * 100))}</span>
                  <span className="mt-1 block text-sm text-muted">{b.pitch}</span>
                </span>
              </label>
            );
          })}

          <section className="card space-y-4 p-5">
            <div className="flex items-baseline justify-between">
              <p className="label">Total</p>
              <p className="display text-3xl text-gold-2">{brl(total)}</p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {(["pix", "cartao"] as const).map((m) => (
                <button
                  key={m} type="button" onClick={() => setMetodo(m)}
                  className={`rounded-full border px-4 py-2 text-sm ${metodo === m ? "border-gold bg-gold/15 text-gold-2" : "border-line text-muted"}`}
                >
                  {m === "pix" ? "Pix" : "Cartão de crédito"}
                </button>
              ))}
            </div>
            {metodo === "pix" ? (
              <button className="btn w-full" disabled={!dadosOk || enviando}>{enviando ? "Gerando seu Pix…" : `Gerar Pix de ${brl(total)}`}</button>
            ) : dadosOk ? (
              <div id="brick-checkout" />
            ) : (
              <p className="text-center text-sm text-muted">Preencha nome, e-mail e data para liberar o pagamento com cartão.</p>
            )}
            {erro && <p className="text-center text-sm text-red-300">{erro}</p>}
            <p className="text-center text-xs text-muted">Pagamento único · sem assinatura · acesso imediato no seu e-mail</p>
          </section>
        </form>
      )}

      {pix && <PixBox pix={pix} valor={total} />}

      <section className="card mt-6 p-5 text-sm text-muted">
        <p className="font-semibold text-gold-2">Garantia incondicional de {GUARANTEE_DAYS} dias</p>
        <p className="mt-1">Se o seu Mapa não fizer sentido pra você, responda o e-mail de acesso pedindo o reembolso. Devolvemos 100%, sem perguntas.</p>
      </section>
      <p className="mt-6 text-center text-xs text-muted">Pix processado pela Efí · Cartão processado pelo Mercado Pago · Instituto Despertamente</p>
      <Imprint />
    </main>
  );
}
