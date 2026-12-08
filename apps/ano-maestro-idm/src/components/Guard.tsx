"use client";

/**
 * Trava de acesso do Mapa 2027 (08/12/2026).
 *
 * O painel e as telas de acesso não confiam mais no `t` da URL: consultam o
 * pedido (`pedido` no link do e-mail, do checkout ou da área de membros) na
 * função mapa2027-checkout, que devolve `itens` = plano + bumps + upsells pagos.
 * Prévia interna (links de demonstração para a equipe): `demo=<PREVIA>`.
 */
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { chamar } from "@/lib/pay";

export const PREVIA = "idm-previa-27";
const MEMBROS = "https://institutodespertamente.com.br/login";

/** undefined = consultando · null = sem compra confirmada · string[] = o que foi comprado. */
export function useCompra(): { itens: string[] | null | undefined; previa: boolean } {
  const q = useSearchParams();
  const previa = q.get("demo") === PREVIA;
  const pedido = q.get("pedido") ?? "";
  const [itens, setItens] = useState<string[] | null | undefined>(previa ? ["e", "c", "p", "planner", "casal", "prosperidad", "dinero", "mapa-de-vida", "mapa-de-vida-esencial", "pareja"] : undefined);
  useEffect(() => {
    if (previa) return;
    if (!/^[0-9a-f-]{36}$/i.test(pedido)) { setItens(null); return; }
    let vivo = true;
    chamar({ acao: "status", pedido_id: pedido })
      .then((r) => { if (vivo) setItens(r.status === "pago" && r.itens?.length ? r.itens : null); })
      .catch(() => { if (vivo) setItens(null); });
    return () => { vivo = false; };
  }, [pedido, previa]);
  return { itens, previa };
}

/** Plano mais alto do pedido. */
export const tierDe = (itens: string[]) => (itens.includes("p") ? "p" : itens.includes("c") ? "c" : "e");

export function Carregando() {
  return (
    <main className="mx-auto grid min-h-[60vh] max-w-md place-items-center px-5 text-center">
      <p className="flex items-center gap-2 text-sm text-muted"><span className="inline-block size-2 animate-pulse rounded-full bg-gold" /> Abrindo o seu material…</p>
    </main>
  );
}

export function SemAcesso() {
  return (
    <main className="mx-auto max-w-md px-5 py-16 text-center">
      <p className="label">Instituto Despertamente · Mapa 2027</p>
      <h1 className="display mt-3 text-3xl">Não encontramos a compra deste link</h1>
      <p className="mt-3 text-muted">Abra pelo botão do e-mail de acesso ou entre na sua área de membros: tudo o que você comprou fica salvo lá.</p>
      <a href={MEMBROS} className="btn mt-6 w-full">Entrar na área de membros</a>
      <a href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`} className="mt-4 block text-sm text-gold-2 underline">Ainda não tem? Calcule grátis o seu Ano Pessoal 2027</a>
    </main>
  );
}

/** Mostra o conteúdo só se o pedido tiver algum dos itens de `precisa`. */
export default function Guard({ precisa, children }: { precisa: string[]; children: React.ReactNode }) {
  const { itens } = useCompra();
  if (itens === undefined) return <Carregando />;
  if (!itens || !precisa.some((k) => itens.includes(k))) return <SemAcesso />;
  return <>{children}</>;
}
