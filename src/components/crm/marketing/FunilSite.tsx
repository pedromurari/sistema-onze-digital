/**
 * Funil do site — rastreamento próprio (site_eventos), por produto e por
 * campanha. Responde "como foram as campanhas hoje" com dado do sistema:
 * visitas, quem ficou, rolou, clicou no WhatsApp/checkout, preencheu
 * formulário, gerou pedido e comprou. Vendas fechadas fora do site (WhatsApp)
 * aparecem em "Vendas enviadas ao Meta".
 */
import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';

type LinhaProduto = {
  produto: string; visitantes: number; visitantes_anuncio: number; visualizacoes: number;
  ficou_30s: number; rolou_50: number; assistiu_video: number; clicou_algo: number;
  clicou_whatsapp: number; clicou_checkout: number; comecou_formulario: number; enviou_formulario: number;
  chegou_checkout: number; gerou_pedido: number; comprou_no_site: number; valor_site: number;
};
type LinhaCampanha = {
  origem: string; campanha: string; anuncio: string; visitantes: number; clicou_whatsapp: number;
  clicou_checkout: number; enviou_formulario: number; chegou_checkout: number; gerou_pedido: number;
  comprou_no_site: number; valor_site: number;
};
type Venda = { produto: string; valor: number; origem: string; action_source: string; utm_campaign: string | null; enviado_em: string };

const hojeBR = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'America/Sao_Paulo' }));
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const brl = (v: number) => Number(v || 0).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
const pct = (a: number, b: number) => (b > 0 ? `${Math.round((a / b) * 100)}%` : '—');

const PERIODOS = [
  { id: 'hoje', label: 'Hoje', dias: 0 },
  { id: 'ontem', label: 'Ontem', dias: 1 },
  { id: '7d', label: '7 dias', dias: 6 },
  { id: '30d', label: '30 dias', dias: 29 },
] as const;

