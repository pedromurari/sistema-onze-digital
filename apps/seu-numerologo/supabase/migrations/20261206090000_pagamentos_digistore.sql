-- Vendas da Digistore24 (Ano Maestro 2027, Espanha) entram no financeiro do CRM (tabela pagamentos).
-- Valor gravado em BRL (convertido na data da venda); o original em EUR fica em valor_original/moeda_original.

alter table public.pagamentos drop constraint if exists pagamentos_conta_recebimento_check;
alter table public.pagamentos add constraint pagamentos_conta_recebimento_check check (
  conta_recebimento is null or conta_recebimento = any (array['inter','c6','mercado_pago','asaas','voomp','syncpay','pjbank','efi','digistore','outro'])
);

alter table public.pagamentos drop constraint if exists pagamentos_status_check;
alter table public.pagamentos add constraint pagamentos_status_check check (
  status = any (array['pago','pendente','atrasado','isento','estornado'])
);

alter table public.pagamentos add column if not exists digistore_ref text;
alter table public.pagamentos add column if not exists valor_original numeric(10,2);
alter table public.pagamentos add column if not exists moeda_original text;
alter table public.pagamentos add column if not exists cambio numeric(10,4);
create unique index if not exists pagamentos_digistore_ref_unique on public.pagamentos (digistore_ref) where digistore_ref is not null;

insert into public.produtos (nome, slug)
select 'Ano Maestro 2027 (Espanha)', 'ano-maestro-2027-es'
where not exists (select 1 from public.produtos where slug = 'ano-maestro-2027-es');

-- Digistore24: 7,9% + 1 EUR por venda (taxa fixa aproximada em BRL).
insert into public.gateway_taxas (conta_recebimento, taxa_pct, taxa_fixa, observacao)
select 'digistore', 7.9, 6.00, 'Digistore24: 7,9% + 1 EUR por venda (fixa aprox. em BRL). Payout via PayPal PJ.'
where not exists (select 1 from public.gateway_taxas where conta_recebimento = 'digistore');
