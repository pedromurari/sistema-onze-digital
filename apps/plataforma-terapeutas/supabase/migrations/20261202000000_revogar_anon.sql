-- Defesa em camadas: visitante sem login (anon) não tem permissão nenhuma
-- nas tabelas da plataforma. A RLS já bloqueava a leitura; aqui tiramos
-- também o GRANT padrão do Supabase. Exceção: paginas_bio (só SELECT, e a
-- RLS só deixa ver página publicada).

revoke all on public.administradores, public.conexoes_diva, public.conectores_pix from anon;
revoke all on public.administradores from authenticated;
revoke insert, update, delete, truncate, references, trigger on public.paginas_bio from anon;

-- Tabelas criadas daqui para frente nascem sem permissão para anon.
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on functions from anon;
