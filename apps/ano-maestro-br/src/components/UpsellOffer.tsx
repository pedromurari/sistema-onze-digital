"use client";

import type { Upsell, UpsellKey } from "@/lib/upsells";
import Imprint from "@/components/Imprint";
import UpsellBuy from "@/components/UpsellBuy";

export default function UpsellOffer({ u, k }: { u: Upsell; k: UpsellKey }) {
  return (
    <main className="stars mx-auto max-w-xl px-5 py-10">
      <p className="text-center text-sm text-gold-2">✓ Seu pedido está confirmado. Enviamos o acesso para o seu e-mail.</p>
      <p className="mt-1 text-center text-xs uppercase tracking-[0.2em] text-muted">{u.step}</p>
      <section className="rise mt-10 text-center">
        <p className="label">{u.eyebrow}</p>
        <h1 className="display mt-3 text-4xl leading-tight sm:text-5xl">{u.title}</h1>
        <p className="mx-auto mt-4 max-w-md text-lg text-muted">{u.lead}</p>
      </section>
      <div className="card mt-10 border-gold/50 p-6">
        <ul className="space-y-3">
          {u.items.map((i) => (
            <li key={i} className="flex gap-3"><span className="text-gold">✦</span><span>{i}</span></li>
          ))}
        </ul>
        <p className="display mt-6 text-center text-5xl text-gold-2">{u.price}</p>
        <div className="mt-5">
          <UpsellBuy k={k} cta="Sim, quero" />
        </div>
        <p className="mt-3 text-center text-xs text-muted">{u.note}</p>
      </div>
      <p className="mt-10 text-center text-xs text-muted">Pagamento seguro via Pix ou cartão · Garantia incondicional de 7 dias.</p>
      <Imprint />
    </main>
  );
}
