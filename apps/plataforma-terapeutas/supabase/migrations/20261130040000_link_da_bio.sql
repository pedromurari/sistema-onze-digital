-- Link da bio do terapeuta (estilo Linktree).
-- Página pública em /b/<slug>; só aparece quando publicada.

create table public.paginas_bio (
  terapeuta_id uuid primary key references public.terapeutas (id) on delete cascade default auth.uid(),
  slug text not null unique,
  nome text not null default '',
  descricao text,
  foto_url text,
  layout text not null default 'classico' check (layout in ('classico', 'cartao')),
  links jsonb not null default '[]'::jsonb,
  whatsapp text,
  publicado boolean not null default false,
  atualizado_em timestamptz not null default now(),
  constraint bio_slug_formato check (slug ~ '^[a-z0-9]([a-z0-9-]{1,38}[a-z0-9])?$'),
  constraint bio_links_lista check (jsonb_typeof(links) = 'array' and jsonb_array_length(links) <= 20)
);

alter table public.paginas_bio enable row level security;

create policy "dono" on public.paginas_bio
  for all to authenticated
  using (terapeuta_id = (select auth.uid()))
  with check (terapeuta_id = (select auth.uid()));

create policy "publica quando publicada" on public.paginas_bio
  for select to anon, authenticated
  using (publicado);

grant select, insert, update, delete on public.paginas_bio to authenticated;
grant select on public.paginas_bio to anon;

create trigger tocar_paginas_bio before update on public.paginas_bio
  for each row execute function public.tocar_atualizado_em();

-- Fotos de perfil: leitura pública, cada terapeuta grava só na própria pasta.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('fotos', 'fotos', true, 3145728, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "foto: dono grava" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "foto: dono troca" on storage.objects
  for update to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "foto: dono apaga" on storage.objects
  for delete to authenticated
  using (bucket_id = 'fotos' and (storage.foldername(name))[1] = (select auth.uid())::text);
