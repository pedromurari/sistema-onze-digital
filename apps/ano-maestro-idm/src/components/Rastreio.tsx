"use client";

/**
 * Rastreamento do Mapa 2027 (09/12/2026): o mesmo funil do site institucional
 * (lib/rastreio.ts → edge function `site-evento` → tabela `site_eventos` + API de
 * Conversões do Meta + Google Ads), mais o que só esta página tem:
 *  - secao_vista: cada bloco da página que a pessoa chegou a ver (topo dele passou da
 *    linha de 60% da tela),
 *    com a ordem do bloco, pra achar onde a leitura morre;
 *  - os eventos da VSL saem de components/Vsl.tsx (vsl_cena, vsl_progresso, vsl_som,
 *    vsl_nome, vsl_saida).
 * Relatório: select * from mapa2027_funil(dia_ini, dia_fim).
 */
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { iniciarRastreio, paginaVista, rastrear } from "@/lib/rastreio";

function nomeDaSecao(el: Element, i: number): string {
  const proprio = el.getAttribute("data-secao") || el.getAttribute("aria-label");
  const titulo = proprio || el.querySelector("h1, h2")?.textContent || "";
  const limpo = titulo.replace(/\s+/g, " ").trim().slice(0, 60);
  return `${String(i + 1).padStart(2, "0")} ${limpo || "bloco"}`;
}

export default function Rastreio() {
  // Troca de tela sem recarregar (página ↔ checkout, 11/12/2026): conta a página vista, como antes.
  const caminho = usePathname();
  const anterior = useRef(caminho);
  useEffect(() => {
    if (anterior.current === caminho) return;
    anterior.current = caminho;
    paginaVista();
    rastrear("view_content", { metaEvento: "ViewContent", metaParams: { content_name: "mapa-2027", content_type: "product" } });
  }, [caminho]);
  useEffect(() => {
    iniciarRastreio();
    // Espera o pixel (até 2s) pra o PageView sair no navegador também; sem ele, vai só pelo servidor.
    let tentativas = 0;
    const t = setInterval(() => {
      tentativas++;
      if (window.fbq || tentativas >= 10) {
        clearInterval(t);
        paginaVista();
        rastrear("view_content", { metaEvento: "ViewContent", metaParams: { content_name: "mapa-2027", content_type: "product" } });
      }
    }, 200);

    // Seções vistas: observa os blocos de primeiro nível da página.
    const vistos = new Set<Element>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) {
        if (!e.isIntersecting || vistos.has(e.target)) continue;
        vistos.add(e.target);
        const lista = [...document.querySelectorAll(".site-main section")];
        const i = lista.indexOf(e.target);
        rastrear("secao_vista", { rotulo: nomeDaSecao(e.target, i), meta: { ordem: i + 1, total: lista.length } });
        io.unobserve(e.target);
      }
      // Bloco alto não chega a 50% na tela: conta quando o topo dele passa da linha de 60% da altura.
    }, { threshold: 0, rootMargin: "0px 0px -40% 0px" });
    // A página monta em etapas (VSL, depois o resto): observa o que existir agora e o que aparecer depois.
    const observar = () => document.querySelectorAll(".site-main section").forEach((s) => { if (!vistos.has(s)) io.observe(s); });
    observar();
    // a legenda da VSL muda o DOM várias vezes por segundo: confere no máximo a cada meio segundo
    let espera: ReturnType<typeof setTimeout> | null = null;
    const mo = new MutationObserver(() => { if (!espera) espera = setTimeout(() => { espera = null; observar(); }, 500); });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => { clearInterval(t); if (espera) clearTimeout(espera); io.disconnect(); mo.disconnect(); };
  }, []);
  return null;
}
