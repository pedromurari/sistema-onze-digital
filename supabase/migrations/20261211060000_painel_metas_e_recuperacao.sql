-- Painel do CEO: metas do mes + metricas de recuperacao. (aplicado em 11/12/2026)
-- Ver docs/painel-ceo/PLANO.md. A funcao painel_coletar_idm foi ampliada no
-- mesmo dia com: a_recuperar, a_recuperar_alunos, recuperado_mes, dias_sem_disparo.
create table if not exists public.painel_metas (
  id uuid primary key default gen_random_uuid(),
  frente_id uuid not null references public.painel_frentes(id) on delete cascade,
  chave text not null,
  mes date not null,
  alvo numeric not null,
  observacao text,
  criada_em timestamptz not null default now(),
  unique (frente_id, chave, mes)
);
alter table public.painel_metas enable row level security;
grant select, insert, update, delete on public.painel_metas to authenticated;
create policy painel_metas_ver on public.painel_metas for select
  using (( select public.tem_permissao('painel_ceo'::text,'ver'::text) ));
create policy painel_metas_inserir on public.painel_metas for insert
  with check (( select public.tem_permissao('painel_ceo'::text,'editar'::text) ));
create policy painel_metas_update on public.painel_metas for update
  using (( select public.tem_permissao('painel_ceo'::text,'editar'::text) ))
  with check (( select public.tem_permissao('painel_ceo'::text,'editar'::text) ));
create policy painel_metas_delete on public.painel_metas for delete
  using (( select public.tem_permissao('painel_ceo'::text,'editar'::text) ));
