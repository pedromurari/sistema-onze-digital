-- Entregas pessoais de compra (08/12/2026).
--
-- Produto vendido fora daqui (Mapa 2027, workshops) muitas vezes entrega um
-- link que é DA PESSOA: o mapa dela (com a data de nascimento na URL), o
-- grupo/sala da edição que ela comprou. Esses links não cabem em `materials`
-- (que é por produto, igual para todo mundo), então ficam aqui, por aluno.
--
-- Quem grava: /api/liberar-acesso, chamado pelo CRM logo depois da baixa do
-- pagamento (supabase/functions/_shared/membros-compra.ts no CRM).
-- Quem lê: a página do produto (/cursos/[slug]), só as do próprio aluno.

create table if not exists public.entregas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  product_id uuid not null references public.products(id) on delete cascade,
  titulo text not null,
  url text not null,
  origem text,
  ref_id text,
  created_at timestamptz not null default now(),
  unique (user_id, product_id, url)
);

create index if not exists entregas_user_product_idx on public.entregas (user_id, product_id);

alter table public.entregas enable row level security;

drop policy if exists entregas_select_own on public.entregas;
create policy entregas_select_own on public.entregas
  for select using (auth.uid() = user_id);

-- Workshops pagos que ainda não tinham produto na área de membros. Sem preço
-- (price null) para não aparecerem na vitrine de "outros cursos".
insert into public.products (slug, title, description, product_type, is_published, price, currency, payment_type, short_description)
values
  ('workshop-seu-ano-2027', 'Workshop Seu Ano 2027',
   'Workshop ao vivo com Rodrygo Murari sobre o seu Ano Pessoal 2027.',
   'event', true, null, 'BRL', 'one_time', 'Workshop ao vivo: o seu Ano Pessoal 2027.'),
  ('workshop-da-curiosidade-a-escuta', 'Workshop Da curiosidade à escuta',
   'Workshop de primeiros passos na Psicanálise.',
   'event', true, null, 'BRL', 'one_time', 'Primeiros passos na Psicanálise.')
on conflict (slug) do nothing;
