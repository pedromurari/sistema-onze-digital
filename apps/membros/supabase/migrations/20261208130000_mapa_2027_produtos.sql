-- Mapa 2027: um produto por plano, bump e upsell (pedido do Pedro, 08/12/2026).
-- Quem compra só enxerga o que comprou; os outros aparecem na vitrine com
-- cadeado (getUpsellProducts: publicados, com preço, sem matrícula).
-- O conteúdo é o painel pessoal (tabela `entregas`, gravada na baixa do pedido
-- pelo CRM), mostrado dentro da página do produto.
-- Mapeamento no CRM: supabase/functions/mapa2027-checkout (MEMBROS_SLUG).

insert into public.products (slug, title, short_description, description, product_type, is_published, price, currency, payment_type, thumbnail_url, checkout_url, sort_order)
values
  ('mapa-2027-revelacao', 'Mapa 2027 Revelação', 'Seu Ano Pessoal 2027 pelo método NPS: o tema do ano e o que ele pede de você.', 'O painel do seu Ano Pessoal 2027, calculado com a sua data de nascimento.', 'ebook', true, 19.00, 'BRL', 'one_time', 'https://institutodespertamente.com.br/mapa-2027/idm/capa-mapa-2027.png', 'https://institutodespertamente.com.br/mapa-2027', 90),
  ('mapa-2027-calendario-de-ouro', 'Mapa 2027 Calendário de Ouro', 'Seu 2027 mês a mês: o tema de cada mês, o melhor mês e os Dias de Ouro.', 'O painel completo do seu 2027, mês a mês, com o Calendário de Ouro.', 'ebook', true, 29.00, 'BRL', 'one_time', 'https://institutodespertamente.com.br/mapa-2027/idm/capa-mapa-2027.png', 'https://institutodespertamente.com.br/mapa-2027', 91),
  ('mapa-2027-mestre-11', 'Mapa 2027 Mestre 11', 'O Mapa 2027 completo com as 7 Esferas da sua vida.', 'O painel Mestre 11: o seu 2027 mês a mês e o Mapa das 7 Esferas.', 'ebook', true, 47.00, 'BRL', 'one_time', 'https://institutodespertamente.com.br/mapa-2027/idm/capa-mapa-2027.png', 'https://institutodespertamente.com.br/mapa-2027', 92),
  ('mapa-2027-planner', 'Planner 2027 para imprimir', 'O planner do seu 2027 para imprimir e acompanhar mês a mês.', 'Planner 2027 para imprimir, alinhado ao seu Ano Pessoal.', 'ebook', true, 9.90, 'BRL', 'one_time', 'https://institutodespertamente.com.br/mapa-2027/idm/capa-mapa-2027.png', null, 93),
  ('mapa-2027-casal', 'Mapa do Casal 2027', 'O ano de vocês dois: onde os ciclos se encontram em 2027.', 'Mapa do Casal 2027.', 'ebook', true, 14.90, 'BRL', 'one_time', 'https://institutodespertamente.com.br/mapa-2027/idm/capa-mapa-2027.png', null, 94),
  ('mapa-2027-prosperidade', 'Mapa da Prosperidade 2027', 'Os meses e as portas do dinheiro no seu 2027.', 'Mapa da Prosperidade 2027.', 'ebook', true, 37.00, 'BRL', 'one_time', 'https://institutodespertamente.com.br/mapa-2027/idm/capa-mapa-2027.png', null, 95),
  ('mapa-2027-numero-do-dinheiro', 'Seu Número do Dinheiro 2027', 'O seu número do dinheiro e como usar em 2027.', 'Seu Número do Dinheiro 2027.', 'ebook', true, 17.00, 'BRL', 'one_time', 'https://institutodespertamente.com.br/mapa-2027/idm/capa-mapa-2027.png', null, 96),
  ('mapa-2027-7-esferas', 'Mapa das 7 Esferas', 'As 7 Esferas da sua vida pelo método NPS.', 'Mapa das 7 Esferas.', 'ebook', true, 47.00, 'BRL', 'one_time', 'https://institutodespertamente.com.br/mapa-2027/idm/capa-mapa-2027.png', null, 97),
  ('mapa-2027-3-esferas', '3 Esferas Essenciais', 'As 3 Esferas essenciais da sua vida pelo método NPS.', '3 Esferas Essenciais.', 'ebook', true, 27.00, 'BRL', 'one_time', 'https://institutodespertamente.com.br/mapa-2027/idm/capa-mapa-2027.png', null, 98)
on conflict (slug) do nothing;

-- PENDENTE (decisão do Pedro): o produto "guarda-chuva" antigo aparece na
-- vitrine junto com os 3 planos. Para tirar:
-- update public.products set is_published = false where slug = 'mapa-ano-pessoal-2027';
