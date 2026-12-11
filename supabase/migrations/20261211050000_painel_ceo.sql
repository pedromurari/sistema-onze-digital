-- Painel do CEO -- Fase 2: banco do painel.
--
-- Decisao do Pedro (11/12/2026): o painel NAO ganha projeto Supabase proprio
-- (US$10/mes); mora aqui no banco do CRM, em tabelas com prefixo painel_.
--
-- Principio que nao muda: cada frente continua dona do banco dela. O painel
-- so guarda SNAPSHOT (foto do numero no tempo) -- ele nunca vira dono do dado
-- de outro sistema. Ver docs/painel-ceo/PLANO.md.
--
-- Acesso: recurso 'painel_ceo'. E do CEO; nenhum outro papel recebe.

insert into public.app_recursos (chave, modulo, rotulo, ordem)
values ('painel_ceo', 'Configuração', 'Painel do CEO', 5)
on conflict (chave) do nothing;

-- ---------------------------------------------------------------- frentes --
create table if not exists public.painel_frentes (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  nome text not null,
  -- em_montagem: ainda nao vendeu. NUNCA mostrar como faturamento R$ 0.
  status text not null default 'ativa'
    check (status in ('ativa','em_montagem','pausada','encerrada')),
  descricao text,
  cor text,
  ordem int not null default 100,
  criado_em timestamptz not null default now()
);

-- --------------------------------------------------------------- metricas --
-- Define O QUE cada frente mostra no painel (rotulo, unidade, ordem).
create table if not exists public.painel_metricas (
  id uuid primary key default gen_random_uuid(),
  frente_id uuid not null references public.painel_frentes(id) on delete cascade,
  chave text not null,
  rotulo text not null,
  unidade text not null default 'numero'
    check (unidade in ('numero','dinheiro','porcento','texto')),
  ordem int not null default 100,
  unique (frente_id, chave)
);

-- -------------------------------------------------------------- snapshots --
-- Uma linha por (frente, metrica, periodo). O coletor faz upsert.
create table if not exists public.painel_snapshots (
  id uuid primary key default gen_random_uuid(),
  frente_id uuid not null references public.painel_frentes(id) on delete cascade,
  chave text not null,
  periodo date not null,
  valor numeric,
  texto text,
  coletado_em timestamptz not null default now(),
  fonte text,
  unique (frente_id, chave, periodo)
);
create index if not exists painel_snapshots_frente_periodo
  on public.painel_snapshots (frente_id, periodo desc);

-- ---------------------------------------------------------------- agentes --
create table if not exists public.painel_agentes (
  id uuid primary key default gen_random_uuid(),
  nome text not null,
  departamento text not null,
  frente_id uuid references public.painel_frentes(id) on delete set null,
  -- O que a reuniao autorizou ele a fazer sozinho, em texto.
  mandato text,
  -- Teto de gasto do agente no mes. Sem teto, agente nao roda.
  teto_mensal_centavos int not null default 0,
  -- Agente dorme: acorda na hora combinada, trabalha, dorme.
  cron text,
  status text not null default 'dormindo'
    check (status in ('dormindo','trabalhando','em_reuniao','parado','erro')),
  status_detalhe text,
  ultima_execucao timestamptz,
  proxima_execucao timestamptz,
  criado_em timestamptz not null default now()
);

-- ---------------------------------------------------------------- tarefas --
create table if not exists public.painel_tarefas (
  id uuid primary key default gen_random_uuid(),
  agente_id uuid references public.painel_agentes(id) on delete set null,
  frente_id uuid references public.painel_frentes(id) on delete set null,
  titulo text not null,
  detalhe text,
  -- do_ceo: entra na "Minha agenda". do_agente: o agente executa.
  dono text not null default 'do_agente' check (dono in ('do_ceo','do_agente')),
  status text not null default 'aberta'
    check (status in ('aberta','fazendo','feita','cancelada')),
  prioridade int not null default 3,
  prazo date,
  criada_em timestamptz not null default now(),
  concluida_em timestamptz
);
create index if not exists painel_tarefas_abertas
  on public.painel_tarefas (dono, status, prioridade);

