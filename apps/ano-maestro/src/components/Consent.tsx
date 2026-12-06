"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { setConsent, TRACKING_ON } from "@/lib/track";

export default function Consent() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!TRACKING_ON || localStorage.getItem("sn_consent")) return;
    const id = setTimeout(() => setOpen(true), 0);
    return () => clearTimeout(id);
  }, []);
  if (!open) return null;
  const choose = (g: boolean) => { setConsent(g); setOpen(false); };
  return (
    <div className="no-print fixed inset-x-3 bottom-3 z-50 mx-auto max-w-xl rounded-2xl border border-line bg-night-2 p-4 text-sm shadow-2xl">
      <p>Usamos cookies propias y de terceros (Google, Meta) para medir y mejorar nuestros anuncios. Puedes aceptarlas o rechazarlas. <Link href="/es/privacidad/" className="underline">Más información</Link></p>
      <div className="mt-3 flex gap-3">
        <button className="btn flex-1" onClick={() => choose(true)}>Aceptar</button>
        <button className="btn flex-1 !bg-transparent border border-line !text-paper" onClick={() => choose(false)}>Rechazar</button>
      </div>
    </div>
  );
}
