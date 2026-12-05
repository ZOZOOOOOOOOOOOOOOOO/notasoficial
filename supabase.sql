-- Cole este SQL no Supabase: SQL Editor > New query > Run.
create table if not exists public.notas (
  user_id uuid primary key references auth.users(id) on delete cascade,
  conteudo jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.notas enable row level security;

create policy "ler proprias notas" on public.notas
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "criar proprias notas" on public.notas
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "atualizar proprias notas" on public.notas
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

grant usage on schema public to authenticated;
grant select, insert, update on public.notas to authenticated;

-- Sincronização em tempo real (as notas aparecem nos outros aparelhos na hora).
do $$ begin
  alter publication supabase_realtime add table public.notas;
exception when duplicate_object then null; end $$;
