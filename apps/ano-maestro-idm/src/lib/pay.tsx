"use client";

import { useEffect, useRef, useState } from "react";

/** Checkout próprio (Supabase edge function `mapa2027-checkout`): Pix na Efí, cartão no Mercado Pago. */
export const PAY_URL = "https://usqiyekfmwwnvkmkdlej.supabase.co/functions/v1/mapa2027-checkout";
export const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export type Acesso = { nome: string; url: string };
export type Resp = {
  erro?: string;
  pedido_id?: string;
  status?: "pendente" | "pago" | "recusado";
  status_detail?: string | null;
  valor_centavos?: number;
  acessos?: Acesso[];
  itens?: string[];
  produto?: string;
  pix?: { copia_e_cola: string; qr_code_base64?: string | null; expira_em?: string } | null;
};
export type Config = { mp_public_key: string | null; planos: Record<string, number>; bumps: Record<string, number>; upsells: Record<string, number> };

export async function chamar<T = Resp>(body: Record<string, unknown>): Promise<T> {
  const r = await fetch(PAY_URL, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({ erro: "Falha de conexão. Tente de novo." }));
  if (!r.ok && !(j as Resp).status) throw new Error((j as Resp).erro || "Não foi possível concluir agora.");
  return j as T;
}

export const brl = (centavos: number) => `R$ ${(centavos / 100).toFixed(2).replace(".", ",")}`;

export function mensagemRecusa(d?: string | null) {
  const m: Record<string, string> = {
    cc_rejected_insufficient_amount: "Saldo ou limite insuficiente. Tente outro cartão ou pague com Pix.",
    cc_rejected_bad_filled_security_code: "Código de segurança inválido. Confira e tente de novo.",
    cc_rejected_bad_filled_date: "Data de validade inválida. Confira e tente de novo.",
    cc_rejected_bad_filled_other: "Confira os dados do cartão.",
    cc_rejected_call_for_authorize: "O banco pediu autorização. Ligue para o seu banco ou pague com Pix.",
    cc_rejected_high_risk: "O pagamento foi recusado pelo antifraude. Tente pagar com Pix.",
  };
  return (d && m[d]) || "O cartão foi recusado. Tente outro cartão ou pague com Pix.";
}

let cfgPromise: Promise<Config> | null = null;
export function useConfig() {
  const [cfg, setCfg] = useState<Config | null>(null);
  useEffect(() => {
    cfgPromise ??= chamar<Config>({ acao: "config" });
    cfgPromise.then(setCfg).catch(() => { cfgPromise = null; });
  }, []);
  return cfg;
}

declare global {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  interface Window { MercadoPago?: any }
}

export type DadosCartao = { token: string; payment_method_id: string; issuer_id?: string; installments?: number; cpf?: string };

