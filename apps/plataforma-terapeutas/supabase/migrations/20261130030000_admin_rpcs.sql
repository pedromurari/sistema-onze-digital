-- Área de admin da Despertaweb (equipe IDM).
-- O terapeuta comum só enxerga a própria linha (RLS). O admin enxerga a
-- lista de terapeutas por estas funções, que conferem terapeutas.admin do
-- chamador antes de devolver qualquer coisa. Só números agregados de uso;
-- nada de dados de paciente (nome, anotação, pagamento individual).

create or replace function public.eh_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select coalesce((select admin from public.terapeutas where id = (select auth.uid())), false);
$$;

create or replace function public.admin_terapeutas()
returns table (
  id uuid,
  nome text,
  email text,
  whatsapp text,
  abordagem text,
  plano text,
  teste_ate timestamptz,
  admin boolean,
  criado_em timestamptz,
  ultimo_acesso timestamptz,
  clientes bigint,
  sessoes_30d bigint,
  diva_conectado boolean,
  nome_diva text
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if not public.eh_admin() then
    raise exception 'acesso negado' using errcode = '42501';
  end if;
  return query
  select
    t.id, t.nome, u.email::text, t.whatsapp, t.abordagem, t.plano, t.teste_ate, t.admin, t.criado_em,
    u.last_sign_in_at,
    (select count(*) from public.clientes c where c.terapeuta_id = t.id),
    (select count(*) from public.sessoes s where s.terapeuta_id = t.id and s.inicio >= now() - interval '30 days'),
    (cd.terapeuta_id is not null and cd.expira_em > now()),
    cd.nome_diva
  from public.terapeutas t
  join auth.users u on u.id = t.id
  left join public.conexoes_diva cd on cd.terapeuta_id = t.id
  order by t.criado_em desc;
end;
$$;

create or replace function public.admin_definir_plano(p_terapeuta uuid, p_plano text, p_teste_ate timestamptz default null)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.eh_admin() then
    raise exception 'acesso negado' using errcode = '42501';
  end if;
  update public.terapeutas
     set plano = p_plano,
         teste_ate = case when p_plano = 'teste' then coalesce(p_teste_ate, now() + interval '7 days') else teste_ate end
   where id = p_terapeuta;
end;
$$;

revoke execute on function public.eh_admin() from public, anon;
revoke execute on function public.admin_terapeutas() from public, anon;
revoke execute on function public.admin_definir_plano(uuid, text, timestamptz) from public, anon;
grant execute on function public.eh_admin() to authenticated;
grant execute on function public.admin_terapeutas() to authenticated;
grant execute on function public.admin_definir_plano(uuid, text, timestamptz) to authenticated;
