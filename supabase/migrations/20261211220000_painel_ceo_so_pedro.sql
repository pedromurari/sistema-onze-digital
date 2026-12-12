-- 11/12/2026, a pedido do Pedro: o Painel do CEO passa a ser so dele.
--
-- Mais cedo hoje o recurso foi liberado pro papel `admin`, que sao 3 pessoas.
-- O painel mostra metas, decisoes e gasto dos agentes, e o Pedro pediu que so
-- ele veja. Override no usuario dele + remocao do grant do papel: tanto
-- `tem_permissao` (RLS) quanto `minhas_permissoes` (matriz que a interface le)
-- consultam o override ANTES do papel, entao os dois concordam sozinhos.
insert into public.user_permissao_override (user_id, recurso, acao, permitido)
select u.id, 'painel_ceo', a.acao, true
from auth.users u
cross join (values ('ver'),('editar'),('excluir'),('ver_todos')) a(acao)
where u.email = 'pdrmurari@gmail.com'
on conflict (user_id, recurso, acao) do update set permitido = true;

-- Tira do papel: sem isto os outros dois admins continuariam entrando.
delete from public.role_permissoes where recurso = 'painel_ceo';
