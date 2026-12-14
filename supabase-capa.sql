-- Sincroniza a capa (banner) entre os aparelhos da mesma conta.
-- Supabase > SQL Editor > New query > cole tudo > Run. Rode uma vez.
create table if not exists public.capas (
  user_id uuid primary key references auth.users(id) on delete cascade,
  imagem text not null check (length(imagem) < 4000000),
  updated_at timestamptz not null default now()
);

alter table public.capas enable row level security;

drop policy if exists "propria capa" on public.capas;
create policy "propria capa" on public.capas
  for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.capas to authenticated;
