-- Google Ads: guarda o gclid do clique junto do evento do funil, pra amarrar
-- lead/compra no CRM ao anúncio do Google (importação de conversão off-line).
alter table public.site_eventos add column if not exists gclid text;

create index if not exists site_eventos_gclid_idx
  on public.site_eventos (gclid) where gclid is not null;
