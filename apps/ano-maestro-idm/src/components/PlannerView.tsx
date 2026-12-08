"use client";

import { useSearchParams } from "next/navigation";
import Planner from "@/components/Planner";
import PrintButton from "@/components/PrintButton";
import Imprint from "@/components/Imprint";
import { isValidBirth } from "@/lib/numerology";

/** Entrega do order bump "Planner 2027 para imprimir" (checkout BR). */
export default function PlannerView() {
  const q = useSearchParams();
  const [d, m] = (q.get("d") ?? "").split("-").map(Number);
  const y = Number(q.get("y")) || 1990;
  const name = (q.get("n") ?? "").slice(0, 40) || "Você";
  const ok = isValidBirth({ day: d || 0, month: m || 0 });
  return (
    <main lang="pt-BR" className="mx-auto max-w-2xl px-5 py-10">
      <header className="text-center">
        <p className="label">Instituto Despertamente · Mapa 2027</p>
        <h1 className="display mt-3 text-4xl">Seu Planner 2027</h1>
        <p className="mt-2 text-muted">Imprima ou salve em PDF e use o ano inteiro.</p>
      </header>
      {ok ? <Planner name={name} birth={{ day: d, month: m, year: y }} /> : <p className="mt-10 text-center text-muted">Link incompleto. Abra pelo e-mail de acesso.</p>}
      {ok && <div className="no-print mt-8 text-center"><PrintButton label="Salvar em PDF / imprimir" /></div>}
      <Imprint />
    </main>
  );
}
