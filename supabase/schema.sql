-- Fincap : schéma Supabase
-- Budget perso : un document par utilisateur
create table if not exists public.budgets (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- Budget à plusieurs
create table if not exists public.households (
  code text primary key,
  header jsonb not null default '{}'::jsonb,
  created_by uuid not null default auth.uid() references auth.users on delete cascade,
  created_at timestamptz not null default now()
);
create table if not exists public.household_members (
  code text not null references public.households on delete cascade,
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (code, user_id)
);
create table if not exists public.ops (
  id uuid primary key default gen_random_uuid(),
  code text not null references public.households on delete cascade,
  data jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists ops_code_idx on public.ops (code);

alter table public.budgets enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.ops enable row level security;

create or replace function public.is_member(c text) returns boolean
language sql security definer set search_path = public stable as $$
  select exists (select 1 from public.household_members m where m.code = c and m.user_id = auth.uid());
$$;

drop policy if exists "budget perso" on public.budgets;
create policy "budget perso" on public.budgets for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "foyer lecture" on public.households;
create policy "foyer lecture" on public.households for select to authenticated
  using (public.is_member(code) or created_by = auth.uid());
drop policy if exists "foyer creation" on public.households;
create policy "foyer creation" on public.households for insert to authenticated
  with check (created_by = auth.uid());
drop policy if exists "foyer reglages" on public.households;
create policy "foyer reglages" on public.households for update to authenticated
  using (public.is_member(code)) with check (public.is_member(code));

drop policy if exists "membres lecture" on public.household_members;
create policy "membres lecture" on public.household_members for select to authenticated
  using (public.is_member(code));
drop policy if exists "membres createur" on public.household_members;
create policy "membres createur" on public.household_members for insert to authenticated
  with check (user_id = auth.uid() and exists (select 1 from public.households h where h.code = household_members.code and h.created_by = auth.uid()));
drop policy if exists "membres quitter" on public.household_members;
create policy "membres quitter" on public.household_members for delete to authenticated
  using (user_id = auth.uid());

drop policy if exists "depenses communes" on public.ops;
create policy "depenses communes" on public.ops for all to authenticated
  using (public.is_member(code)) with check (public.is_member(code));

-- Rejoindre un budget à plusieurs avec son code
create or replace function public.join_household(c text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare h jsonb;
begin
  if auth.uid() is null then return null; end if;
  select header into h from public.households where code = upper(c);
  if h is null then return null; end if;
  insert into public.household_members (code, user_id) values (upper(c), auth.uid()) on conflict do nothing;
  return h;
end $$;

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.budgets, public.households, public.household_members, public.ops to authenticated;
grant execute on function public.is_member(text), public.join_household(text) to authenticated;

-- Synchronisation en direct
do $$ begin
  begin alter publication supabase_realtime add table public.ops; exception when others then null; end;
  begin alter publication supabase_realtime add table public.households; exception when others then null; end;
end $$;
