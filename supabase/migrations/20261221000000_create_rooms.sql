create table public.rooms (
  code text primary key
    constraint rooms_code_format check (code ~ '^TAMBOLA-[0-9]{4}$'),
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.rooms enable row level security;

create policy "Anyone can read rooms"
  on public.rooms
  for select
  to anon, authenticated
  using (true);

create policy "Anyone can create rooms"
  on public.rooms
  for insert
  to anon, authenticated
  with check (true);

create policy "Anyone can update rooms"
  on public.rooms
  for update
  to anon, authenticated
  using (true)
  with check (true);

alter publication supabase_realtime add table public.rooms;
