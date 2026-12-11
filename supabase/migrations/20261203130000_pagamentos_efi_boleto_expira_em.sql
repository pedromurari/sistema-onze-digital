-- 03/12/2026: boleto da Efi ganha validade propria.
-- Antes Pix e boleto dividiam pagamentos.efi_expira_em. Quando o Pix passou a
-- valer 1 ano e a ser regerado, o boleto antigo (vence em 3 dias uteis) voltava
-- a aparecer como valido no checkout (caso Tania Correa Pinto). Agora:
--   efi_expira_em        -> so do Pix
--   efi_boleto_expira_em -> so do boleto
alter table public.pagamentos add column if not exists efi_boleto_expira_em timestamptz;

-- Boleto sem Pix da Efi na parcela: a data gravada era do boleto mesmo.
update public.pagamentos
set efi_boleto_expira_em = efi_expira_em
where link_boleto_efi is not null and link_pagamento_efi is null and efi_boleto_expira_em is null;

-- Boleto + Pix na mesma parcela: nao da pra saber qual dos dois gravou a data.
-- Trata o boleto como vencido -- se o aluno pedir boleto, nasce um novo.
update public.pagamentos
set efi_boleto_expira_em = now() - interval '1 second'
where link_boleto_efi is not null and link_pagamento_efi is not null and efi_boleto_expira_em is null;
