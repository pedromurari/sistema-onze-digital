"use client";

import { useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { UPSELLS, type UpsellKey } from "@/lib/upsells";
import { trackPurchase } from "@/lib/track";
import Imprint from "@/components/Imprint";

const WA: Record<string, string | undefined> = {
  mentoria: process.env.NEXT_PUBLIC_WA_MENTORIA,
  acompanamiento: process.env.NEXT_PUBLIC_WA_EQUIPO,
};

export default function WhatsAppAccess({ kind }: { kind: Extract<UpsellKey, "mentoria" | "acompanamiento"> }) {
  const q = useSearchParams();
  const u = UPSELLS[kind];
  const order = q.get("order_id") ?? "";
  useEffect(() => { trackPurchase(u.value, order || undefined, kind); }, [order, u.value, kind]);
  const msg = encodeURIComponent(`Hola, acabo de comprar "${u.deliveryTitle}". Mi pedido: ${order || "—"}`);
  const num = WA[kind];
  return (
    <main lang="es" className="mx-auto max-w-xl px-5 py-12 text-center">
      <p className="label">Año Maestro 2027 · Método NPS</p>
      <h1 className="display mt-3 text-4xl">{u.deliveryTitle}</h1>
      <p className="mt-4 text-lg text-muted">Tu plaza está confirmada. Pulsa el botón para abrir WhatsApp y enviar tu primer mensaje: ahí empieza tu acompañamiento.</p>
      {num ? (
        <a className="btn mt-8 w-full" href={`https://wa.me/${num}?text=${msg}`}>Abrir WhatsApp</a>
      ) : (
        <p className="card mt-8 p-4">Te escribiremos en menos de 24 h al email de tu pedido para activar tu WhatsApp.</p>
      )}
      <p className="mt-4 text-sm text-muted">Guarda tu número de pedido: {order || "lo encontrarás en el email de Digistore24"}.</p>
      <p className="mt-10 text-xs text-muted">El cobro lo realiza Digistore24.com · The debit will be performed by Digistore24.com</p>
      <Imprint />
    </main>
  );
}
