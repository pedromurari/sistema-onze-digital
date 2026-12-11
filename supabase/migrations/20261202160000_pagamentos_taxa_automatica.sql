-- 02/12/2026: toda parcela paga tem que sair com a taxa do gateway preenchida.
-- Pedido do Pedro ("todo pagamento que cair tem que preencher sozinho a taxa").
--
-- Achado: as baixas da SyncPay (14 em novembro) e da Efi saiam com
-- taxa_valor nulo -- o webhook da SyncPay lia um campo que ela nao manda
-- (final_amount; o certo e deposito_liquido/taxa_deposito) e os da Efi nem
-- tentavam. Sem taxa, o DRE e o faturamento do vendedor ficam inflados.
--
-- Duas camadas:
--  1) os webhooks gravam a taxa real quando o gateway informa (SyncPay manda
--     no payload; Efi nao manda, entao usa a tarifa desta tabela);
--  2) este trigger e a rede de seguranca: parcela que vira 'pago' sem taxa e
--     com conta conhecida aqui recebe a tarifa padrao da conta. Nunca
--     sobrescreve taxa ja preenchida.
create table if not exists public.gateway_taxas (
  conta_recebimento text primary key,
  taxa_pct numeric(6,3) not null default 0,   -- percentual sobre o valor pago
  taxa_fixa numeric(10,2) not null default 0, -- valor fixo por pagamento
  observacao text,
  atualizado_em timestamptz not null default now()
);

alter table public.gateway_taxas enable row level security;
grant select, insert, update, delete on public.gateway_taxas to authenticated;

create policy gateway_taxas_select on public.gateway_taxas
  for select using (( select public.tem_permissao('financeiro'::text, 'ver'::text) ));
create policy gateway_taxas_write on public.gateway_taxas
  for all using (( select public.tem_permissao('financeiro'::text, 'editar'::text) ))
  with check (( select public.tem_permissao('financeiro'::text, 'editar'::text) ));

insert into public.gateway_taxas (conta_recebimento, taxa_pct, taxa_fixa, observacao) values
  ('syncpay', 0,    0.85, 'R$0,85 por Pix (taxa_deposito nos webhooks de nov/dez 2026).'),
  ('efi',     1.19, 0,    'Pix Efi 1,19% -- tarifa padrao, A CONFIRMAR com o contrato. Boleto Efi o webhook grava a parte.'),
  ('c6',      0,    0,    'Pix direto na chave da empresa, sem taxa.'),
  ('inter',   0,    0,    'Pix direto na chave da empresa, sem taxa.'),
  ('pjbank',  0,    2.58, 'Boleto DKSoft/PJBank, R$2,58.')
on conflict (conta_recebimento) do nothing;

create or replace function public.pagamentos_taxa_padrao()
returns trigger
language plpgsql
security definer
set search_path to 'public'
as $$
declare
  t record;
begin
  if new.status = 'pago' and new.taxa_valor is null and new.conta_recebimento is not null then
    select taxa_pct, taxa_fixa into t from public.gateway_taxas where conta_recebimento = new.conta_recebimento;
    if found then
      new.taxa_valor := round(coalesce(new.valor, 0) * t.taxa_pct / 100 + t.taxa_fixa, 2);
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists pagamentos_taxa_padrao on public.pagamentos;
create trigger pagamentos_taxa_padrao
  before insert or update of status, taxa_valor, conta_recebimento, valor on public.pagamentos
  for each row execute function public.pagamentos_taxa_padrao();

-- Retroativo: SyncPay com o valor real do webhook (deposito_liquido), o resto
-- pela tabela. So parcelas pagas desde 01/11/2026 e ainda sem taxa.
update public.pagamentos p
set taxa_valor = round(p.valor - (l.payload->'data'->>'deposito_liquido')::numeric, 2)
from (
  select distinct on (pagamento_id) pagamento_id, payload
  from public.syncpay_webhook_logs
  where status_recebido ilike 'paid%' and payload->'data'->>'deposito_liquido' is not null
  order by pagamento_id, recebido_em desc
) l
where l.pagamento_id = p.id and p.status = 'pago' and p.taxa_valor is null
  and p.conta_recebimento = 'syncpay'
  and abs(p.valor - (l.payload->'data'->>'amount')::numeric) < 0.01;

update public.pagamentos p
set taxa_valor = round(coalesce(p.valor, 0) * g.taxa_pct / 100 + g.taxa_fixa, 2)
from public.gateway_taxas g
where g.conta_recebimento = p.conta_recebimento
  and p.status = 'pago' and p.taxa_valor is null and p.data_pagamento >= '2026-11-01';
