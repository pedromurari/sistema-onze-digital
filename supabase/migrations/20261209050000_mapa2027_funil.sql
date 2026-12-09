-- Mapa 2027 (09/12/2026): relatório de gargalo da página com VSL.
-- Fonte: site_eventos (gravado pela edge function site-evento a partir de apps/ano-maestro-idm).
-- Pedro quer saber, por campanha: onde a pessoa sai do vídeo (gancho, pergunta do nome, da data,
-- revelação, oferta), até onde lê a página e quantos chegam ao checkout e compram.
--
--   select * from mapa2027_funil('2026-12-10', '2026-12-10');                 -- todas as campanhas
--   select * from mapa2027_funil('2026-12-10', '2026-12-16', 'nome-da-campanha'); -- uma campanha (utm_campaign)
--   select * from mapa2027_secoes('2026-12-10', '2026-12-16');                -- até onde leem a página
--   select * from mapa2027_saidas('2026-12-10', '2026-12-16');                -- em que cena do vídeo saem
--   select * from mapa2027_campanhas('2026-12-10', '2026-12-16');             -- comparação entre campanhas/contas
--
-- Contagem por sessão (idm_sid, 30 min sem atividade). Funções SECURITY INVOKER: valem as
-- policies de site_eventos (só equipe lê), igual ao site_funil.

create or replace function public.mapa2027_eventos(p_inicio date, p_fim date, p_campanha text default null)
returns setof site_eventos
language sql stable set search_path to 'public'
as $$
  select e.* from site_eventos e
  where e.criado_em >= (p_inicio::timestamp at time zone 'America/Sao_Paulo')
    and e.criado_em <  ((p_fim + 1)::timestamp at time zone 'America/Sao_Paulo')
    and e.pagina like '/mapa-2027%'
    and (p_campanha is null or e.sessao_id in (
      select s.sessao_id from site_eventos s
      where s.pagina like '/mapa-2027%' and s.utm_campaign = p_campanha
        and s.criado_em >= (p_inicio::timestamp at time zone 'America/Sao_Paulo')
        and s.criado_em <  ((p_fim + 1)::timestamp at time zone 'America/Sao_Paulo')))
$$;

create or replace function public.mapa2027_funil(
  p_inicio date default ((now() at time zone 'America/Sao_Paulo'))::date,
  p_fim date default ((now() at time zone 'America/Sao_Paulo'))::date,
  p_campanha text default null)
returns table(ordem int, etapa text, sessoes bigint, pct_do_inicio numeric, pct_da_anterior numeric)
language sql stable set search_path to 'public'
as $$
  with ev as (select * from mapa2027_eventos(p_inicio, p_fim, p_campanha)),
  etapas(ordem, etapa, cond) as (values
    ( 1, 'Abriu a página',                  'page_view'),
    ( 2, 'Vídeo começou',                   'vsl_cena:saudacao'),
    ( 3, 'Passou dos 3s do gancho',         'vsl_progresso:saudacao:3s'),
    ( 4, 'Ligou o som',                     'vsl_som'),
    ( 5, 'Ouviu a saudação inteira',        'vsl_progresso:saudacao:100'),
    ( 6, 'Viu a pergunta do nome',          'vsl_cena:askName'),
    ( 7, 'Digitou o nome',                  'vsl_nome'),
    ( 8, 'Viu a pergunta da data',          'vsl_cena:askDate'),
    ( 9, 'Fez a conta (data enviada)',      'calculo_ano'),
    (10, 'Viu o número revelado',           'vsl_cena:rev'),
    (11, 'Viu o mês a mês',                 'vsl_cena:ponte'),
    (12, 'Viu a história do Rodrygo',       'vsl_cena:historia'),
    (13, 'Viu o painel por dentro',         'vsl_cena:painel'),
    (14, 'Chegou na oferta do vídeo',       'vsl_cena:oferta'),
    (15, 'Ouviu a oferta inteira',          'vsl_progresso:oferta:100'),
    (16, 'Escolheu um plano no vídeo',      'plano_escolhido'),
    (17, 'Clicou para comprar',             'checkout_click'),
    (18, 'Abriu o checkout',                'checkout_view'),
    (19, 'Escolheu Pix/cartão',             'checkout_submit'),
    (20, 'Comprou',                         'purchase')
  ),
  cont as (
    select t.ordem, t.etapa, count(distinct ev.sessao_id) as sessoes
    from etapas t
    left join ev on (
      case
        when t.cond like 'vsl_cena:%'      then ev.evento = 'vsl_cena' and ev.rotulo = split_part(t.cond, ':', 2)
        when t.cond like 'vsl_progresso:%' then ev.evento = 'vsl_progresso' and ev.rotulo = substr(t.cond, length('vsl_progresso:') + 1)
        else ev.evento = t.cond
      end)
    group by t.ordem, t.etapa
  )
  select c.ordem, c.etapa, c.sessoes,
    round(100.0 * c.sessoes / nullif(first_value(c.sessoes) over (order by c.ordem), 0), 1),
    round(100.0 * c.sessoes / nullif(lag(c.sessoes) over (order by c.ordem), 0), 1)
  from cont c order by c.ordem
$$;

