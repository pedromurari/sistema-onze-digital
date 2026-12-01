-- Vendas reais dos workshops por dia (01/12/2026).
--
-- Fonte da verdade pro agente Gestor de Tráfego calcular o custo REAL por
-- comprador: gasto da Meta (meta-ads) ÷ compradores daqui. O pixel perde
-- parte das compras; esta view não perde nenhuma (vem do banco de
-- pagamentos). Playbook da campanha: Obsidian "Cerebro Onze Digital/
-- Marketing/Campanha Workshops - Seu Ano 2027.md".
--
-- security_invoker: quem consulta só vê o que a RLS de workshop_inscricoes
-- já deixa ver (staff), a view não abre nada novo.
create or replace view public.vw_workshop_vendas_dia
with (security_invoker = true) as
select
  e.slug                                                   as workshop,
  (coalesce(i.pago_em, i.created_at) at time zone 'America/Sao_Paulo')::date as dia,
  count(*)                                                 as checkouts_iniciados,
  count(*) filter (where i.status = 'pago')                as compradores,
  count(*) filter (where i.status = 'pago' and i.bump_incluido) as com_bump,
  count(*) filter (where i.upsell_status = 'pago')         as com_upsell,
  coalesce(sum(i.valor_centavos) filter (where i.status = 'pago'), 0) / 100.0 as receita_ingresso,
  coalesce(sum(i.upsell_valor_centavos) filter (where i.upsell_status = 'pago'), 0) / 100.0 as receita_upsell,
  (coalesce(sum(i.valor_centavos) filter (where i.status = 'pago'), 0)
   + coalesce(sum(i.upsell_valor_centavos) filter (where i.upsell_status = 'pago'), 0)) / 100.0 as receita_total
from public.workshop_inscricoes i
join public.workshop_edicoes e on e.id = i.workshop_id
group by 1, 2;

grant select on public.vw_workshop_vendas_dia to authenticated;
