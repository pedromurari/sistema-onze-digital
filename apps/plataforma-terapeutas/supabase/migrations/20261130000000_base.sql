-- Base da plataforma para terapeutas (Setting by IDM).
-- Projeto Supabase próprio, separado do CRM do IDM.
-- Regra de ouro: cada terapeuta só enxerga as próprias linhas (RLS por
-- terapeuta_id = auth.uid()), e toda tabela tem GRANT para authenticated.

create extension if not exists pgcrypto;

-- ------------------------------------------------------------------
-- Terapeuta (1:1 com auth.users)
-- ------------------------------------------------------------------
create table public.terapeutas (
  id uuid primary key references auth.users (id) on delete cascade,
  nome text not null default '',
  slug text unique,                         -- nome.usesetting.com.br e link da bio
  whatsapp text,
  abordagem text,                           -- psicanalista, constelador...
  registro_profissional text,
  foto_url text,
  cor_marca text default '#1f5c4a',
  plano text not null default 'teste' check (plano in ('teste', 'mensal', 'anual', 'sociedade', 'cancelado')),
  teste_ate timestamptz default (now() + interval '7 days'),
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  constraint slug_formato check (slug is null or slug ~ '^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])?$')
);

-- Cria a linha do terapeuta assim que a conta é criada.
create or replace function public.criar_terapeuta_ao_cadastrar()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.terapeutas (id, nome, whatsapp, abordagem)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nome', ''),
    new.raw_user_meta_data ->> 'whatsapp',
    new.raw_user_meta_data ->> 'abordagem'
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger ao_criar_usuario
after insert on auth.users
for each row execute function public.criar_terapeuta_ao_cadastrar();

