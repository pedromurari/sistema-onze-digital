-- Ano do ciclo que o Mapa 7 Esferas do workshop mostra (30/11/2026).
-- "Seu Ano 2027" é vendido em dezembro de 2026: o Ano Pessoal que importa
-- é o de 2027, não o do dia em que a pessoa abre o mapa. Null = usa o ano
-- corrente, como a ferramenta sempre fez.
alter table public.workshop_edicoes add column if not exists ano_ciclo integer
  check (ano_ciclo is null or ano_ciclo between 2020 and 2100);
grant select (ano_ciclo) on public.workshop_edicoes to anon;
update public.workshop_edicoes set ano_ciclo = 2027 where slug = 'seu-ano-2027' and ano_ciclo is null;
