"use client";

/**
 * Trava de acesso do Mapa 2027 (08/12/2026).
 *
 * O painel e as telas de acesso não confiam mais no `t` da URL: consultam o
 * pedido (`pedido` no link do e-mail, do checkout ou da área de membros) na
 * função mapa2027-checkout, que devolve `itens` = plano + bumps + upsells pagos.
 * Prévia interna (links de demonstração para a equipe): `demo=<PREVIA>`.
 *
 * Acesso por e-mail (09/12/2026): sem `pedido` na URL, usa o pedido salvo neste
 * navegador pela tela /acesso (ou por uma abertura anterior pelo link do
 * e-mail) e completa a URL com ele (n, d, y, pedido, t), que é de onde o
 * painel e as telas de acesso leem a data de nascimento.
 */
import { useEffect, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { chamar } from "@/lib/pay";
import { lerAcesso, qsDe, sairAcesso, salvarAcesso } from "@/lib/acesso";
import EntrarEmail from "@/components/EntrarEmail";

export const PREVIA = "idm-previa-27";
const MEMBROS = "https://institutodespertamente.com.br/login";

/** undefined = consultando · null = sem compra confirmada · string[] = o que foi comprado. */
export function useCompra(): { itens: string[] | null | undefined; previa: boolean } {
  const q = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const previa = q.get("demo") === PREVIA;
  const pedido = q.get("pedido") ?? "";
  const [itens, setItens] = useState<string[] | null | undefined>(previa ? ["e", "c", "p", "planner", "casal", "prosperidad", "dinero", "mapa-de-vida", "mapa-de-vida-esencial", "pareja"] : undefined);
  useEffect(() => {
    if (previa) return;
    if (!/^[0-9a-f-]{36}$/i.test(pedido)) {
      // Sem pedido no link: entra com o que ficou salvo neste aparelho.
      const salvo = lerAcesso();
      if (!salvo) { setItens(null); return; }
      const url = new URLSearchParams(q.toString());
      for (const [k, v] of new URLSearchParams(salvo.qs)) if (!url.get(k)) url.set(k, v);
      url.set("pedido", salvo.pedido);
      router.replace(`${pathname}?${url.toString()}`);
      return;
    }
    let vivo = true;
    chamar({ acao: "status", pedido_id: pedido })
      .then((r) => {
        if (!vivo) return;
        const pago = r.status === "pago" && !!r.itens?.length;
        setItens(pago ? r.itens! : null);
        const salvo = lerAcesso();
        if (pago && r.produto && ["e", "c", "p"].includes(r.produto)) {
          // Pedido principal pago aberto pelo link: guarda para a próxima vez entrar sem o link.
          salvarAcesso({ pedido, qs: qsDe(q), nome: q.get("n") ?? salvo?.nome, plano: r.produto });
        } else if (!pago && salvo?.pedido === pedido) sairAcesso();
      })
      .catch(() => { if (vivo) setItens(null); });
    return () => { vivo = false; };
  }, [pedido, previa, q, router, pathname]);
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

export function SemAcesso({ semItem = false }: { semItem?: boolean }) {
  if (semItem) {
    return (
      <main className="mx-auto max-w-md px-5 py-16 text-center">
        <p className="label">Instituto Despertamente · Mapa 2027</p>
        <h1 className="display mt-3 text-3xl">Este material não faz parte da sua compra</h1>
        <p className="mt-3 text-muted">O seu painel mostra tudo o que o seu plano libera.</p>
        <a href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/acesso/`} className="btn mt-6 w-full">Voltar para o meu painel</a>
      </main>
    );
  }
  return (
    <main className="mx-auto max-w-md px-5 py-16 text-center">
      <p className="label">Instituto Despertamente · Mapa 2027</p>
      <h1 className="display mt-3 text-3xl">Entre com o e-mail da compra</h1>
      <p className="mt-3 text-muted">Sem senha: digite o e-mail que você usou para pagar e o seu painel abre com o seu plano.</p>
      <EntrarEmail compacto />
      <a href={MEMBROS} className="btn-line mt-6 w-full">Prefiro entrar na área de membros</a>
      <a href={`${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}/`} className="mt-4 block text-sm text-gold-2 underline">Ainda não tem? Calcule grátis o seu Ano Pessoal 2027</a>
    </main>
  );
}

/** Mostra o conteúdo só se o pedido tiver algum dos itens de `precisa`. */
export default function Guard({ precisa, children }: { precisa: string[]; children: React.ReactNode }) {
  const { itens } = useCompra();
  if (itens === undefined) return <Carregando />;
  if (!itens) return <SemAcesso />;
  if (!precisa.some((k) => itens.includes(k))) return <SemAcesso semItem />;
  return <>{children}</>;
}
