-- Run this once in your Supabase SQL Editor for permanent cloud sync & live Co-Study Rooms

create table if not exists studybuddy_profiles (
  user_id text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists studybuddy_rooms (
  room_code text primary key,
  state jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table studybuddy_profiles enable row level security;
alter table studybuddy_rooms enable row level security;

create policy "Allow anon profile access" on studybuddy_profiles
  for all using (true) with check (true);

create policy "Allow anon room access" on studybuddy_rooms
  for all using (true) with check (true);
