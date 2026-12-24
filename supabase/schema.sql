-- VEXA Awards — Supabase profiles table & first-login welcome rewards trigger
-- Run this in your Supabase SQL Editor if you connect Supabase Auth.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text not null default 'VEXA Member',
  avatar_url text,
  country text not null default 'Thailand',
  date_of_birth date,
  is_minor boolean not null default false,
  role text not null default 'member' check (role in ('member', 'admin')),
  free_tickets integer not null default 10 check (free_tickets >= 0),
  hearts integer not null default 15 check (hearts >= 0),
  puffs integer not null default 3 check (puffs >= 0),
  xp integer not null default 0 check (xp >= 0),
  welcome_grant_claimed boolean not null default true,
  is_subscriber boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

-- Owner-only read/update policies (no blanket reads exposing emails)
drop policy if exists "Users can read own profile" on public.profiles;
create policy "Users can read own profile"
  on public.profiles for select
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile with welcome grant" on public.profiles;
create policy "Users can insert own profile with welcome grant"
  on public.profiles for insert
  with check (
    auth.uid() = id
    and role = 'member'
    and free_tickets = 10
    and hearts = 15
    and puffs = 3
    and xp = 0
    and is_subscriber = false
  );

drop policy if exists "Users can update safe profile fields" on public.profiles;
create policy "Users can update safe profile fields"
  on public.profiles for update
  using (auth.uid() = id)
  with check (
    auth.uid() = id
    and role = (select role from public.profiles where id = auth.uid())
    and free_tickets = (select free_tickets from public.profiles where id = auth.uid())
    and hearts = (select hearts from public.profiles where id = auth.uid())
    and puffs = (select puffs from public.profiles where id = auth.uid())
    and is_subscriber = (select is_subscriber from public.profiles where id = auth.uid())
  );

-- Automatic first-login trigger creating a profile with 10 Welcome Tickets, 15 Hearts, and 3 Puffs
create or replace function public.handle_new_vexa_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    email,
    display_name,
    avatar_url,
    country,
    free_tickets,
    hearts,
    puffs,
    xp,
    welcome_grant_claimed
  )
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(
      new.raw_user_meta_data->>'full_name',
      new.raw_user_meta_data->>'name',
      new.raw_user_meta_data->>'display_name',
      split_part(coalesce(new.email, 'member'), '@', 1)
    ),
    new.raw_user_meta_data->>'avatar_url',
    coalesce(new.raw_user_meta_data->>'country', 'Thailand'),
    10,
    15,
    3,
    0,
    true
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_vexa_user();
