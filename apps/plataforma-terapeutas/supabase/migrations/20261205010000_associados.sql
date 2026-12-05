-- Associados IDM entrando no piloto: contas criadas pela equipe, sem senha
-- conhecida por ninguém. Cada pessoa recebe um link de primeiro acesso e
-- escolhe a própria senha. Também: novo modelo "Acolhedor" do link da bio.

-- ------------------------------------------------------------------
-- Link da bio: modelo Acolhedor (fundo claro, cartões, cor por tema)
-- ------------------------------------------------------------------
alter table public.paginas_bio drop constraint if exists paginas_bio_layout_check;
alter table public.paginas_bio
  add constraint paginas_bio_layout_check check (layout in ('classico', 'cartao', 'acolhedor')),
  add column tema text not null default 'dourado' check (tema in ('dourado', 'rosa', 'salvia', 'lavanda', 'terracota', 'oceano')),
  add column subtitulo text check (subtitulo is null or length(subtitulo) <= 80);

-- ------------------------------------------------------------------
-- Convites de primeiro acesso
-- O token só existe no link enviado; aqui fica o hash (sha256).
-- ------------------------------------------------------------------
create table public.convites_acesso (
  terapeuta_id uuid primary key references public.terapeutas (id) on delete cascade,
  token_hash text not null unique,
  criado_em timestamptz not null default now(),
  expira_em timestamptz not null default now() + interval '30 days',
  usado_em timestamptz
);
alter table public.convites_acesso enable row level security;
revoke all on public.convites_acesso from anon, authenticated;

-- Quem é o dono do convite (para a tela dizer "Olá, Fulana").
create or replace function public.convite_info(p_token text)
returns table (nome text, email text, valido boolean)
language sql
security definer
set search_path = public
stable
as $$
  select t.nome, u.email::text, (c.usado_em is null and c.expira_em > now())
  from public.convites_acesso c
  join public.terapeutas t on t.id = c.terapeuta_id
  join auth.users u on u.id = c.terapeuta_id
  where c.token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex');
$$;

-- A própria pessoa define a senha. Só funciona uma vez e dentro do prazo.
create or replace function public.usar_convite(p_token text, p_senha text)
returns table (ok boolean, email text, mensagem text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_convite public.convites_acesso;
  v_email text;
begin
  if p_senha is null or length(p_senha) < 8 or length(p_senha) > 72 then
    return query select false, null::text, 'A senha precisa ter entre 8 e 72 caracteres.';
    return;
  end if;

  select * into v_convite from public.convites_acesso
  where token_hash = encode(extensions.digest(coalesce(p_token, ''), 'sha256'), 'hex')
  for update;

  if not found then
    return query select false, null::text, 'Link de acesso inválido.';
    return;
  end if;
  if v_convite.usado_em is not null then
    return query select false, null::text, 'Este link já foi usado. Entre com o seu e-mail e senha.';
    return;
  end if;
  if v_convite.expira_em <= now() then
    return query select false, null::text, 'Este link expirou. Peça um novo para a equipe do IDM.';
    return;
  end if;

  update auth.users
     set encrypted_password = extensions.crypt(p_senha, extensions.gen_salt('bf', 10)),
         email_confirmed_at = coalesce(email_confirmed_at, now()),
         updated_at = now()
   where id = v_convite.terapeuta_id
  returning auth.users.email into v_email;

  update public.convites_acesso set usado_em = now() where terapeuta_id = v_convite.terapeuta_id;
  return query select true, v_email, 'Senha criada.';
end;
$$;

revoke all on function public.convite_info(text) from public;
revoke all on function public.usar_convite(text, text) from public;
grant execute on function public.convite_info(text) to anon, authenticated;
grant execute on function public.usar_convite(text, text) to anon, authenticated;
