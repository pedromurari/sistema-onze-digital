-- Cartão das assinaturas pelo Mercado Pago (03/12/2026). Mensal = preapproval
-- do MP (cobra sozinho todo mês); anual = pagamento único em até 12x.
alter table public.assinaturas add column if not exists mp_preapproval_id text;
create index if not exists assinaturas_mp_preapproval_idx on public.assinaturas (mp_preapproval_id) where mp_preapproval_id is not null;
create index if not exists assinatura_faturas_gateway_ref_idx on public.assinatura_faturas (gateway_referencia) where gateway_referencia is not null;
comment on column public.assinaturas.mp_preapproval_id is 'Assinatura mensal no cartão pelo Mercado Pago (preapproval). Ver _shared/assinatura-cartao.ts';
