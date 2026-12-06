"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MONTHS } from "@/lib/copy";
import { isValidBirth, personalYear } from "@/lib/numerology";
import { trackPurchase } from "@/lib/track";
import Imprint from "@/components/Imprint";

const M = MONTHS.es;

/** Entrega del order bump 784421 "Regala un Mapa 2027": el comprador genera el panel Completo de otra persona. */
export default function GiftView() {
  const q = useSearchParams();
  const c = new URLSearchParams(q.get("custom") ?? "");
  const from = (q.get("buyer_first_name") ?? c.get("n") ?? "").slice(0, 30);
  const [name, setName] = useState("");
  const [d, setD] = useState("");
  const [m, setM] = useState("");
  const [link, setLink] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    trackPurchase(9, q.get("order_id") ?? undefined, "regalo");
  }, [q]);

  const birth = { day: Number(d), month: Number(m) };
  const ok = name.trim().length > 1 && isValidBirth(birth);

  const make = () => {
    const p = new URLSearchParams({ n: name.trim(), d: `${d.padStart(2, "0")}-${m.padStart(2, "0")}`, t: "c" });
    if (from) p.set("de", from);
    setLink(`${location.origin}/2027/es/mapa/?${p.toString()}`);
  };

  const msg = `🎁 ${from ? `${from} te regala` : "Te regalo"} tu Mapa del Año Maestro 2027: tu año mes a mes, tus Días de Oro y tus 7 Esferas. Ábrelo aquí: ${link}`;

  return (
    <main lang="es" className="mx-auto max-w-xl px-5 py-10">
      <header className="text-center">
        <p className="label">Año Maestro 2027 · Regalo</p>
        <h1 className="display mt-3 text-4xl">Regala un Mapa 2027</h1>
        <p className="mt-3 text-muted">
          Escribe el nombre y la fecha de nacimiento de la persona. Creamos su panel 2027 Completo y te damos el enlace para enviárselo.
        </p>
      </header>

      {!link ? (
        <form className="card mx-auto mt-8 space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); if (ok) make(); }}>
          <label className="block text-sm">
            ¿Para quién es?
            <input className="field mt-1" placeholder="Ej.: Mamá, Carlos…" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <div className="text-sm">
            Su fecha de nacimiento
            <div className="mt-1 grid grid-cols-2 gap-2">
              <select className="field" value={d} onChange={(e) => setD(e.target.value)}>
                <option value="">Día</option>
                {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
              </select>
              <select className="field" value={m} onChange={(e) => setM(e.target.value)}>
                <option value="">Mes</option>
                {M.map((x, i) => <option key={x} value={i + 1}>{x}</option>)}
              </select>
            </div>
          </div>
          <button className="btn w-full" disabled={!ok}>Crear su Mapa 2027 🎁</button>
        </form>
      ) : (
        <section className="card mx-auto mt-8 space-y-4 p-6 text-center">
          <p className="label">Listo</p>
          <p className="display text-3xl">
            {name} vive un Año Personal {personalYear(birth).number} en 2027
          </p>
          <p className="text-sm text-muted">Envíale el enlace. Puedes crear otro regalo cuando quieras.</p>
          <a className="btn block w-full" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer">
            Enviar por WhatsApp
          </a>
          <button
            className="btn-ghost w-full"
            onClick={() => { navigator.clipboard?.writeText(link); setCopied(true); }}
          >
            {copied ? "Enlace copiado ✓" : "Copiar enlace"}
          </button>
          <a className="block text-sm underline" href={link} target="_blank" rel="noreferrer">Ver su panel</a>
          <button className="text-sm text-muted underline" onClick={() => { setLink(""); setName(""); setD(""); setM(""); setCopied(false); }}>
            Crear otro regalo
          </button>
        </section>
      )}
      <Imprint />
    </main>
  );
}
