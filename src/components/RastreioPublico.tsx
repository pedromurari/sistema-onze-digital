/**
 * Liga o rastreamento do funil (src/lib/rastreio.ts) SÓ nas páginas públicas
 * de venda/checkout do sistema.idmpsi.com.br. Tela interna do CRM nunca é
 * medida (é equipe, não cliente).
 */
import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { configurarRastreio, iniciarRastreio, paginaVista } from '@/lib/rastreio';

const PUBLICAS = /^\/(matricula\/|workshop\/|inscricao\/|pagar\/|assinar\/|diva(\/|$))/;

export function RastreioPublico() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!PUBLICAS.test(pathname)) return;
    configurarRastreio({ pageViewNoMeta: false });
    iniciarRastreio();
    paginaVista();
  }, [pathname]);

  return null;
}
