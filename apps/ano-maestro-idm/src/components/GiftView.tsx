"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MONTHS } from "@/lib/copy";
import { isValidBirth, personalYear } from "@/lib/numerology";
import { trackPurchase } from "@/lib/track";
import Imprint from "@/components/Imprint";

const M = MONTHS.pt;

/** Entrega do order bump "Presenteie um Mapa 2027": o comprador gera o painel Completo de outra pessoa. */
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
    setLink(`${location.origin}${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/mapa/?${p.toString()}`);
  };

  const msg = `🎁 ${from ? `${from} te deu de presente` : "Te dei de presente"} o seu Mapa 2027 do Instituto Despertamente: o seu ano mês a mês, os seus Dias de Ouro e as suas 7 Esferas. Abra aqui: ${link}`;

  return (
    <main lang="pt-BR" className="mx-auto max-w-xl px-5 py-10">
      <header className="text-center">
        <p className="label">Instituto Despertamente · Presente</p>
        <h1 className="display mt-3 text-4xl">Presenteie um Mapa 2027</h1>
        <p className="mt-3 text-muted">
          Digite o nome e a data de nascimento da pessoa. Criamos o painel 2027 Completo dela e te damos o link para enviar.
        </p>
      </header>

      {!link ? (
        <form className="card mx-auto mt-8 space-y-4 p-6" onSubmit={(e) => { e.preventDefault(); if (ok) make(); }}>
          <label className="block text-sm">
            Para quem é?
            <input className="field mt-1" placeholder="Ex.: Mãe, Carlos…" value={name} onChange={(e) => setName(e.target.value)} />
          </label>
          <div className="text-sm">
            Data de nascimento da pessoa
            <div className="mt-1 grid grid-cols-2 gap-2">
              <select className="field" value={d} onChange={(e) => setD(e.target.value)}>
                <option value="">Dia</option>
                {Array.from({ length: 31 }, (_, i) => <option key={i} value={i + 1}>{i + 1}</option>)}
              </select>
              <select className="field" value={m} onChange={(e) => setM(e.target.value)}>
                <option value="">Mês</option>
                {M.map((x, i) => <option key={x} value={i + 1}>{x}</option>)}
              </select>
            </div>
          </div>
          <button className="btn w-full" disabled={!ok}>Criar o Mapa 2027 dela 🎁</button>
        </form>
      ) : (
        <section className="card mx-auto mt-8 space-y-4 p-6 text-center">
          <p className="label">Pronto</p>
          <p className="display text-3xl">
            {name} vive um Ano Pessoal {personalYear(birth).number} em 2027
          </p>
          <p className="text-sm text-muted">Envie o link para a pessoa. Você pode criar outro presente quando quiser.</p>
          <a className="btn block w-full" href={`https://wa.me/?text=${encodeURIComponent(msg)}`} target="_blank" rel="noreferrer">
            Enviar pelo WhatsApp
          </a>
          <button
            className="btn-ghost w-full"
            onClick={() => { navigator.clipboard?.writeText(link); setCopied(true); }}
          >
            {copied ? "Link copiado ✓" : "Copiar link"}
          </button>
          <a className="block text-sm underline" href={link} target="_blank" rel="noreferrer">Ver o painel</a>
          <button className="text-sm text-muted underline" onClick={() => { setLink(""); setName(""); setD(""); setM(""); setCopied(false); }}>
            Criar outro presente
          </button>
        </section>
      )}
      <Imprint />
    </main>
  );
}
