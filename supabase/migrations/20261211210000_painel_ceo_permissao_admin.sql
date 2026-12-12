-- 11/12/2026: o recurso `painel_ceo` foi criado em app_recursos junto das tabelas
-- do painel, mas ninguem nunca ganhou permissao nele. E `tem_permissao` devolve
-- false quando nao acha linha, entao as policies `..._ver` de TODAS as tabelas
-- painel_* barravam todo mundo -- inclusive o Pedro. O painel abria vazio, e o
-- sintoma ("Carregando..." pra sempre) nao parecia problema de permissao.
--
-- Libera pro papel `admin`, que e exatamente quem a tela ja deixa entrar: o item
-- de menu e o render do modulo sao `adminOnly`. Entao isto nao amplia acesso,
-- so faz o banco concordar com a interface que ja esta no ar.
insert into public.role_permissoes (papel, recurso, acao)
values ('admin', 'painel_ceo', 'ver'),
       ('admin', 'painel_ceo', 'editar')
on conflict do nothing;
