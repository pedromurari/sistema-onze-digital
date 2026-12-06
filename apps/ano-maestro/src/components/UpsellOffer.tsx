"use client";

import Script from "next/script";
import { createElement } from "react";
import type { Upsell } from "@/lib/upsells";
import Imprint from "@/components/Imprint";

declare global {
  interface Window { digistoreUpsell?: () => void }
}

export default function UpsellOffer({ u }: { u: Upsell }) {
  return (
    <main className="stars mx-auto max-w-xl px-5 py-10">
      <p className="text-center text-xs uppercase tracking-[0.2em] text-muted">{u.step}</p>
      <div className="mt-4 h-1 w-full overflow-hidden rounded-full bg-line">
        <div className="h-full w-2/3 bg-gold" />
      </div>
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
        <div className="mt-5 flex justify-center">
          {createElement("digistore-upsell-button", { template: "light" })}
        </div>
        <p className="mt-3 text-center text-xs text-muted">{u.note}</p>
      </div>
      <p className="mt-10 text-center text-xs text-muted">El cobro lo realiza Digistore24.com · Garantía de 30 días.</p>
      <Imprint />
      <Script
        src="https://www.digistore24-scripts.com/service/digistore.js"
        strategy="afterInteractive"
        onReady={() => window.digistoreUpsell?.()}
      />
    </main>
  );
}