-- ------------------------------------------------------------------
-- Clientes (pacientes) do terapeuta
-- ------------------------------------------------------------------
create table public.clientes (
  id uuid primary key default gen_random_uuid(),
  terapeuta_id uuid not null references public.terapeutas (id) on delete cascade default auth.uid(),
  nome text not null,
  whatsapp text,
  email text,
  cpf text,
  data_nascimento date,
  origem text check (origem in ('indicacao', 'link_bio', 'site', 'diva', 'instagram', 'outro')),
  status text not null default 'ativo' check (status in ('ativo', 'pausado', 'alta', 'inativo')),
  valor_sessao numeric(10, 2),
  consentimento_lgpd_em timestamptz,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index clientes_terapeuta_idx on public.clientes (terapeuta_id, nome);

-- ------------------------------------------------------------------
-- Sessões (agenda)
-- ------------------------------------------------------------------
create table public.sessoes (
  id uuid primary key default gen_random_uuid(),
  terapeuta_id uuid not null references public.terapeutas (id) on delete cascade default auth.uid(),
  cliente_id uuid references public.clientes (id) on delete set null,
  inicio timestamptz not null,
  fim timestamptz not null,
  modalidade text not null default 'presencial' check (modalidade in ('presencial', 'online')),
  status text not null default 'agendada' check (status in ('agendada', 'confirmada', 'realizada', 'falta', 'cancelada')),
  valor numeric(10, 2),
  link_online text,
  lembrete_enviado_em timestamptz,
  criado_em timestamptz not null default now(),
  constraint sessao_periodo check (fim > inicio)
);
create index sessoes_terapeuta_inicio_idx on public.sessoes (terapeuta_id, inicio);

-- ------------------------------------------------------------------
-- Cobranças (sessão avulsa, pacote ou mensalidade)
-- O dinheiro vai direto para a conta do terapeuta pelo gateway conectado;
-- aqui fica só o registro e o status.
-- ------------------------------------------------------------------
create table public.cobrancas (
  id uuid primary key default gen_random_uuid(),
  terapeuta_id uuid not null references public.terapeutas (id) on delete cascade default auth.uid(),
  cliente_id uuid references public.clientes (id) on delete set null,
  sessao_id uuid references public.sessoes (id) on delete set null,
  descricao text not null,
  valor numeric(10, 2) not null check (valor > 0),
  vencimento date,
  status text not null default 'aberta' check (status in ('aberta', 'paga', 'cancelada', 'estornada')),
  forma text check (forma in ('pix', 'cartao', 'dinheiro', 'pix_manual', 'outro')),
  gateway text,                              -- mercado_pago, asaas, pagbank...
  gateway_id text,
  pago_em timestamptz,
  nota_fiscal_status text check (nota_fiscal_status in ('pendente', 'emitida', 'erro', 'nao_aplica')),
  criado_em timestamptz not null default now()
);
create index cobrancas_terapeuta_idx on public.cobrancas (terapeuta_id, status, vencimento);

-- ------------------------------------------------------------------
-- Anotações de sessão (prontuário). Conteúdo sensível: na Fase 1 entra
-- criptografia em nível de aplicação antes de gravar; nunca exposto a
-- ninguém além do próprio terapeuta.
-- ------------------------------------------------------------------
create table public.anotacoes (
  id uuid primary key default gen_random_uuid(),
  terapeuta_id uuid not null references public.terapeutas (id) on delete cascade default auth.uid(),
  cliente_id uuid not null references public.clientes (id) on delete cascade,
  sessao_id uuid references public.sessoes (id) on delete set null,
  conteudo text not null,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now()
);
create index anotacoes_cliente_idx on public.anotacoes (terapeuta_id, cliente_id, criado_em desc);

-- ------------------------------------------------------------------
-- Guardião: registro de acesso às fichas (só inserção pelo próprio dono)
-- ------------------------------------------------------------------
create table public.registro_acesso (
  id bigint generated always as identity primary key,
  terapeuta_id uuid not null references public.terapeutas (id) on delete cascade default auth.uid(),
  cliente_id uuid references public.clientes (id) on delete set null,
  acao text not null,                        -- abriu_ficha, editou_anotacao...
  criado_em timestamptz not null default now()
);

-- ------------------------------------------------------------------
-- RLS
-- ------------------------------------------------------------------
alter table public.terapeutas enable row level security;
alter table public.clientes enable row level security;
alter table public.sessoes enable row level security;
alter table public.cobrancas enable row level security;
alter table public.anotacoes enable row level security;
alter table public.registro_acesso enable row level security;

create policy "terapeuta lê o próprio perfil" on public.terapeutas
  for select to authenticated using (id = (select auth.uid()));
create policy "terapeuta edita o próprio perfil" on public.terapeutas
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "dono" on public.clientes
  for all to authenticated using (terapeuta_id = (select auth.uid())) with check (terapeuta_id = (select auth.uid()));
create policy "dono" on public.sessoes
  for all to authenticated using (terapeuta_id = (select auth.uid())) with check (terapeuta_id = (select auth.uid()));
create policy "dono" on public.cobrancas
  for all to authenticated using (terapeuta_id = (select auth.uid())) with check (terapeuta_id = (select auth.uid()));
create policy "dono" on public.anotacoes
  for all to authenticated using (terapeuta_id = (select auth.uid())) with check (terapeuta_id = (select auth.uid()));

-- Registro de acesso: o terapeuta grava e lê o próprio; não edita nem apaga.
create policy "dono lê" on public.registro_acesso
  for select to authenticated using (terapeuta_id = (select auth.uid()));
create policy "dono grava" on public.registro_acesso
  for insert to authenticated with check (terapeuta_id = (select auth.uid()));

grant select, update on public.terapeutas to authenticated;
grant select, insert, update, delete on public.clientes, public.sessoes, public.cobrancas, public.anotacoes to authenticated;
grant select, insert on public.registro_acesso to authenticated;

-- Mantém atualizado_em.
create or replace function public.tocar_atualizado_em()
returns trigger language plpgsql set search_path = public as $$
begin
  new.atualizado_em = now();
  return new;
end;
$$;
create trigger tocar before update on public.terapeutas for each row execute function public.tocar_atualizado_em();
create trigger tocar before update on public.clientes for each row execute function public.tocar_atualizado_em();
create trigger tocar before update on public.anotacoes for each row execute function public.tocar_atualizado_em();
