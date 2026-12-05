-- Só para quem JÁ rodou o supabase.sql antes: cole e rode apenas este trecho.
-- (SQL Editor > New query > Run). Pode rodar mais de uma vez sem problema.

-- Sincronização em tempo real (as notas aparecem nos outros aparelhos na hora).
do $$ begin
  alter publication supabase_realtime add table public.notas;
exception when duplicate_object then null; end $$;
