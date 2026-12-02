-- Produto "Sociedade IDM" (assinatura R$ 150/mês) na área de membros.
-- A cobrança é do CRM (checkout próprio na Efí, tabelas assinatura_* do CRM);
-- quando a fatura é paga, o CRM chama /api/liberar-acesso com
-- produtoSlug 'sociedade-idm' e expiraEm = fim do período + 5 dias.
-- Acesso cai sozinho quando expires_at passa (check_member_access).
-- Plano: docs/plataforma-terapeutas/PLANO-ASSINATURAS.md (raiz do monorepo).

insert into public.products (
  slug, title, description, product_type, is_published, price, currency, payment_type, short_description
) values (
  'sociedade-idm',
  'Sociedade IDM',
  'Comunidade de terapeutas do Instituto Despertamente: aulas, gravações dos encontros, materiais e supervisão. Inclui a plataforma Despertaweb e a possibilidade de atender pelo Divã IDM após aprovação.',
  'mentorship',
  true,
  150.00,
  'BRL',
  'subscription',
  'Aulas, gravações, materiais e supervisão para terapeutas.'
)
on conflict (slug) do nothing;

-- Módulos vazios, prontos para receber conteúdo.
insert into public.modules (product_id, title, description, sort_order)
select p.id, m.titulo, m.descricao, m.ordem
from public.products p
cross join (values
  ('Comece por aqui', 'Boas-vindas, como funciona a Sociedade e como usar a Despertaweb.', 1),
  ('Aulas', 'Aulas da Sociedade IDM.', 2),
  ('Gravações dos encontros', 'Encontros ao vivo e supervisões gravadas.', 3),
  ('Materiais', 'Apostilas, modelos e documentos para o consultório.', 4)
) as m(titulo, descricao, ordem)
where p.slug = 'sociedade-idm'
  and not exists (select 1 from public.modules x where x.product_id = p.id);
