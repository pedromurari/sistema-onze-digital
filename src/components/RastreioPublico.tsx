/**
 * Liga o rastreamento do funil (src/lib/rastreio.ts) SÓ nas páginas públicas
 * de venda/checkout do sistema.institutodespertamente.com.br. Tela interna do CRM nunca é
 * medida (é equipe, não cliente).
 */
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { configurarRastreio, iniciarRastreio, paginaVista } from '@/lib/rastreio';

const PUBLICAS = /^\/(matricula\/|workshop\/|inscricao\/|pagar\/|assinar\/|diva(\/|$))/;

/** Microsoft Clarity (mesmo projeto do site): gravação de sessão do checkout. */
function carregarClarity() {
  const w = window as unknown as Record<string, unknown>;
  if (w.clarity) return;
  const fila: unknown[] = [];
  w.clarity = (...args: unknown[]) => { fila.push(args); };
  (w.clarity as { q?: unknown[] }).q = fila;
  const s = document.createElement('script');
  s.async = true;
  s.src = 'https://www.clarity.ms/tag/zn1fazdtrc';
  document.head.appendChild(s);
}

export function RastreioPublico() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!PUBLICAS.test(pathname)) return;
    carregarClarity();
    configurarRastreio({ pageViewNoMeta: false });
    iniciarRastreio();
    paginaVista();
  }, [pathname]);

  return null;
}
