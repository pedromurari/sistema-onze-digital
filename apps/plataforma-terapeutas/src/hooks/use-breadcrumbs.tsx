'use client';

import { usePathname } from 'next/navigation';
import { useMemo } from 'react';

type BreadcrumbItem = {
  title: string;
  link: string;
};

// Nome de cada trecho da URL no caminho do topo do painel.
const NOMES: Record<string, string> = {
  dashboard: 'Painel',
  overview: 'Início',
  agenda: 'Agenda',
  clientes: 'Clientes',
  financeiro: 'Financeiro',
  'nota-fiscal': 'Fiscal e notas',
  conectores: 'Conectores',
  'link-da-bio': 'Link da bio',
  'meu-site': 'Meu site',
  guardiao: 'Guardião',
  sociedade: 'Sociedade IDM',
  configuracoes: 'Configurações',
  admin: 'Admin'
};
const routeMapping: Record<string, BreadcrumbItem[]> = {};

export function useBreadcrumbs() {
  const pathname = usePathname();

  const breadcrumbs = useMemo(() => {
    // Check if we have a custom mapping for this exact path
    if (routeMapping[pathname]) {
      return routeMapping[pathname];
    }

    // If no exact match, fall back to generating breadcrumbs from the path
    const segments = pathname.split('/').filter(Boolean);
    return segments
      .map((segment, index) => {
        const path = `/${segments.slice(0, index + 1).join('/')}`;
        const uuid = /^[0-9a-f-]{36}$/i.test(segment);
        // /nota-fiscal/recibo/<id>: o trecho "recibo" não tem página própria
        if (segment === 'recibo') return null;
        return {
          title: NOMES[segment] ?? (uuid ? (segments[index - 1] === 'recibo' ? 'Recibo' : 'Ficha') : segment.charAt(0).toUpperCase() + segment.slice(1)),
          link: path
        };
      })
      .filter((b): b is BreadcrumbItem => b !== null);
  }, [pathname]);

  return breadcrumbs;
}
