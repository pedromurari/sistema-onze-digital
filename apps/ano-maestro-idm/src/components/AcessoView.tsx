"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BASE } from "@/lib/pay";
import { TIERS_ALL as TIERS } from "@/lib/offer";
import { lerAcesso, sairAcesso, type AcessoSalvo } from "@/lib/acesso";
import EntrarEmail from "@/components/EntrarEmail";

/** /acesso: entrar no painel do Mapa 2027 só com o e-mail da compra. */
export default function AcessoView() {
  const fim = useSearchParams().get("fim") === "1";
  const [salvo, setSalvo] = useState<AcessoSalvo | null>(null);
  useEffect(() => { if (!fim) setSalvo(lerAcesso()); }, [fim]);
  const plano = salvo?.plano ? TIERS.find((t) => t.key === salvo.plano)?.name : undefined;

  return (
    <main className="relative isolate overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top,rgba(255,184,0,0.10),transparent_55%),linear-gradient(180deg,var(--deep),var(--night)_75%)]" />
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-24 -z-10 size-[420px] -translate-x-1/2 rounded-full border border-gold/10" />
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-40 -z-10 size-[260px] -translate-x-1/2 rounded-full border border-gold/15" />

      <section className="mx-auto flex min-h-[78vh] max-w-md flex-col justify-center px-5 py-16 text-center">
        {fim && <p className="mx-auto mb-6 rounded-full border border-gold/40 bg-gold/10 px-4 py-2 text-sm text-gold-2">✦ Compra confirmada. Enviamos a confirmação para o seu e-mail.</p>}
        <p className="label text-gold">Instituto Despertamente · Mapa 2027</p>
        <h1 className="display mt-4 text-4xl leading-tight sm:text-5xl">
          Seu painel <span className="italic text-gold-2">2027</span>
        </h1>
        <p className="mx-auto mt-4 max-w-sm leading-relaxed text-muted">
          Sem senha. Digite o e-mail que você usou na compra e o seu painel abre com tudo o que o seu plano libera.
        </p>

        {salvo && (
          <div className="card mt-8 p-5 text-left">
            <p className="label">Já entrou neste aparelho</p>
            <p className="display mt-2 text-2xl">{salvo.nome ? `${salvo.nome}, ` : ""}seu mapa está aqui</p>
            {plano && <p className="mt-1 text-sm text-gold-2">{plano}</p>}
            <a href={`${BASE}/mapa/?${salvo.qs}`} className="btn mt-4 w-full">Abrir o meu painel</a>
            <button type="button" className="btn-ghost mt-3 w-full underline" onClick={() => { sairAcesso(); setSalvo(null); }}>
              Não é você? Sair e usar outro e-mail
            </button>
          </div>
        )}

        {!salvo && <EntrarEmail preencher={fim} />}

        <p className="mt-10 text-xs leading-relaxed text-muted/80">
          Comprou e não encontra? Responda o e-mail de confirmação da compra que a nossa equipe te ajuda.
        </p>
        <a href={`${BASE}/`} className="mt-3 text-sm text-gold-2 underline">Ainda não tem? Calcule grátis o seu Ano Pessoal 2027</a>
      </section>
    </main>
  );
}
