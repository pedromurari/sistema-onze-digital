alter table public.diva_terapeutas add column nome_exibicao text;
comment on column public.diva_terapeutas.nome_exibicao is 'Nome mostrado no site (idmpsi.com.br/programas/diva-idm). Quando nulo, o site usa nome. O CRM, Mercado Pago e mensagens continuam usando nome.';

update public.diva_terapeutas set nome_exibicao = 'Rosa Oliveira' where id = '3ec3ae25-0d5a-4df7-ab76-6c3c6897b1b9';
update public.diva_terapeutas set nome_exibicao = 'Jocimara Anjos' where id = 'bc5cb3dc-0703-4022-a074-c4d0612821f4';
