-- Assinaturas recorrentes: Despertaweb (plataforma para terapeutas) e
-- Sociedade IDM. Checkout próprio, gateway Efí. Plano em
-- docs/plataforma-terapeutas/PLANO-ASSINATURAS.md (01/12/2026).
--
-- Modelo:
--   assinatura_planos   -> o que se vende (preço, período, o que libera)
--   assinaturas         -> quem assinou o quê, até quando tem acesso
--   assinatura_faturas  -> cada cobrança (1 por período), com o Pix/boleto
--                          ou cartão da Efí
--
-- Regra de acesso: fatura paga => acesso_ate = fim do período pago + 5 dias
-- de carência. Passou de acesso_ate, o acesso cai sozinho (quem consulta
-- compara a data; nenhuma rotina precisa "desligar" nada).
--
-- Escrita só por edge function (service role). Equipe vê pelo financeiro.

create table if not exists public.assinatura_planos (
  id text primary key,                         -- 'despertaweb-mensal', 'despertaweb-anual', 'sociedade-idm'
  nome text not null,
  produto text not null check (produto in ('despertaweb', 'sociedade')),
  valor numeric(10, 2) not null check (valor > 0),
  meses integer not null check (meses in (1, 12)),
  parcelas_cartao integer not null default 1 check (parcelas_cartao between 1 and 12),
  ativo boolean not null default true,
  criado_em timestamptz not null default now()
);

insert into public.assinatura_planos (id, nome, produto, valor, meses, parcelas_cartao) values
  ('despertaweb-mensal', 'Despertaweb mensal', 'despertaweb', 49.90, 1, 1),
  ('despertaweb-anual', 'Despertaweb anual', 'despertaweb', 478.80, 12, 12),
  ('sociedade-idm', 'Sociedade IDM', 'sociedade', 150.00, 1, 1)
on conflict (id) do nothing;

create table if not exists public.assinaturas (
  id uuid primary key default gen_random_uuid(),
  plano_id text not null references public.assinatura_planos (id),
  nome text not null,
  email text not null check (email = lower(email)),
  cpf text,
  whatsapp text,
  metodo text not null check (metodo in ('pix', 'boleto', 'cartao', 'pix_automatico')),
  status text not null default 'pendente' check (status in ('pendente', 'ativa', 'inadimplente', 'cancelada')),
  periodo_fim date,                            -- até onde o último pagamento cobre
  acesso_ate timestamptz,                      -- periodo_fim + carência
  token_publico uuid not null default gen_random_uuid() unique, -- página do assinante (sem login)
  efi_assinatura_id text,                      -- cartão recorrente / Pix Automático
  origem text,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  cancelada_em timestamptz
);
create index if not exists assinaturas_email_idx on public.assinaturas (email);
create index if not exists assinaturas_status_idx on public.assinaturas (status, acesso_ate);

create table if not exists public.assinatura_faturas (
  id uuid primary key default gen_random_uuid(),
  assinatura_id uuid not null references public.assinaturas (id) on delete cascade,
  periodo_inicio date not null,
  periodo_fim date not null,
  valor numeric(10, 2) not null check (valor > 0),
  vencimento date not null,
  status text not null default 'aberta' check (status in ('aberta', 'paga', 'cancelada', 'expirada')),
  metodo text check (metodo in ('pix', 'boleto', 'cartao', 'pix_automatico')),
  efi_txid text unique,
  efi_charge_id text,
  pix_copia_cola text,
  pix_qr_base64 text,
  pix_expira_em timestamptz,
  boleto_url text,
  boleto_linha text,
  pago_em timestamptz,
  valor_pago numeric(10, 2),
  gateway_referencia text,
  aviso_enviado_em timestamptz,
  criado_em timestamptz not null default now(),
  unique (assinatura_id, periodo_inicio)
);
create index if not exists assinatura_faturas_status_idx on public.assinatura_faturas (status, vencimento);

alter table public.assinatura_planos enable row level security;
alter table public.assinaturas enable row level security;
alter table public.assinatura_faturas enable row level security;

create policy assinatura_planos_ver on public.assinatura_planos
  for select using (( select public.tem_permissao('financeiro'::text, 'ver'::text) ));
create policy assinaturas_ver on public.assinaturas
  for select using (( select public.tem_permissao('financeiro'::text, 'ver'::text) ));
create policy assinatura_faturas_ver on public.assinatura_faturas
  for select using (( select public.tem_permissao('financeiro'::text, 'ver'::text) ));

grant select on public.assinatura_planos, public.assinaturas, public.assinatura_faturas to authenticated;
revoke all on public.assinatura_planos, public.assinaturas, public.assinatura_faturas from anon;

create or replace function public.assinaturas_tocar()
returns trigger language plpgsql set search_path = public as $$
begin new.atualizado_em := now(); return new; end; $$;
create trigger assinaturas_tocar before update on public.assinaturas
  for each row execute function public.assinaturas_tocar();

comment on table public.assinaturas is
  'Assinaturas Despertaweb / Sociedade IDM. Escrita só por edge function (assinatura-*). Ver docs/plataforma-terapeutas/PLANO-ASSINATURAS.md';
