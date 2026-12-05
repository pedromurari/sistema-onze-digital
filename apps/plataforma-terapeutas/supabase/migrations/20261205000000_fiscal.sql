-- Fiscal: como o terapeuta trabalha (tudo opcional) e a conciliação de
-- cada recebimento com o documento que saiu (recibo, nota ou Receita Saúde).
-- Nada aqui emite documento nem bloqueia nada: só registra e orienta.

create table public.perfil_fiscal (
  terapeuta_id uuid primary key references public.terapeutas (id) on delete cascade default auth.uid(),
  -- pessoa_fisica = autônomo sem CNPJ; mei; simples = microempresa no Simples Nacional
  regime text check (regime in ('pessoa_fisica', 'mei', 'simples')),
  -- Profissões obrigadas ao Receita Saúde (IN RFB 2.240/2024): psicólogo,
  -- médico, dentista, fisioterapeuta, fonoaudiólogo, terapeuta ocupacional.
  receita_saude boolean not null default false,
  documento text,      -- CPF ou CNPJ, só para sair no recibo
  municipio text,
  atualizado_em timestamptz not null default now(),
  constraint documento_tamanho check (documento is null or length(documento) <= 20),
  constraint municipio_tamanho check (municipio is null or length(municipio) <= 80)
);

alter table public.perfil_fiscal enable row level security;
create policy "dono" on public.perfil_fiscal
  for all to authenticated
  using (terapeuta_id = (select auth.uid()))
  with check (terapeuta_id = (select auth.uid()));
grant select, insert, update, delete on public.perfil_fiscal to authenticated;
revoke all on public.perfil_fiscal from anon;

-- Conciliação na própria cobrança.
alter table public.cobrancas
  add column pagador text not null default 'pf' check (pagador in ('pf', 'pj')),
  add column documento_tipo text check (documento_tipo in ('recibo', 'nfse', 'receita_saude', 'nenhum')),
  add column documento_numero text check (documento_numero is null or length(documento_numero) <= 60),
  add column documento_em date;
