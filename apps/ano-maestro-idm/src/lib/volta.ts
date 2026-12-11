/**
 * Volta do checkout (11/12/2026): 11 das 15 pessoas que abriram o checkout voltaram para a página e o vídeo
 * recomeçava do zero, sem a oferta. Guardamos as respostas dela na hora do clique em comprar; quem voltar em
 * até 24h cai direto no cartão da oferta. Só neste aparelho; some quando a compra é paga.
 */
const KEY = "am27br:volta";
const VALE_MS = 24 * 60 * 60 * 1000;
export type Volta = { ts: number; name: string; day: string; month: string; year: string; resp: Record<string, string> };

export function salvarVolta(v: Omit<Volta, "ts">) {
  try { localStorage.setItem(KEY, JSON.stringify({ ...v, ts: Date.now() })); } catch { /* modo privado */ }
}
export function lerVolta(): Volta | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? "null") as Volta | null;
    if (!v || typeof v.ts !== "number" || Date.now() - v.ts > VALE_MS) return null;
    return { ts: v.ts, name: String(v.name ?? ""), day: String(v.day ?? ""), month: String(v.month ?? ""), year: String(v.year ?? ""), resp: v.resp && typeof v.resp === "object" ? v.resp : {} };
  } catch { return null; }
}
export function limparVolta() { try { localStorage.removeItem(KEY); } catch { /* idem */ } }
