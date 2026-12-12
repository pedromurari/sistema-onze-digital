-- 11/12/2026 (Pedro): a regua de cobranca passa a ter dois canais, WhatsApp e
-- e-mail. Hoje nao existe nocao de canal em nenhuma tabela: o template tem uma
-- mensagem so, e a trava anti-duplicidade e por (parcela, template). Sem canal,
-- o e-mail de uma fase seria recusado pelo indice unico como se fosse reenvio
-- da mensagem de WhatsApp daquela mesma fase.
--
-- Esta migration so prepara a estrutura. O envio por e-mail NAO foi construido
-- e a chave geral nasce desligada: o Pedro pediu pra deixar em standby enquanto
-- decide se o e-mail sai junto do WhatsApp em toda fase, so depois do
-- vencimento, ou apenas como rede de seguranca.

-- Template ganha canal e assunto. O default 'whatsapp' mantem os 35 templates
-- que ja existem funcionando igual, sem precisar tocar em nenhuma linha.
alter table public.cobranca_templates
  add column if not exists canal text not null default 'whatsapp',
  add column if not exists assunto text;

do $$ begin
  alter table public.cobranca_templates
    add constraint cobranca_templates_canal_check check (canal in ('whatsapp','email'));
exception when duplicate_object then null; end $$;

comment on column public.cobranca_templates.canal is
  'whatsapp ou email. Uma fase pode ter um template de cada.';
comment on column public.cobranca_templates.assunto is
  'Assunto do e-mail. So vale para canal=email; ignorado no WhatsApp.';

-- O log tambem precisa de canal, senao nao da pra saber por onde a pessoa foi
-- avisada nem medir nada por canal depois.
alter table public.cobranca_logs
  add column if not exists canal text not null default 'whatsapp';

do $$ begin
  alter table public.cobranca_logs
    add constraint cobranca_logs_canal_check check (canal in ('whatsapp','email'));
exception when duplicate_object then null; end $$;

-- A trava passa a ser por (parcela, template, canal): segue impossivel mandar
-- duas vezes a mesma fase pelo mesmo canal, e passa a ser possivel mandar a
-- mesma fase por WhatsApp e por e-mail.
drop index if exists public.ux_cobranca_logs_pagamento_template_ativo;
create unique index if not exists ux_cobranca_logs_pagamento_template_canal_ativo
  on public.cobranca_logs (pagamento_id, template_id, canal)
  where status = 'enviado' and template_id is not null and simulado = false;

-- Chave geral do canal de e-mail, desligada. Mesmo padrao do resto da config:
-- nada comeca a sair sozinho por ter subido migration.
alter table public.cobranca_config
  add column if not exists email_ativo boolean not null default false;

comment on column public.cobranca_config.email_ativo is
  'Liga o canal de e-mail na regua. Comeca false: ligar e decisao do CEO.';
