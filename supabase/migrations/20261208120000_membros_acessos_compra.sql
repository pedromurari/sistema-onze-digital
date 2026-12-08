-- Pós-compra: toda compra aprovada libera a área de membros (08/12/2026).
--
-- Uma linha por (origem, pedido, produto da área de membros). Quem escreve é
-- `_shared/membros-compra.ts`, chamado na baixa de cada checkout (Mapa 2027,
-- workshop, Sociedade). A linha guarda o que já foi feito -- liberar na área
-- de membros, e-mail de boas-vindas, WhatsApp -- para nada sair duas vezes e
-- para o varredor (`membros-acesso-compra`, cron a cada 5 min) refazer o que
-- falhou.

create table if not exists public.membros_acessos_compra (
  id uuid primary key default gen_random_uuid(),
  origem text not null,
  ref_id text not null,
  email text not null,
  nome text,
  whatsapp text,
  produto_slug text not null,
  produto_nome text not null,
  entregas jsonb not null default '[]'::jsonb,
  expira_em timestamptz,
  enviar_email boolean not null default true,
  enviar_whatsapp boolean not null default true,
  liberado_em timestamptz,
  email_em timestamptz,
  wpp_em timestamptz,
  tentativas int not null default 0,
  erro text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  unique (origem, ref_id, produto_slug)
);

create index if not exists membros_acessos_compra_pendentes_idx
  on public.membros_acessos_compra (criado_em)
  where liberado_em is null or (enviar_email and email_em is null);

alter table public.membros_acessos_compra enable row level security;
-- Sem policies: só service role.

-- Qual produto da área de membros cada edição de workshop libera.
alter table public.workshop_edicoes add column if not exists membros_produto_slug text;
update public.workshop_edicoes set membros_produto_slug = 'cicatrizes-que-curam' where slug like 'cicatrizes-que-curam%' and membros_produto_slug is null;
update public.workshop_edicoes set membros_produto_slug = 'workshop-seu-ano-2027' where slug = 'seu-ano-2027' and membros_produto_slug is null;
update public.workshop_edicoes set membros_produto_slug = 'workshop-da-curiosidade-a-escuta' where slug = 'primeiros-passos-psicanalise' and membros_produto_slug is null;

-- Varredor: refaz liberação/e-mail que falharam na hora da baixa.
select cron.unschedule('membros-acesso-compra') where exists (select 1 from cron.job where jobname = 'membros-acesso-compra');
select cron.schedule(
  'membros-acesso-compra',
  '*/5 * * * *',
  $$
  select net.http_post(
    url := 'https://usqiyekfmwwnvkmkdlej.supabase.co/functions/v1/membros-acesso-compra',
    body := '{"acao":"varrer"}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-key', public.get_equipe_11ds_cron_secret()),
    timeout_milliseconds := 55000
  );
  $$
);
