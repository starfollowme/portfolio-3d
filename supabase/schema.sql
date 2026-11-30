-- Run this in Supabase SQL Editor (https://supabase.com/dashboard -> SQL Editor)
-- Public visitors can ONLY insert feedback.
-- Only the owner (irhammuhamad124@gmail.com logged in via Supabase Auth) can read & delete feedback.

create table if not exists public.portfolio_feedback (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 60),
  role text default '' check (char_length(role) <= 60),
  rating smallint not null check (rating between 1 and 5),
  message text not null check (char_length(trim(message)) between 3 and 500),
  created_at timestamptz not null default now()
);

alter table public.portfolio_feedback enable row level security;

drop policy if exists "Public read portfolio_feedback" on public.portfolio_feedback;
drop policy if exists "Public insert portfolio_feedback" on public.portfolio_feedback;
drop policy if exists "Owner read portfolio_feedback" on public.portfolio_feedback;
drop policy if exists "Owner delete portfolio_feedback" on public.portfolio_feedback;

-- Visitors can only submit feedback (write-only)
create policy "Public insert portfolio_feedback"
  on public.portfolio_feedback
  for insert
  to anon, authenticated
  with check (
    char_length(trim(name)) between 2 and 60
    and char_length(trim(message)) between 3 and 500
    and rating between 1 and 5
  );

-- Only owner email can read feedback via the private /?admin inbox
create policy "Owner read portfolio_feedback"
  on public.portfolio_feedback
  for select
  to authenticated
  using ((auth.jwt() ->> 'email') = 'irhammuhamad124@gmail.com');

-- Only owner email can delete feedback
create policy "Owner delete portfolio_feedback"
  on public.portfolio_feedback
  for delete
  to authenticated
  using ((auth.jwt() ->> 'email') = 'irhammuhamad124@gmail.com');
