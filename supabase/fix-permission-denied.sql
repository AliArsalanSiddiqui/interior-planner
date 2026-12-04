-- Run this ONCE in Supabase > SQL Editor if you already ran schema.sql before
-- and now see "permission denied for table designs" after signing in.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.designs to authenticated;
grant execute on function public.get_shared_design(uuid) to anon, authenticated;
