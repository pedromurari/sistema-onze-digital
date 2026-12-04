-- Link de agendamento (/agendar/<endereco>), 04/12/2026.
-- O terapeuta define os horários em que atende; o cliente escolhe um horário
-- livre e preenche os próprios dados. A ficha é criada (ou reaproveitada pelo
-- WhatsApp) e a sessão entra como 'agendada'. O banco recusa dois
-- agendamentos no mesmo horário (constraint de exclusão).

create extension if not exists btree_gist;

-- Configuração do link, uma por terapeuta.
create table public.agendamento_config (
  terapeuta_id uuid primary key references public.terapeutas (id) on delete cascade default auth.uid(),
  slug text not null unique,
  ativo boolean not null default false,
  duracao_minutos int not null default 50 check (duracao_minutos between 15 and 240),
  intervalo_minutos int not null default 10 check (intervalo_minutos between 0 and 120),
  antecedencia_horas int not null default 12 check (antecedencia_horas between 0 and 168),
  janela_dias int not null default 30 check (janela_dias between 1 and 90),
  modalidade text not null default 'ambas' check (modalidade in ('presencial', 'online', 'ambas')),
  mensagem text,
  atualizado_em timestamptz not null default now(),
  constraint agendamento_slug_formato check (slug ~ '^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])?$')
);

-- Faixas semanais de atendimento (ex.: segunda 09:00-12:00).
create table public.horarios_atendimento (
  id uuid primary key default gen_random_uuid(),
  terapeuta_id uuid not null references public.terapeutas (id) on delete cascade default auth.uid(),
  dia_semana int not null check (dia_semana between 0 and 6), -- 0 = domingo
  inicio time not null,
  fim time not null,
  constraint faixa_valida check (fim > inicio)
);
create index horarios_atendimento_idx on public.horarios_atendimento (terapeuta_id, dia_semana);

alter table public.agendamento_config enable row level security;
alter table public.horarios_atendimento enable row level security;
create policy "dono" on public.agendamento_config for all to authenticated
  using (terapeuta_id = (select auth.uid())) with check (terapeuta_id = (select auth.uid()));
create policy "dono" on public.horarios_atendimento for all to authenticated
  using (terapeuta_id = (select auth.uid())) with check (terapeuta_id = (select auth.uid()));
grant select, insert, update, delete on public.agendamento_config, public.horarios_atendimento to authenticated;
revoke all on public.agendamento_config, public.horarios_atendimento from anon;

create trigger tocar_agendamento_config before update on public.agendamento_config
  for each row execute function public.tocar_atualizado_em();

-- Sessão marcada pelo próprio cliente e origem do cliente.
alter table public.sessoes add column if not exists origem text not null default 'painel' check (origem in ('painel', 'link'));
alter table public.sessoes add column if not exists observacao_cliente text;
alter table public.clientes drop constraint if exists clientes_origem_check;
alter table public.clientes add constraint clientes_origem_check
  check (origem in ('indicacao', 'link_bio', 'site', 'diva', 'instagram', 'outro', 'agendamento'));

-- Nunca dois atendimentos no mesmo horário para o mesmo terapeuta.
alter table public.sessoes add constraint sessoes_sem_sobreposicao
  exclude using gist (terapeuta_id with =, tstzrange(inicio, fim) with &&)
  where (status <> 'cancelada');

-- Horários livres para a página pública.
create or replace function public.agenda_publica(p_slug text)
returns table (nome text, foto_url text, duracao_minutos int, modalidade text, mensagem text, horarios timestamptz[])
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  c public.agendamento_config;
  v_nome text;
  v_foto text;
  v_lista timestamptz[];
begin
  select * into c from public.agendamento_config where slug = lower(p_slug) and ativo;
  if not found then return; end if;
  select coalesce(nullif(b.nome, ''), nullif(t.nome, ''), 'Terapeuta'), coalesce(b.foto_url, t.foto_url)
    into v_nome, v_foto
    from public.terapeutas t left join public.paginas_bio b on b.terapeuta_id = t.id
   where t.id = c.terapeuta_id;

  select array_agg(s.inicio order by s.inicio) into v_lista
  from (
    select (d::date + h.inicio + (n * (c.duracao_minutos + c.intervalo_minutos)) * interval '1 minute') at time zone 'America/Sao_Paulo' as inicio
    from generate_series((now() at time zone 'America/Sao_Paulo')::date, (now() at time zone 'America/Sao_Paulo')::date + c.janela_dias, interval '1 day') d
    join public.horarios_atendimento h on h.terapeuta_id = c.terapeuta_id and h.dia_semana = extract(dow from d)::int
    cross join generate_series(0, 48) n
    -- em minutos corridos: somar intervalo a um 'time' dá a volta na meia-noite
    where extract(epoch from h.inicio) / 60 + n * (c.duracao_minutos + c.intervalo_minutos) + c.duracao_minutos <= extract(epoch from h.fim) / 60
  ) s
  where s.inicio >= now() + c.antecedencia_horas * interval '1 hour'
    and not exists (
      select 1 from public.sessoes x
       where x.terapeuta_id = c.terapeuta_id and x.status <> 'cancelada'
         and tstzrange(x.inicio, x.fim) && tstzrange(s.inicio, s.inicio + c.duracao_minutos * interval '1 minute')
    );

  return query select v_nome, v_foto, c.duracao_minutos, c.modalidade, c.mensagem, coalesce(v_lista, '{}');
