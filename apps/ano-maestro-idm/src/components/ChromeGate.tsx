"use client";

import { usePathname } from "next/navigation";

/**
 * Menu e rodapé do site do Instituto: não entram na landing de campanha (/mapa-2027/), nem escondidos
 * (10/12/2026: a página não pode ter link nenhum para o resto do site). As outras páginas seguem iguais.
 */
export default function ChromeGate({ children }: { children: React.ReactNode }) {
  const p = usePathname();
  if (p === "/" || p === "") return null;
  return <>{children}</>;
}