/** Card Payment Brick do Mercado Pago. O formulário é lido por ref no envio para o Brick não ser recriado a cada tecla. */
export function useBrick(opts: {
  id: string; publicKey: string | null | undefined; valorCentavos: number; email: string; ativo: boolean;
  aoEnviar: (c: DadosCartao) => Promise<void>;
}) {
  const ctl = useRef<{ unmount: () => Promise<void> } | null>(null);
  const envRef = useRef(opts.aoEnviar);
  const emailRef = useRef(opts.email);
  useEffect(() => { envRef.current = opts.aoEnviar; emailRef.current = opts.email; });

  useEffect(() => {
    if (!opts.ativo || !opts.publicKey || !opts.valorCentavos) return;
    let cancel = false;
    const montar = async () => {
      if (ctl.current) { try { await ctl.current.unmount(); } catch {} ctl.current = null; }
      if (cancel || !document.getElementById(opts.id)) return;
      const mp = new window.MercadoPago(opts.publicKey, { locale: "pt-BR" });
      ctl.current = await mp.bricks().create("cardPayment", opts.id, {
        initialization: { amount: opts.valorCentavos / 100, payer: { email: emailRef.current } },
        customization: {
          paymentMethods: { maxInstallments: 1 },
          // 10/12/2026: sem título repetido e com o valor no botão (o Pedro achou a tela do cartão confusa).
          visual: {
            hideFormTitle: true,
            texts: { formSubmit: `Pagar ${(opts.valorCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}` },
            style: { theme: "dark", customVariables: { baseColor: "#FFB800", formBackgroundColor: "#0c0e14" } },
          },
        },
        callbacks: {
          onReady: () => {},
          onError: (e: unknown) => console.error(e),
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          onSubmit: (d: any) => {
            const f = d?.formData ?? d;
            return envRef.current({
              token: f.token, payment_method_id: f.payment_method_id, issuer_id: f.issuer_id,
              installments: f.installments, cpf: f.payer?.identification?.number,
            });
          },
        },
      });
    };
    if (!window.MercadoPago) {
      const s = document.createElement("script");
      s.src = "https://sdk.mercadopago.com/js/v2";
      s.onload = () => void montar();
      document.body.appendChild(s);
    } else void montar();
    return () => {
      cancel = true;
      const c = ctl.current;
      ctl.current = null;
      try { Promise.resolve(c?.unmount()).catch(() => {}); } catch { /* já desmontado */ }
    };
  }, [opts.ativo, opts.publicKey, opts.valorCentavos, opts.id]);
}

/** Consulta o pedido a cada 4s enquanto o Pix está pendente. */
export function usePolling(pedidoId: string | null, ativo: boolean, aoPagar: (r: Resp) => void) {
  const cb = useRef(aoPagar);
  useEffect(() => { cb.current = aoPagar; });
  useEffect(() => {
    if (!pedidoId || !ativo) return;
    let vivo = true;
    const tick = async () => {
      try {
        const r = await chamar({ acao: "status", pedido_id: pedidoId });
        if (vivo && r.status === "pago") { cb.current(r); return; }
      } catch { /* tenta de novo */ }
      if (vivo) setTimeout(tick, 4000);
    };
    const t = setTimeout(tick, 4000);
    return () => { vivo = false; clearTimeout(t); };
  }, [pedidoId, ativo]);
}

export function PixBox({ pix, valor }: { pix: NonNullable<Resp["pix"]>; valor?: number }) {
  const [copiado, setCopiado] = useState(false);
  const qr = pix.qr_code_base64 ? (pix.qr_code_base64.startsWith("data:") ? pix.qr_code_base64 : `data:image/png;base64,${pix.qr_code_base64}`) : null;
  return (
    <div className="card mt-6 space-y-4 p-5 text-center">
      <p className="label">Pague com Pix{valor ? ` · ${brl(valor)}` : ""}</p>
      <p className="text-sm text-muted">Abra o app do seu banco, escolha Pix copia e cola e cole o código abaixo.</p>
      <button
        type="button"
        className="btn w-full"
        onClick={async () => { try { await navigator.clipboard.writeText(pix.copia_e_cola); setCopiado(true); setTimeout(() => setCopiado(false), 2500); } catch {} }}
      >
        {copiado ? "✓ Código copiado" : "Copiar código Pix"}
      </button>
      <p className="break-all rounded-lg border border-line bg-night p-3 text-left text-[11px] text-muted">{pix.copia_e_cola}</p>
      {qr && (
        <div className="hidden justify-center sm:flex">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={qr} alt="QR Code do Pix" className="size-48 rounded-lg bg-white p-2" />
        </div>
      )}
      <p className="flex items-center justify-center gap-2 text-sm text-gold-2">
        <span className="inline-block size-2 animate-pulse rounded-full bg-gold" /> Aguardando o pagamento. Esta tela atualiza sozinha.
      </p>
      <p className="text-xs text-muted">Pagou e fechou a tela? Sem problema: o acesso chega no seu e-mail assim que o Pix cair.</p>
    </div>
  );
}
