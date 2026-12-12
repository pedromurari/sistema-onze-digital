-- 11/12/2026: o painel mostrava "recebido hoje R$ 0,00" tendo recebido R$ 962,70.
--
-- Os dois coletores tem `p_dia date DEFAULT CURRENT_DATE` e o cron chamava sem
-- argumento. CURRENT_DATE no Postgres e a data do servidor, que aqui e UTC --
-- entao das 21h de Brasilia em diante (00h UTC) o coletor perguntava "quanto
-- entrou AMANHA?" e gravava zero num snapshot com a data de amanha. Como a tela
-- le o snapshot mais recente, o painel zerava o dia todo fim de noite, todo dia.
--
-- O conserto fica no cron, nao no corpo da funcao: o default errado so e
-- alcancado por quem chama sem argumento, e passar a data explicita e a mudanca
-- menor que resolve.
do $$
declare j bigint;
begin
  select jobid into j from cron.job where jobname = 'painel-coletar-idm';
  if j is not null then
    perform cron.alter_job(j, command =>
      $c$select public.painel_coletar_idm((now() at time zone 'America/Sao_Paulo')::date)$c$);
  end if;

  select jobid into j from cron.job where jobname = 'painel-coletar-low-ticket';
  if j is not null then
    perform cron.alter_job(j, command =>
      $c$select public.painel_coletar_low_ticket((now() at time zone 'America/Sao_Paulo')::date)$c$);
  end if;
end $$;

-- Apaga os snapshots com data no futuro (os que o bug criou). Sao dados
-- derivados: o proprio coletor os regrava quando o dia chegar de verdade.
delete from public.painel_snapshots
where periodo > (now() at time zone 'America/Sao_Paulo')::date;
