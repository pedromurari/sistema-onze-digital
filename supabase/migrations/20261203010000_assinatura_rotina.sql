-- Rotina diária das assinaturas (Despertaweb / Sociedade IDM), 03/12/2026.
-- Função assinatura-rotina às 10h de Brasília (13h UTC). Avisos por WhatsApp
-- nascem DESLIGADOS (assinatura_config.avisos_ativos = false) até a Efí ir
-- para produção e o Pedro liberar.

create table if not exists public.assinatura_config (
  id int primary key default 1 check (id = 1),
  avisos_ativos boolean not null default false,
  atualizado_em timestamptz not null default now()
);
insert into public.assinatura_config (id) values (1) on conflict (id) do nothing;
alter table public.assinatura_config enable row level security;
revoke all on public.assinatura_config from public, anon;
grant select, update on public.assinatura_config to authenticated;
create policy assinatura_config_ver on public.assinatura_config
  for select using (( select public.tem_permissao('financeiro'::text, 'ver'::text) ));
create policy assinatura_config_editar on public.assinatura_config
  for update using (( select public.tem_permissao('financeiro'::text, 'editar'::text) ))
             with check (( select public.tem_permissao('financeiro'::text, 'editar'::text) ));

alter table public.assinatura_faturas add column if not exists lembrete_vencimento_em timestamptz;

insert into public.cron_segredos_internos (nome, valor)
values ('assinatura_rotina', encode(gen_random_bytes(24), 'hex'))
on conflict (nome) do nothing;

create or replace function public.get_assinatura_rotina_cron_secret()
returns text
language sql
security definer
set search_path = public
as $$
  select valor from public.cron_segredos_internos where nome = 'assinatura_rotina';
$$;
revoke all on function public.get_assinatura_rotina_cron_secret() from public, anon, authenticated;

select cron.unschedule('assinatura-rotina') where exists (select 1 from cron.job where jobname = 'assinatura-rotina');
select cron.schedule('assinatura-rotina', '0 13 * * *', $$
  select net.http_post(
    url := 'https://usqiyekfmwwnvkmkdlej.supabase.co/functions/v1/assinatura-rotina',
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-key', public.get_assinatura_rotina_cron_secret()),
    timeout_milliseconds := 55000
  );
$$);