export function FunilSite() {
  const [periodo, setPeriodo] = useState<(typeof PERIODOS)[number]['id']>('hoje');
  const [produtos, setProdutos] = useState<LinhaProduto[]>([]);
  const [campanhas, setCampanhas] = useState<LinhaCampanha[]>([]);
  const [vendas, setVendas] = useState<Venda[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    const p = PERIODOS.find((x) => x.id === periodo)!;
    const fim = hojeBR();
    if (p.id === 'ontem') fim.setDate(fim.getDate() - 1);
    const inicio = new Date(fim);
    if (p.id !== 'ontem') inicio.setDate(inicio.getDate() - p.dias);
    const args = { p_inicio: iso(inicio), p_fim: iso(fim) };
    const desde = new Date(`${iso(inicio)}T00:00:00-03:00`).toISOString();
    const ate = new Date(new Date(`${iso(fim)}T00:00:00-03:00`).getTime() + 86400_000).toISOString();

    setCarregando(true); setErro('');
    // bind: solto do objeto, o rpc perde o `this` e quebra com "reading 'rest'"
    // -- derrubava o sistema inteiro pra quem abria no Gestor de Tráfego (04/12/2026).
    const rpc = supabase.rpc.bind(supabase) as unknown as (f: string, a: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
    Promise.all([
      rpc('site_funil', args),
      rpc('site_funil_campanhas', args),
      (supabase.from('meta_compras_enviadas' as never) as any)
        .select('produto, valor, origem, action_source, utm_campaign, enviado_em')
        .gte('enviado_em', desde).lt('enviado_em', ate).order('enviado_em', { ascending: false }),
    ]).then(([a, b, c]) => {
      if (a.error || b.error) setErro((a.error ?? b.error)!.message);
      setProdutos((a.data as LinhaProduto[]) ?? []);
      setCampanhas((b.data as LinhaCampanha[]) ?? []);
      setVendas((c.data as Venda[]) ?? []);
      setCarregando(false);
    });
  }, [periodo]);

  const tot = produtos.reduce((s, r) => ({
    visitantes: s.visitantes + Number(r.visitantes), anuncio: s.anuncio + Number(r.visitantes_anuncio),
    wpp: s.wpp + Number(r.clicou_whatsapp), checkout: s.checkout + Number(r.chegou_checkout),
    form: s.form + Number(r.enviou_formulario), pedido: s.pedido + Number(r.gerou_pedido),
  }), { visitantes: 0, anuncio: 0, wpp: 0, checkout: 0, form: 0, pedido: 0 });
  const totVendas = vendas.reduce((s, v) => s + Number(v.valor), 0);

  const th = 'px-2 py-2 text-right font-semibold text-gray-500 whitespace-nowrap';
  const td = 'px-2 py-1.5 text-right tabular-nums whitespace-nowrap';

  return (
    <div className="rounded-2xl border border-gray-100 shadow-sm bg-white p-5 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-black text-gray-900">Funil do site (rastreamento próprio)</h2>
          <p className="text-xs text-gray-500">institutodespertamente.com.br + checkout. Pessoas únicas em cada passo. Horário de Brasília.</p>
        </div>
        <div className="flex gap-1">
          {PERIODOS.map((p) => (
            <button key={p.id} onClick={() => setPeriodo(p.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${periodo === p.id ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600'}`}>
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {erro && <p className="text-sm text-red-600">{erro}</p>}

      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {[
          ['Visitantes', tot.visitantes], ['Vindos de anúncio', tot.anuncio], ['Clicaram WhatsApp', tot.wpp],
          ['Enviaram formulário', tot.form], ['Chegaram no checkout', tot.checkout], ['Geraram pedido', tot.pedido],
          ['Vendas (todas)', `${vendas.length} · ${brl(totVendas)}`],
        ].map(([l, v]) => (
          <div key={String(l)} className="rounded-xl bg-gray-50 p-3">
            <p className="text-[11px] text-gray-500">{l}</p>
            <p className="text-lg font-black text-gray-900 tabular-nums">{carregando ? '—' : v}</p>
          </div>
        ))}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="border-b border-gray-100">
            <tr>
              <th className="px-2 py-2 text-left font-semibold text-gray-500">Produto / página</th>
              <th className={th}>Visitantes</th><th className={th}>De anúncio</th><th className={th}>Ficou 30s</th>
              <th className={th}>Rolou 50%</th><th className={th}>Vídeo</th><th className={th}>WhatsApp</th>
              <th className={th}>→ Checkout</th><th className={th}>Form. enviado</th><th className={th}>No checkout</th>
              <th className={th}>Pedido</th><th className={th}>Compra site</th><th className={th}>Conversão</th>
            </tr>
          </thead>
          <tbody>
            {produtos.map((r) => {
              const acao = Number(r.clicou_whatsapp) + Number(r.enviou_formulario) + Number(r.gerou_pedido);
              return (
                <tr key={r.produto} className="border-b border-gray-50">
                  <td className="px-2 py-1.5 font-semibold text-gray-800">{r.produto}</td>
                  <td className={td}>{r.visitantes}</td><td className={td}>{r.visitantes_anuncio}</td>
                  <td className={td}>{r.ficou_30s}</td><td className={td}>{r.rolou_50}</td><td className={td}>{r.assistiu_video}</td>
                  <td className={td}>{r.clicou_whatsapp}</td><td className={td}>{r.clicou_checkout}</td>
                  <td className={td}>{r.enviou_formulario}</td><td className={td}>{r.chegou_checkout}</td>
                  <td className={td}>{r.gerou_pedido}</td>
                  <td className={td}>{r.comprou_no_site}{Number(r.valor_site) > 0 ? ` · ${brl(r.valor_site)}` : ''}</td>
                  <td className={`${td} font-bold`} title="(WhatsApp + formulário + pedido) ÷ visitantes">{pct(acao, Number(r.visitantes))}</td>
                </tr>
              );
            })}
            {!carregando && !produtos.length && (
              <tr><td colSpan={13} className="px-2 py-6 text-center text-gray-400">Sem visitas registradas no período. O rastreamento começou em 02/12/2026.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="overflow-x-auto">
        <h3 className="text-sm font-bold text-gray-900 mb-1">Por campanha / anúncio (UTM)</h3>
        <table className="w-full text-xs">
          <thead className="border-b border-gray-100">
            <tr>
              <th className="px-2 py-2 text-left font-semibold text-gray-500">Origem</th>
              <th className="px-2 py-2 text-left font-semibold text-gray-500">Campanha</th>
              <th className="px-2 py-2 text-left font-semibold text-gray-500">Anúncio</th>
              <th className={th}>Visitantes</th><th className={th}>WhatsApp</th><th className={th}>→ Checkout</th>
              <th className={th}>Form.</th><th className={th}>No checkout</th><th className={th}>Pedido</th><th className={th}>Compra site</th>
            </tr>
          </thead>
          <tbody>
            {campanhas.map((r, i) => (
              <tr key={i} className="border-b border-gray-50">
                <td className="px-2 py-1.5">{r.origem}</td>
                <td className="px-2 py-1.5 max-w-[260px] truncate" title={r.campanha}>{r.campanha}</td>
                <td className="px-2 py-1.5 max-w-[200px] truncate" title={r.anuncio}>{r.anuncio}</td>
                <td className={td}>{r.visitantes}</td><td className={td}>{r.clicou_whatsapp}</td><td className={td}>{r.clicou_checkout}</td>
                <td className={td}>{r.enviou_formulario}</td><td className={td}>{r.chegou_checkout}</td><td className={td}>{r.gerou_pedido}</td>
                <td className={td}>{r.comprou_no_site}{Number(r.valor_site) > 0 ? ` · ${brl(r.valor_site)}` : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div>
        <h3 className="text-sm font-bold text-gray-900 mb-1">Vendas enviadas ao Meta (API de Conversões)</h3>
        <p className="text-xs text-gray-500 mb-2">Toda venda paga vira "Compra" no Meta, inclusive Pix pago depois e matrícula fechada no WhatsApp, pra campanha otimizar por venda de verdade.</p>
        <div className="space-y-1">
          {vendas.map((v, i) => (
            <div key={i} className="flex flex-wrap justify-between gap-2 text-xs border-b border-gray-50 py-1">
              <span className="font-semibold text-gray-800">{v.produto}</span>
              <span className="text-gray-500">{v.action_source === 'website' ? 'site' : 'fora do site'}{v.utm_campaign ? ` · ${v.utm_campaign}` : ''}</span>
              <span className="tabular-nums">{brl(v.valor)}</span>
              <span className="text-gray-400">{new Date(v.enviado_em).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}</span>
            </div>
          ))}
          {!carregando && !vendas.length && <p className="text-xs text-gray-400">Nenhuma venda no período.</p>}
        </div>
      </div>
    </div>
  );
}
