"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { BASE, brl, chamar, mensagemRecusa, PixBox, useBrick, useConfig, usePolling, type Resp } from "@/lib/pay";
import { trackPurchase } from "@/lib/track";
import type { UpsellKey } from "@/lib/upsells";

/** Fluxo pós-compra: prosperidade → (não) número do dinheiro → painel. */
const PROXIMO: Partial<Record<UpsellKey, { sim: string; nao: string }>> = {
  prosperidad: { sim: "mapa", nao: "numero-do-dinheiro" },
  dinero: { sim: "mapa", nao: "mapa" },
  "mapa-de-vida": { sim: "mapa", nao: "mapa-de-vida-essencial" },
  "mapa-de-vida-esencial": { sim: "mapa", nao: "mapa" },
  pareja: { sim: "mapa", nao: "mapa" },
};

export default function UpsellBuy({ k, cta }: { k: UpsellKey; cta: string }) {
  const q = useSearchParams();
  const cfg = useConfig();
  const pai = q.get("pedido");
  const [metodo, setMetodo] = useState<"pix" | "cartao" | null>(null);
  const [pix, setPix] = useState<Resp["pix"]>(null);
  const [filho, setFilho] = useState<string | null>(null);
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const valor = cfg?.upsells[k] ?? 0;

  const ir = (rota: string) => {
    const p = new URLSearchParams(q.toString());
    window.location.href = `${BASE}/${rota}/?${p.toString()}`;
  };
  const pago = (r: Resp) => { trackPurchase((r.valor_centavos ?? valor) / 100, r.pedido_id ?? filho ?? "", k); ir(PROXIMO[k]?.sim ?? "mapa"); };

  async function pagarPix() {
    setErro(""); setEnviando(true); setMetodo("pix");
    try {
      const r = await chamar({ acao: "upsell", pai_id: pai, produto: k, metodo: "pix" });
      if (r.erro && !r.status) throw new Error(r.erro);
      setFilho(r.pedido_id ?? null);
      if (r.status === "pago") return pago(r);
      setPix(r.pix ?? null);
    } catch (e) { setErro((e as Error).message); } finally { setEnviando(false); }
  }

  useBrick({
    id: "brick-upsell", publicKey: cfg?.mp_public_key, valorCentavos: valor, email: "",
    ativo: metodo === "cartao" && !!pai,
    aoEnviar: async (cartao) => {
      setErro("");
      const r = await chamar({ acao: "upsell", pai_id: pai, produto: k, metodo: "cartao", cartao });
      setFilho(r.pedido_id ?? null);
      if (r.status === "recusado") { const m = mensagemRecusa(r.status_detail); setErro(m); throw new Error(m); }
      if (r.erro && !r.status) { setErro(r.erro); throw new Error(r.erro); }
      if (r.status === "pago") pago(r);
      else setErro("Pagamento em análise. O acesso chega no seu e-mail assim que for aprovado.");
    },
  });
  usePolling(filho, !!pix, pago);

  if (!pai) return <p className="text-center text-sm text-muted">Link incompleto. Abra pelo e-mail de acesso.</p>;
  return (
    <div className="space-y-3">
      {!pix && (
        <>
          <button className="btn w-full" disabled={enviando || !cfg} onClick={() => void pagarPix()}>
            {enviando ? "Gerando seu Pix…" : `${cta} · Pix ${valor ? brl(valor) : ""}`}
          </button>
          {metodo !== "cartao" ? (
            <button type="button" className="w-full text-sm text-gold-2 underline" onClick={() => setMetodo("cartao")}>Prefiro pagar no cartão</button>
          ) : (
            <div id="brick-upsell" />
          )}
        </>
      )}
      {pix && <PixBox pix={pix} valor={valor} />}
      {erro && <p className="text-center text-sm text-red-300">{erro}</p>}
      <button type="button" className="w-full pt-2 text-xs text-muted underline" onClick={() => ir(PROXIMO[k]?.nao ?? "mapa")}>
        Não, obrigado. Quero ir para o meu Mapa.
      </button>
    </div>
  );
}
