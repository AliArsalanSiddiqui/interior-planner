-- Run this once in Supabase: SQL Editor > New query > paste > Run.

create table if not exists public.designs (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  name        text not null default 'Untitled design',
  data        jsonb not null default '{}'::jsonb,   -- { units, rooms: [...] }
  thumbnail   text,                                  -- small JPEG data URL
  is_shared   boolean not null default false,
  share_id    uuid not null default gen_random_uuid() unique,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index if not exists designs_user_idx on public.designs (user_id, updated_at desc);

-- IMPORTANT: Supabase no longer lets the API see new tables automatically (changed in 2026).
-- Without these grants, signed-in users get "permission denied for table designs".
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on table public.designs to authenticated;

alter table public.designs enable row level security;

-- Owners can do everything with their own designs.
create policy "owners read"   on public.designs for select using (auth.uid() = user_id);
create policy "owners insert" on public.designs for insert with check (auth.uid() = user_id);
create policy "owners update" on public.designs for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "owners delete" on public.designs for delete using (auth.uid() = user_id);

-- Keep updated_at fresh.
create or replace function public.touch_updated_at() returns trigger as $$
begin new.updated_at = now(); return new; end; $$ language plpgsql;

drop trigger if exists designs_touch on public.designs;
create trigger designs_touch before update on public.designs
  for each row execute function public.touch_updated_at();

-- Public read-only access to a SHARED design, by its secret share_id only.
-- (No public select policy, so nobody can list or browse other people's designs.)
create or replace function public.get_shared_design(p_share_id uuid)
returns table (id uuid, name text, data jsonb, thumbnail text, updated_at timestamptz)
language sql security definer set search_path = public as $$
  select d.id, d.name, d.data, d.thumbnail, d.updated_at
  from public.designs d
  where d.share_id = p_share_id and d.is_shared = true;
$$;

grant execute on function public.get_shared_design(uuid) to anon, authenticated;
