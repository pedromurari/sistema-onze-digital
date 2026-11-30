-- Confirmação e lembretes do workshop pago (30/11/2026).
--
-- Um varredor (cron a cada minuto -> função workshop-notificar) manda:
--   - a confirmação de compra (e-mail sempre; WhatsApp se a edição tiver
--     instância definida), com o link do Mapa 7 Esferas;
--   - a confirmação da Sala VIP, quando o upsell for pago;
--   - os lembretes de 24h e de 2h antes do encontro.
--
-- Por que varredor e não disparo dentro da baixa: a baixa acontece em três
-- caminhos (webhook Efí, webhook MP, consulta de status). Colocar o envio
-- nos três obrigaria a mexer no caminho do dinheiro; o varredor fica fora
-- dele, tenta de novo sozinho se falhar e nunca manda duas vezes (cada
-- envio carimba a própria coluna).
begin;

alter table public.workshop_edicoes
  -- Instância do WhatsApp que manda as mensagens desta edição. NULL = só
  -- e-mail. NUNCA a do financeiro: o wpp-enviar bloqueia em código.
  add column if not exists wpp_instancia text,
  -- Link da transmissão. O lembrete de 2h só sai quando ele existir.
  add column if not exists link_transmissao text;

alter table public.workshop_inscricoes
  add column if not exists confirmacao_email_em timestamptz,
  add column if not exists confirmacao_wpp_em timestamptz,
  add column if not exists upsell_confirmacao_em timestamptz,
  add column if not exists lembrete_24h_em timestamptz,
  add column if not exists lembrete_2h_em timestamptz,
  add column if not exists notificacao_tentativas integer not null default 0,
  add column if not exists notificacao_erro text;

insert into public.cron_segredos_internos (nome, valor)
values ('workshop_notificar', encode(gen_random_bytes(24), 'hex'))
on conflict (nome) do nothing;

create or replace function public.get_workshop_notificar_cron_secret()
returns text
language sql
security definer
set search_path = public
as $$
  select valor from public.cron_segredos_internos where nome = 'workshop_notificar';
$$;
revoke all on function public.get_workshop_notificar_cron_secret() from public, anon, authenticated;

select cron.unschedule('workshop-notificar') where exists (select 1 from cron.job where jobname = 'workshop-notificar');
select cron.schedule('workshop-notificar', '* * * * *', $$
  select net.http_post(
    url := 'https://usqiyekfmwwnvkmkdlej.supabase.co/functions/v1/workshop-notificar',
    body := '{}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-key', public.get_workshop_notificar_cron_secret()),
    timeout_milliseconds := 55000
  );
$$);

commit;
