-- Painel do CEO -- coletor da frente IDM. (aplicado em 11/12/2026)
-- Ver docs/painel-ceo/PLANO.md. Agendado por pg_cron: 'painel-coletar-idm', '7 * * * *'.
create or replace function public.painel_coletar_idm(p_dia date default current_date)
returns void language plpgsql security definer set search_path to 'public','pg_temp' as $$
declare v_frente uuid; v_ini date := date_trunc('month', p_dia)::date;
begin
  select id into v_frente from public.painel_frentes where slug = 'idm';
  if v_frente is null then return; end if;
  insert into public.painel_snapshots (frente_id, chave, periodo, valor, fonte)
  select v_frente, x.chave, p_dia, x.valor, 'painel_coletar_idm'
  from (
    select 'receita_dia' as chave, coalesce((select sum(valor) from public.pagamentos where status='pago' and data_pagamento=p_dia),0) as valor
    union all select 'receita_mes', coalesce((select sum(valor) from public.pagamentos where status='pago' and data_pagamento between v_ini and p_dia),0)
    union all select 'taxas_mes', coalesce((select sum(coalesce(taxa_valor,0)) from public.pagamentos where status='pago' and data_pagamento between v_ini and p_dia),0)
    union all select 'inadimplencia_valor', coalesce((select sum(valor) from public.pagamentos where status in ('atrasado','pendente') and data_vencimento < p_dia),0)
    union all select 'inadimplencia_parcelas', (select count(*) from public.pagamentos where status in ('atrasado','pendente') and data_vencimento < p_dia)
    union all select 'alunos_ativos', (select count(*) from public.alunos where status='ativo')
  ) x
  on conflict (frente_id, chave, periodo) do update
     set valor = excluded.valor, coletado_em = now(), fonte = excluded.fonte;
end $$;
revoke all on function public.painel_coletar_idm(date) from public, anon;

insert into public.painel_metricas (frente_id, chave, rotulo, unidade, ordem)
select f.id, m.chave, m.rotulo, m.unidade, m.ordem
from public.painel_frentes f,
     (values ('receita_dia','Recebido hoje','dinheiro',10),
             ('receita_mes','Recebido no mês','dinheiro',20),
             ('taxas_mes','Taxas no mês','dinheiro',30),
             ('inadimplencia_valor','Em atraso','dinheiro',40),
             ('inadimplencia_parcelas','Parcelas em atraso','numero',50),
             ('alunos_ativos','Alunos ativos','numero',60)
     ) as m(chave, rotulo, unidade, ordem)
where f.slug='idm'
on conflict (frente_id, chave) do nothing;
