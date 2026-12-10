"use client";

import { useEffect, useState } from "react";
import { BASE } from "@/lib/pay";
import { TIERS_ALL as TIERS } from "@/lib/offer";
import { entrarComEmail, lerEmail, salvarAcesso, type PedidoEmail } from "@/lib/acesso";

const nomePlano = (k: string) => TIERS.find((t) => t.key === k)?.name ?? "Mapa 2027";

export function abrirPainel(p: PedidoEmail) {
  salvarAcesso({ pedido: p.pedido_id, qs: p.qs, nome: p.nome, plano: p.plano });
  window.location.href = `${BASE}/mapa/?${p.qs}`;
}

/** Campo único de e-mail + "Entrar no meu painel". Usado em /acesso e na tela SemAcesso. */
export default function EntrarEmail({ compacto = false, preencher = false }: { compacto?: boolean; preencher?: boolean }) {
  const [email, setEmail] = useState("");
  useEffect(() => { if (preencher) { const e = lerEmail(); if (e) setEmail(e); } }, [preencher]);
  const [enviando, setEnviando] = useState(false);
  const [msg, setMsg] = useState("");
  const [opcoes, setOpcoes] = useState<PedidoEmail[] | null>(null);
  const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());

  async function enviar(e: React.FormEvent) {
    e.preventDefault();
    if (!ok || enviando) return;
    setMsg(""); setOpcoes(null); setEnviando(true);
    try {
      const { pedidos, erro } = await entrarComEmail(email);
      if (erro) { setMsg(erro); return; }
      if (!pedidos.length) {
        setMsg("Não encontramos uma compra confirmada com este e-mail. Confira se é o mesmo e-mail usado no pagamento. Pagou com Pix agora há pouco? Espere 1 minuto e tente de novo.");
        return;
      }
      if (pedidos.length === 1) return abrirPainel(pedidos[0]);
      setOpcoes(pedidos);
    } catch (err) {
      setMsg((err as Error).message || "Não foi possível entrar agora. Tente de novo em instantes.");
    } finally {
      setEnviando(false);
    }
  }

  if (opcoes) {
    return (
      <div className="mt-6 space-y-3 text-left">
        <p className="text-sm text-muted">Encontramos mais de um Mapa neste e-mail. Qual você quer abrir?</p>
        {opcoes.map((p) => (
          <button key={p.pedido_id} type="button" onClick={() => abrirPainel(p)} className="card flex w-full items-center justify-between gap-3 p-4 text-left transition hover:border-gold/50">
            <span>
              <span className="display block text-xl">{p.nome || "Seu Mapa"}{p.d ? <span className="text-muted"> · {p.d.replace("-", "/")}</span> : null}</span>
              <span className="label mt-1 block text-gold-2">{nomePlano(p.plano)}{p.itens.length > 1 ? ` + ${p.itens.length - 1} extra${p.itens.length > 2 ? "s" : ""}` : ""}</span>
            </span>
            <span aria-hidden className="text-gold">→</span>
          </button>
        ))}
        <button type="button" className="btn-ghost mt-2 underline" onClick={() => setOpcoes(null)}>Usar outro e-mail</button>
      </div>
    );
  }

  return (
    <form onSubmit={enviar} className={`${compacto ? "mt-5" : "mt-8"} space-y-3 text-left`} noValidate>
      <label htmlFor="entrar-email" className="label block">E-mail usado na compra</label>
      <input
        id="entrar-email"
        type="email"
        inputMode="email"
        autoComplete="email"
        autoCapitalize="none"
        spellCheck={false}
        required
        className="field"
        placeholder="seuemail@exemplo.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
      />
      <button type="submit" className="btn w-full" disabled={!ok || enviando}>
        {enviando ? "Procurando a sua compra…" : "Entrar no meu painel"}
      </button>
      {msg && <p role="status" className="text-sm leading-relaxed text-gold-2">{msg}</p>}
    </form>
  );
}
