-- Teto de parcelas no cartão por edição de workshop (03/12/2026).
-- Padrão 1 = à vista, como o Seu Ano 2027 já vendia. Cicatrizes que Curam: até 5x.
alter table public.workshop_edicoes
  add column if not exists max_parcelas smallint not null default 1
  check (max_parcelas between 1 and 12);
comment on column public.workshop_edicoes.max_parcelas is 'Máximo de parcelas no cartão (Mercado Pago). 1 = à vista.';

-- A página pública de checkout lê workshop_edicoes com grant por coluna;
-- sem isto o select inteiro falha e a página mostra "Inscrições fechadas".
grant select (max_parcelas) on public.workshop_edicoes to anon, authenticated;
