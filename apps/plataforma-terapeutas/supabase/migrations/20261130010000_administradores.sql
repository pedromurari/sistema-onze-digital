-- Administradores da Despertaweb (equipe IDM).
-- Quem é admin é decidido por e-mail na tabela administradores, que só o
-- banco (service role / SQL) altera. O terapeuta não consegue se promover:
-- a coluna admin, plano e teste_ate deixam de ser editáveis pelo navegador.

create table public.administradores (
  email text primary key check (email = lower(email)),
  nome text,
  criado_em timestamptz not null default now()
);
alter table public.administradores enable row level security;
-- sem policy e sem grant: invisível para anon e authenticated.

alter table public.terapeutas add column admin boolean not null default false;

-- Só colunas de perfil continuam editáveis pelo próprio terapeuta.
revoke update on public.terapeutas from authenticated;
grant update (nome, slug, whatsapp, abordagem, registro_profissional, foto_url, cor_marca)
  on public.terapeutas to authenticated;

-- Cadastro: marca admin se o e-mail estiver na lista.
create or replace function public.criar_terapeuta_ao_cadastrar()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.terapeutas (id, nome, whatsapp, abordagem, admin)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'nome', ''),
    new.raw_user_meta_data ->> 'whatsapp',
    new.raw_user_meta_data ->> 'abordagem',
    exists (select 1 from public.administradores a where a.email = lower(new.email))
  )
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke execute on function public.criar_terapeuta_ao_cadastrar() from public, anon, authenticated;

-- Incluir um admin depois que a conta já existe também promove a conta.
create or replace function public.sincronizar_admin()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.terapeutas t
     set admin = true
    from auth.users u
   where u.id = t.id and lower(u.email) = new.email;
  return new;
end;
$$;
revoke execute on function public.sincronizar_admin() from public, anon, authenticated;

create trigger ao_incluir_admin
after insert on public.administradores
for each row execute function public.sincronizar_admin();
