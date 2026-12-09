"use client";

/**
 * Acesso ao painel só com o e-mail (09/12/2026, pedido do Pedro).
 *
 * A tela /acesso chama `mapa2027-checkout` com acao "entrar"; o pedido pago
 * escolhido fica salvo neste navegador para o painel abrir sem o ?pedido= do
 * link do e-mail. Quem abre o painel pelo link do e-mail também fica salvo.
 */
import { chamar } from "@/lib/pay";

const KEY = "mapa2027_acesso";

export type AcessoSalvo = { pedido: string; qs: string; nome?: string; plano?: string };
export type PedidoEmail = { pedido_id: string; plano: string; itens: string[]; nome: string; d: string; qs: string };

export function lerAcesso(): AcessoSalvo | null {
  try {
    const s = localStorage.getItem(KEY);
    if (!s) return null;
    const a = JSON.parse(s) as AcessoSalvo;
    return a && /^[0-9a-f-]{36}$/i.test(a.pedido) && typeof a.qs === "string" ? a : null;
  } catch {
    return null;
  }
}

export function salvarAcesso(a: AcessoSalvo) {
  try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* modo privado */ }
}

// E-mail da compra guardado só neste aparelho para já vir preenchido na tela
// de entrada ao fim do funil (nunca vai na URL).
const KEY_EMAIL = "mapa2027_email";
export function guardarEmail(e: string) { try { localStorage.setItem(KEY_EMAIL, e.trim().toLowerCase()); } catch { /* modo privado */ } }
export function lerEmail() { try { return localStorage.getItem(KEY_EMAIL) ?? ""; } catch { return ""; } }

export function sairAcesso() {
  try { localStorage.removeItem(KEY); } catch { /* modo privado */ }
}

/** Só os parâmetros que o painel e as telas de acesso usam. */
export function qsDe(p: URLSearchParams) {
  const o = new URLSearchParams();
  for (const k of ["n", "d", "y", "pedido", "t"]) { const v = p.get(k); if (v) o.set(k, v); }
  return o.toString();
}

export async function entrarComEmail(email: string): Promise<{ pedidos: PedidoEmail[]; erro?: string }> {
  const r = await chamar<{ pedidos?: PedidoEmail[]; erro?: string }>({ acao: "entrar", email: email.trim().toLowerCase() });
  return { pedidos: r.pedidos ?? [], erro: r.erro };
}
