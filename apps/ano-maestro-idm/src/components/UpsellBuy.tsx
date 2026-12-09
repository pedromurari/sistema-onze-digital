"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { BASE, brl, chamar, mensagemRecusa, PixBox, useBrick, useConfig, usePolling, type Resp } from "@/lib/pay";
import { trackPurchase } from "@/lib/track";
import type { UpsellKey } from "@/lib/upsells";

/**
 * Fluxo pós-compra (08/12/2026):
 *   prosperidade (37) → sim: 7 Esferas · não: número do dinheiro (17)
 *   número do dinheiro → 7 Esferas
 *   7 Esferas (47) → sim: painel · não: 3 Esferas Essenciais (27) → painel
 * Quem comprou o Mestre 11 (t=p) já tem as 7 Esferas: pula direto para o painel.
 * Cada "sim" entra no parâmetro `x`, e o painel mostra o acesso a cada extra comprado.
 */
const ESFERAS = "__esferas";
const PROXIMO: Partial<Record<UpsellKey, { sim: string; nao: string }>> = {
  prosperidad: { sim: ESFERAS, nao: "numero-do-dinheiro" },
  dinero: { sim: ESFERAS, nao: ESFERAS },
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

  const [analise, setAnalise] = useState(false);
  const ir = (rota: string, comprou = false) => {
    const p = new URLSearchParams(q.toString());
    if (comprou) p.set("x", [...new Set([...(p.get("x") ?? "").split(",").filter(Boolean), k])].join(","));
    const destino = rota === ESFERAS ? (p.get("t") === "p" ? "mapa" : "mapa-de-vida") : rota;
    // Fim do funil (comprou ou recusou o último upsell): vai para a tela de entrar
    // com o e-mail da compra, não direto para o painel (pedido do Pedro, 09/12/2026).
    window.location.href = destino === "mapa" ? `${BASE}/acesso/?fim=1` : `${BASE}/${destino}/?${p.toString()}`;
  };
  const pago = (r: Resp) => { trackPurchase((r.valor_centavos ?? valor) / 100, r.pedido_id ?? filho ?? "", k); ir(PROXIMO[k]?.sim ?? "mapa", true); };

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
      else { setAnalise(true); setErro("Pagamento em análise pelo banco. Esta tela segue sozinha assim que aprovar."); }
    },
  });
  usePolling(filho, !!pix || analise, pago);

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