-- --------------------------------------------------------------- decisoes --
-- O que o agente NAO pode decidir sozinho. Vai pro grupo e pro painel.
create table if not exists public.painel_decisoes (
  id uuid primary key default gen_random_uuid(),
  agente_id uuid references public.painel_agentes(id) on delete set null,
  frente_id uuid references public.painel_frentes(id) on delete set null,
  titulo text not null,
  contexto text not null,
  opcoes jsonb not null default '[]'::jsonb,
  recomendacao text,
  urgencia text not null default 'normal'
    check (urgencia in ('baixa','normal','alta')),
  status text not null default 'pendente'
    check (status in ('pendente','decidida','descartada')),
  resposta text,
  criada_em timestamptz not null default now(),
  decidida_em timestamptz,
  avisado_no_grupo_em timestamptz
);
create index if not exists painel_decisoes_pendentes
  on public.painel_decisoes (status, urgencia, criada_em desc);

-- ----------------------------------------------------------------- gastos --
create table if not exists public.painel_gastos (
  id uuid primary key default gen_random_uuid(),
  agente_id uuid references public.painel_agentes(id) on delete set null,
  frente_id uuid references public.painel_frentes(id) on delete set null,
  dia date not null default current_date,
  centavos int not null default 0,
  descricao text,
  origem text,
  criado_em timestamptz not null default now()
);
create index if not exists painel_gastos_dia on public.painel_gastos (dia desc);

-- ---------------------------------------------------------------- eventos --
-- Alimenta a tela de Salas: o que cada agente esta fazendo agora.
create table if not exists public.painel_eventos (
  id bigserial primary key,
  agente_id uuid references public.painel_agentes(id) on delete cascade,
  tipo text not null default 'log'
    check (tipo in ('acordou','log','erro','dormiu','reuniao','entrega')),
  mensagem text not null,
  criado_em timestamptz not null default now()
);
create index if not exists painel_eventos_recentes
  on public.painel_eventos (agente_id, criado_em desc);

-- ------------------------------------------------------------- seguranca --
do $$
declare t text;
begin
  foreach t in array array[
    'painel_frentes','painel_metricas','painel_snapshots','painel_agentes',
    'painel_tarefas','painel_decisoes','painel_gastos','painel_eventos'
  ] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('grant select, insert, update, delete on public.%I to authenticated', t);
    execute format($p$create policy %I on public.%I for select
      using (( select public.tem_permissao('painel_ceo'::text,'ver'::text) ))$p$, t||'_ver', t);
    execute format($p$create policy %I on public.%I for insert
      with check (( select public.tem_permissao('painel_ceo'::text,'editar'::text) ))$p$, t||'_inserir', t);
    execute format($p$create policy %I on public.%I for update
      using (( select public.tem_permissao('painel_ceo'::text,'editar'::text) ))
      with check (( select public.tem_permissao('painel_ceo'::text,'editar'::text) ))$p$, t||'_update', t);
    execute format($p$create policy %I on public.%I for delete
      using (( select public.tem_permissao('painel_ceo'::text,'editar'::text) ))$p$, t||'_delete', t);
  end loop;
end $$;

grant usage, select on sequence public.painel_eventos_id_seq to authenticated;

-- --------------------------------------------------------- as 5 frentes --
insert into public.painel_frentes (slug, nome, status, descricao, ordem) values
  ('idm',           'IDM — Instituto Despertamente', 'ativa',       'Formacao, NPS, NPA, Diva, Sociedade. Banco: Plataforma 11ds.', 10),
  ('low_ticket_br', 'Low ticket Brasil',             'ativa',       'Mapa 2027, Seu Numerologo, workshops pagos.',                  20),
  ('franquia_psi',  'Franquia IDM PSI',              'ativa',       'Portal do Franqueado. Repositorio e banco separados.',         30),
  ('despertaweb',   'Despertaweb',                   'ativa',       'Software de gestao para terapeutas.',                          40),
  ('drop_eu',       'Dropshipping Europa',           'em_montagem', 'COD e normal. Pre-lancamento: mostrar pendencias, nunca R$ 0.', 50)
on conflict (slug) do nothing;

comment on table public.painel_frentes is
  'Painel do CEO: as frentes do portfolio. Ver docs/painel-ceo/PLANO.md.';
comment on table public.painel_snapshots is
  'Painel do CEO: foto periodica do numero de cada frente. O painel NUNCA e dono do dado de outro sistema.';
comment on table public.painel_agentes is
  'Painel do CEO: time de agentes. mandato = o que a reuniao autorizou; teto_mensal_centavos = limite de gasto.';