-- Até onde leem a página: cada bloco (na ordem da página) e quantas sessões chegaram nele.
create or replace function public.mapa2027_secoes(
  p_inicio date default ((now() at time zone 'America/Sao_Paulo'))::date,
  p_fim date default ((now() at time zone 'America/Sao_Paulo'))::date,
  p_campanha text default null)
returns table(ordem int, secao text, sessoes bigint, pct_das_visitas numeric)
language sql stable set search_path to 'public'
as $$
  with ev as (select * from mapa2027_eventos(p_inicio, p_fim, p_campanha)),
  base as (select count(distinct sessao_id) n from ev where evento = 'page_view')
  select (ev.meta->>'ordem')::int, min(ev.rotulo), count(distinct ev.sessao_id),
    round(100.0 * count(distinct ev.sessao_id) / nullif((select n from base), 0), 1)
  from ev where ev.evento = 'secao_vista'
  group by (ev.meta->>'ordem')::int order by 1
$$;

-- Em que cena do vídeo a pessoa saiu (fechou/trocou de aba) e em que segundo da fala, em média.
create or replace function public.mapa2027_saidas(
  p_inicio date default ((now() at time zone 'America/Sao_Paulo'))::date,
  p_fim date default ((now() at time zone 'America/Sao_Paulo'))::date,
  p_campanha text default null)
returns table(cena text, saidas bigint, segundo_medio numeric, saiu_mudo bigint)
language sql stable set search_path to 'public'
as $$
  with ult as (
    -- última saída de cada sessão (quem volta pra aba e sai de novo conta só a última)
    select distinct on (sessao_id) sessao_id, rotulo, meta
    from mapa2027_eventos(p_inicio, p_fim, p_campanha)
    where evento = 'vsl_saida' order by sessao_id, criado_em desc
  )
  select rotulo, count(*), round(avg((meta->>'segundo')::numeric), 1), count(*) filter (where meta->>'mudo' = 'true')
  from ult group by rotulo order by 2 desc
$$;

-- Comparação entre campanhas (e entre as duas contas, se o utm_campaign/source as diferenciar).
create or replace function public.mapa2027_campanhas(
  p_inicio date default ((now() at time zone 'America/Sao_Paulo'))::date,
  p_fim date default ((now() at time zone 'America/Sao_Paulo'))::date)
returns table(origem text, campanha text, visitas bigint, video_3s bigint, nome bigint, conta bigint, oferta bigint, checkout bigint, compras bigint, valor numeric)
language sql stable set search_path to 'public'
as $$
  with ev as (select * from mapa2027_eventos(p_inicio, p_fim, null)),
  ses as (
    select sessao_id, max(utm_source) origem, max(utm_campaign) campanha from ev group by sessao_id
  )
  select coalesce(s.origem, '(direto)'), coalesce(s.campanha, '(sem campanha)'),
    count(distinct ev.sessao_id) filter (where ev.evento = 'page_view'),
    count(distinct ev.sessao_id) filter (where ev.evento = 'vsl_progresso' and ev.rotulo = 'saudacao:3s'),
    count(distinct ev.sessao_id) filter (where ev.evento = 'vsl_nome'),
    count(distinct ev.sessao_id) filter (where ev.evento = 'calculo_ano'),
    count(distinct ev.sessao_id) filter (where ev.evento = 'vsl_cena' and ev.rotulo = 'oferta'),
    count(distinct ev.sessao_id) filter (where ev.evento = 'checkout_view'),
    count(distinct ev.sessao_id) filter (where ev.evento = 'purchase'),
    coalesce(sum(ev.valor) filter (where ev.evento = 'purchase'), 0)
  from ev join ses s using (sessao_id)
  group by 1, 2 order by 3 desc
$$;

revoke all on function public.mapa2027_eventos(date, date, text) from public, anon;
revoke all on function public.mapa2027_funil(date, date, text) from public, anon;
revoke all on function public.mapa2027_secoes(date, date, text) from public, anon;
revoke all on function public.mapa2027_saidas(date, date, text) from public, anon;
revoke all on function public.mapa2027_campanhas(date, date) from public, anon;
grant execute on function public.mapa2027_eventos(date, date, text) to authenticated;
grant execute on function public.mapa2027_funil(date, date, text) to authenticated;
grant execute on function public.mapa2027_secoes(date, date, text) to authenticated;
grant execute on function public.mapa2027_saidas(date, date, text) to authenticated;
grant execute on function public.mapa2027_campanhas(date, date) to authenticated;

-- A tabela tinha um CHECK com a lista de eventos (espelho do EVENTOS da edge function):
-- evento fora dela derrubava o lote inteiro no insert. Lista ampliada com os do Mapa 2027.
alter table public.site_eventos drop constraint site_eventos_evento_check;
alter table public.site_eventos add constraint site_eventos_evento_check check (evento = any (array[
 'page_view','view_content','cta_click','whatsapp_click','checkout_click','form_start','form_submit',
 'checkout_view','checkout_submit','purchase','scroll_25','scroll_50','scroll_75','scroll_90',
 'video_play','video_som','video_25','video_50','video_75','video_100','tempo_30s','tempo_60s','tempo_180s',
 'vsl_cena','vsl_progresso','vsl_som','vsl_nome','vsl_saida','vsl_pulou','plano_escolhido','secao_vista','calculo_ano'
]::text[]));
