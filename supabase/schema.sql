-- Run this in Supabase SQL Editor (https://supabase.com/dashboard -> SQL Editor)
-- Creates a public, RLS-protected feedback wall for the 3D Portfolio.

create table if not exists public.portfolio_feedback (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 60),
  role text default '' check (char_length(role) <= 60),
  rating smallint not null check (rating between 1 and 5),
  message text not null check (char_length(trim(message)) between 3 and 500),
  created_at timestamptz not null default now()
);

alter table public.portfolio_feedback enable row level security;

-- Allow anyone to read feedback entries
create policy "Public read portfolio_feedback"
  on public.portfolio_feedback
  for select
  to anon, authenticated
  using (true);

-- Allow anyone to submit new feedback (no update/delete for anon)
create policy "Public insert portfolio_feedback"
  on public.portfolio_feedback
  for insert
  to anon, authenticated
  with check (
    char_length(trim(name)) between 2 and 60
    and char_length(trim(message)) between 3 and 500
    and rating between 1 and 5
  );
