-- Conector Pix: o terapeuta cadastra a própria chave e a Despertaweb gera
-- link de pagamento com QR Code e Pix Copia e Cola. O dinheiro cai direto
-- na conta do terapeuta (a Despertaweb não toca no dinheiro). Sem gateway,
-- a baixa do pagamento é manual ("marcar como pago").

create table public.conectores_pix (
  terapeuta_id uuid primary key references public.terapeutas (id) on delete cascade default auth.uid(),
  tipo_chave text not null check (tipo_chave in ('cpf', 'cnpj', 'email', 'telefone', 'aleatoria')),
  chave text not null check (length(chave) between 3 and 77),
  nome_recebedor text not null check (length(nome_recebedor) between 2 and 25),
  cidade text not null check (length(cidade) between 2 and 15),
  atualizado_em timestamptz not null default now()
);

alter table public.conectores_pix enable row level security;
create policy "dono" on public.conectores_pix
  for all to authenticated
  using (terapeuta_id = (select auth.uid()))
  with check (terapeuta_id = (select auth.uid()));
grant select, insert, update, delete on public.conectores_pix to authenticated;

create trigger tocar_conectores_pix before update on public.conectores_pix
  for each row execute function public.tocar_atualizado_em();

-- Página pública de pagamento (/p/<id da cobrança>): o id é um uuid
-- impossível de adivinhar; devolve só o necessário para pagar.
create or replace function public.link_pagamento(p_id uuid)
returns table (
  descricao text,
  valor numeric,
  status text,
  vencimento date,
  profissional text,
  foto_url text,
  chave text,
  nome_recebedor text,
  cidade text
)
language sql
stable
security definer
set search_path = public
as $$
  select c.descricao, c.valor, c.status, c.vencimento,
         coalesce(nullif(b.nome, ''), nullif(t.nome, ''), 'Profissional'),
         coalesce(b.foto_url, t.foto_url),
         p.chave, p.nome_recebedor, p.cidade
  from public.cobrancas c
  join public.terapeutas t on t.id = c.terapeuta_id
  join public.conectores_pix p on p.terapeuta_id = c.terapeuta_id
  left join public.paginas_bio b on b.terapeuta_id = c.terapeuta_id
  where c.id = p_id;
$$;

revoke execute on function public.link_pagamento(uuid) from public;
grant execute on function public.link_pagamento(uuid) to anon, authenticated;
