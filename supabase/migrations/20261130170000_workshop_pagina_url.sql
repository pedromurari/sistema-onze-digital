-- Página de vendas da edição no site institucional (30/11/2026).
--
-- O link "Página pública" do CRM abria /workshop/:slug do próprio CRM, que é
-- só um formulário de captura (o fluxo antigo, sem Pix Efí nem dados de
-- nascimento). Quando a edição tem página própria no institucional, a página
-- do CRM redireciona pra ela e o botão do CRM aponta direto pra lá.
begin;

alter table public.workshop_edicoes add column if not exists pagina_url text;
grant select (pagina_url) on public.workshop_edicoes to anon, authenticated;
grant update (pagina_url) on public.workshop_edicoes to authenticated;

update public.workshop_edicoes
   set pagina_url = 'https://www.idmpsi.com.br/workshop/seu-ano-2027'
 where slug = 'seu-ano-2027';

commit;
