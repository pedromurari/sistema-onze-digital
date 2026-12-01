-- Grupo de WhatsApp da edição do workshop (01/12/2026). Criado pela função
-- workshop-preparar; o link vai na confirmação de compra e na tela de
-- obrigado, e o JID é o destino das mensagens agendadas do funil.
alter table public.workshop_edicoes
  add column if not exists grupo_jid text,
  add column if not exists grupo_link text;

-- O checkout (anon) mostra o botão "Entrar no grupo" no obrigado.
grant select (grupo_link) on public.workshop_edicoes to anon, authenticated;
grant select (grupo_jid) on public.workshop_edicoes to authenticated;
