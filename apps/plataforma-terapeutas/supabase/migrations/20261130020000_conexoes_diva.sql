-- Conexão do terapeuta com o Divã IDM.
-- O terapeuta entra com WhatsApp + PIN do Divã (o mesmo do painel do Divã);
-- a função diva-terapeuta-login do CRM devolve um token assinado, válido por
-- 30 dias, que fica guardado aqui para a Despertaweb ler a agenda do Divã.
-- O token só vale para o próprio terapeuta (o CRM confere a assinatura e
-- tira a identidade dele, nunca de um id enviado), então guardar um token
-- inventado aqui não dá acesso a nada.

create table public.conexoes_diva (
  terapeuta_id uuid primary key references public.terapeutas (id) on delete cascade default auth.uid(),
  diva_terapeuta_id uuid not null,
  nome_diva text,
  token text not null,
  expira_em timestamptz not null,
  conectado_em timestamptz not null default now()
);

alter table public.conexoes_diva enable row level security;

create policy "dono" on public.conexoes_diva
  for all to authenticated
  using (terapeuta_id = (select auth.uid()))
  with check (terapeuta_id = (select auth.uid()));

grant select, insert, update, delete on public.conexoes_diva to authenticated;
