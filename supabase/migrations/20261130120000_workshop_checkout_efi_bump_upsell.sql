-- Workshop pago com checkout próprio: Pix na Efí, cartão no Mercado Pago
-- institucional, order bump e upsell de um clique (30/11/2026).
--
-- Evolui o canal criado em 20261024030000_workshops_canal.sql, que nunca
-- teve inscrição (0 linhas em 30/11/2026). Somente adições: nenhuma coluna
-- existente muda de tipo, nenhuma linha é apagada.
--
-- Primeiro uso: workshop "Seu Ano 2027" com o Rodrygo (numerologia).
begin;

-- ── Edição: o que se vende ──────────────────────────────────────────────
alter table public.workshop_edicoes
  add column if not exists bump_ativo boolean not null default false,
  add column if not exists bump_nome text,
  add column if not exists bump_descricao text,
  add column if not exists bump_valor_centavos integer
    check (bump_valor_centavos is null or bump_valor_centavos > 0),
  add column if not exists upsell_ativo boolean not null default false,
  add column if not exists upsell_nome text,
  add column if not exists upsell_descricao text,
  add column if not exists upsell_itens text[],
  add column if not exists upsell_valor_centavos integer
    check (upsell_valor_centavos is null or upsell_valor_centavos > 0),
  add column if not exists garantia_dias integer not null default 7,
  add column if not exists duracao_minutos integer,
  add column if not exists inscricoes_fecham_em timestamptz,
  -- Pede nome de nascimento e data: é o que gera o Mapa 7 Esferas entregue
  -- antes do encontro. Workshop que não entrega mapa deixa false.
  add column if not exists pede_dados_nascimento boolean not null default false;

-- Bump/upsell ligados exigem nome e valor.
alter table public.workshop_edicoes
  drop constraint if exists workshop_edicoes_bump_completo,
  add constraint workshop_edicoes_bump_completo
    check (not bump_ativo or (bump_nome is not null and bump_valor_centavos is not null)),
  drop constraint if exists workshop_edicoes_upsell_completo,
  add constraint workshop_edicoes_upsell_completo
    check (not upsell_ativo or (upsell_nome is not null and upsell_valor_centavos is not null));

-- O anon lê a edição ativa por concessão de COLUNA (ver migration de origem):
-- coluna nova sem grant some da página pública sem erro nenhum.
grant select (bump_ativo, bump_nome, bump_descricao, bump_valor_centavos,
  upsell_ativo, upsell_nome, upsell_descricao, upsell_itens, upsell_valor_centavos,
  garantia_dias, duracao_minutos, inscricoes_fecham_em, pede_dados_nascimento)
  on public.workshop_edicoes to anon;

-- ── Inscrição: quem comprou e como pagou ────────────────────────────────
alter table public.workshop_inscricoes
  add column if not exists nome text,
  add column if not exists email text,
  add column if not exists nome_nascimento text,
  add column if not exists data_nascimento date,
  add column if not exists bump_incluido boolean not null default false,
  -- Valor que de fato foi cobrado (ingresso + bump). É contra ESTE número
  -- que os webhooks conferem o pagamento, não contra o preço da edição.
  add column if not exists valor_centavos integer,
  add column if not exists metodo text check (metodo is null or metodo in ('pix', 'cartao')),
  add column if not exists efi_txid text,
  add column if not exists pix_copia_cola text,
  add column if not exists pix_expira_em timestamptz,
  add column if not exists upsell_status text
    check (upsell_status is null or upsell_status in ('pendente', 'pago', 'recusado')),
  add column if not exists upsell_metodo text
    check (upsell_metodo is null or upsell_metodo in ('pix', 'cartao')),
  add column if not exists upsell_valor_centavos integer,
  add column if not exists upsell_efi_txid text,
  add column if not exists upsell_pix_copia_cola text,
  add column if not exists upsell_pagamento_id text,
  add column if not exists upsell_pago_em timestamptz,
  add column if not exists atualizado_em timestamptz not null default now();

create unique index if not exists workshop_inscricoes_efi_txid_uk
  on public.workshop_inscricoes(efi_txid) where efi_txid is not null;
create unique index if not exists workshop_inscricoes_upsell_efi_txid_uk
  on public.workshop_inscricoes(upsell_efi_txid) where upsell_efi_txid is not null;

-- ── A primeira edição ───────────────────────────────────────────────────
-- DESLIGADA (ativo = false) até o Pedro confirmar data, horário e preço.
-- Ligar: update workshop_edicoes set ativo = true where slug = 'seu-ano-2027';
insert into public.workshop_edicoes (
  slug, titulo, headline, subheadline, descricao, modalidade, valor_centavos,
  inicio_em, duracao_minutos, inscricoes_fecham_em, pede_dados_nascimento,
  bump_ativo, bump_nome, bump_descricao, bump_valor_centavos,
  upsell_ativo, upsell_nome, upsell_descricao, upsell_itens, upsell_valor_centavos,
  garantia_dias, ativo
) values (
  'seu-ano-2027',
  'Seu Ano 2027',
  'O seu 2027 não começa em 1º de janeiro.',
  'Começa no dia do seu aniversário. Em duas horas e meia ao vivo, o Rodrygo Murari mostra que ciclo você atravessa em 2027, o que ele pede e quais meses são para avançar.',
  'Workshop online ao vivo com o Rodrygo Murari. Inclui o seu Mapa 7 Esferas, entregue antes do encontro, e a gravação por 7 dias.',
  'pago',
  3700,
  '2026-12-19 14:00:00-03',
  150,
  '2026-12-19 12:00:00-03',
  true,
  true,
  'As 11 Datas de Ouro de 2027',
  'A planilha com os dias certos do seu ano para decidir, assinar e começar, calculada para o seu número. Chega junto com o seu mapa.',
  2400,
  true,
  'Sala VIP do Workshop',
  'Quer ir mais fundo no sábado? Um encontro fechado com o Rodrygo logo depois do workshop.',
  array[
    '30 minutos fechados com o Rodrygo, logo depois do workshop, para as suas perguntas',
    'O Mapa 7 Esferas de mais duas pessoas da sua família',
    'A gravação do workshop para sempre, não só por 7 dias',
    'O PDF completo das sete esferas'
  ],
  9700,
  7,
  false
) on conflict (slug) do nothing;

commit;