end;
$$;

-- O cliente marca: valida o horário, cria/reaproveita a ficha e grava a sessão.
create or replace function public.agendar_pelo_link(
  p_slug text, p_inicio timestamptz, p_nome text, p_whatsapp text, p_email text,
  p_modalidade text, p_consentimento boolean, p_observacao text default null
)
returns table (ok boolean, mensagem text)
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  c public.agendamento_config;
  v_zap text := regexp_replace(coalesce(p_whatsapp, ''), '\D', '', 'g');
  v_nome text := btrim(coalesce(p_nome, ''));
  v_cliente uuid;
  v_valido boolean;
begin
  select * into c from public.agendamento_config where slug = lower(p_slug) and ativo;
  if not found then return query select false, 'Agenda indisponível.'; return; end if;
  if length(v_nome) < 3 or length(v_nome) > 120 then return query select false, 'Coloque o seu nome.'; return; end if;
  if length(v_zap) < 10 or length(v_zap) > 13 then return query select false, 'Coloque o WhatsApp com DDD.'; return; end if;
  if not coalesce(p_consentimento, false) then return query select false, 'É preciso autorizar o uso dos dados para agendar.'; return; end if;

  -- O horário pedido precisa ser um dos livres agora.
  select p_inicio = any(a.horarios) into v_valido from public.agenda_publica(p_slug) a;
  if not coalesce(v_valido, false) then return query select false, 'Esse horário acabou de ser ocupado. Escolha outro.'; return; end if;

  -- Freio contra abuso: no máximo 3 agendamentos futuros por WhatsApp.
  if (select count(*) from public.sessoes s join public.clientes k on k.id = s.cliente_id
       where s.terapeuta_id = c.terapeuta_id and s.origem = 'link' and s.status = 'agendada'
         and s.inicio > now() and regexp_replace(coalesce(k.whatsapp, ''), '\D', '', 'g') = v_zap) >= 3 then
    return query select false, 'Você já tem horários marcados. Fale com o terapeuta para marcar mais.'; return;
  end if;

  select id into v_cliente from public.clientes
   where terapeuta_id = c.terapeuta_id and regexp_replace(coalesce(whatsapp, ''), '\D', '', 'g') = v_zap
   order by criado_em limit 1;
  if v_cliente is null then
    insert into public.clientes (terapeuta_id, nome, whatsapp, email, origem, status, consentimento_lgpd_em)
    values (c.terapeuta_id, v_nome, v_zap, nullif(lower(btrim(coalesce(p_email, ''))), ''), 'agendamento', 'ativo', now())
    returning id into v_cliente;
  else
    update public.clientes set consentimento_lgpd_em = coalesce(consentimento_lgpd_em, now()),
           email = coalesce(email, nullif(lower(btrim(coalesce(p_email, ''))), ''))
     where id = v_cliente;
  end if;

  begin
    insert into public.sessoes (terapeuta_id, cliente_id, inicio, fim, modalidade, status, origem, observacao_cliente)
    values (c.terapeuta_id, v_cliente, p_inicio, p_inicio + c.duracao_minutos * interval '1 minute',
            case when p_modalidade = 'online' then 'online' else 'presencial' end, 'agendada', 'link',
            left(nullif(btrim(coalesce(p_observacao, '')), ''), 500));
  exception when exclusion_violation then
    return query select false, 'Esse horário acabou de ser ocupado. Escolha outro.'; return;
  end;

  return query select true, 'Agendado.';
end;
$$;

revoke execute on function public.agenda_publica(text) from public;
revoke execute on function public.agendar_pelo_link(text, timestamptz, text, text, text, text, boolean, text) from public;
grant execute on function public.agenda_publica(text) to anon, authenticated;
grant execute on function public.agendar_pelo_link(text, timestamptz, text, text, text, text, boolean, text) to anon, authenticated;
