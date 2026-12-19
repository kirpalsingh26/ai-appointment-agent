-- ============================================================
-- AI Appointment Booking Agent — Supabase schema
-- Run this in Supabase → SQL Editor → New query → Run
-- ============================================================

-- Appointments table (source of truth for the dashboard)
create table if not exists public.appointments (
  id uuid primary key default gen_random_uuid(),
  telegram_chat_id text,
  name text default '',
  purpose text not null default 'Appointment',
  appointment_date date not null,
  appointment_time text default '',
  starts_at timestamptz not null,
  ends_at timestamptz,
  status text not null default 'confirmed'
    check (status in ('confirmed', 'tentative', 'cancelled')),
  google_event_id text default '',
  timezone text default 'Asia/Kolkata',
  raw_message text default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Faster dashboard queries
create index if not exists appointments_starts_at_idx on public.appointments (starts_at desc);
create index if not exists appointments_status_idx on public.appointments (status);
create index if not exists appointments_date_idx on public.appointments (appointment_date);

-- Auto-update updated_at
create or replace function public.set_appointments_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists appointments_set_updated_at on public.appointments;
create trigger appointments_set_updated_at
before update on public.appointments
for each row execute function public.set_appointments_updated_at();

-- Row Level Security
alter table public.appointments enable row level security;

-- Dashboard (anon key): read all rows
drop policy if exists "anon can read appointments" on public.appointments;
create policy "anon can read appointments"
on public.appointments for select
to anon
using (true);

-- n8n can use service_role (bypasses RLS) OR anon insert for simple demos:
drop policy if exists "anon can insert appointments" on public.appointments;
create policy "anon can insert appointments"
on public.appointments for insert
to anon
with check (true);

drop policy if exists "anon can update appointments" on public.appointments;
create policy "anon can update appointments"
on public.appointments for update
to anon
using (true)
with check (true);

-- Realtime: enable for live dashboard updates
-- In Supabase Dashboard → Database → Publications → supabase_realtime
-- make sure `appointments` is added, OR run:
alter publication supabase_realtime add table public.appointments;
