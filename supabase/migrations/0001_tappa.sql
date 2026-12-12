-- Tappa: shared trip data for two phones.
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run.
-- Also turn on Authentication > Sign In / Providers > "Allow anonymous sign-ins".
--
-- Every row carries the client's updated_at (last write wins) and a
-- server_ts set by the database, which phones use to pull changes.

create table public.trips (
  id uuid primary key,
  name text not null,
  start_date text,
  invite_code text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  created_by uuid not null default auth.uid(),
  updated_at timestamptz not null,
  server_ts timestamptz not null default now()
);

create table public.trip_members (
  trip_id uuid not null references public.trips on delete cascade,
  user_id uuid not null default auth.uid(),
  person text not null check (person in ('erkin', 'ezgi')),
  joined_at timestamptz not null default now(),
  primary key (trip_id, user_id)
);

create table public.days (
  id uuid primary key,
  trip_id uuid not null references public.trips on delete cascade,
  idx int not null,
  city text not null,
  updated_at timestamptz not null,
  deleted boolean not null default false,
  server_ts timestamptz not null default now()
);

create table public.places (
  id uuid primary key,
  trip_id uuid not null references public.trips on delete cascade,
  name text not null,
  city text not null,
  day_id uuid,
  time text,
  sort double precision not null default 0,
  visited_by text,
  visited_at timestamptz,
  created_by text not null,
  created_at timestamptz not null,
  lat double precision,
  lng double precision,
  address text,
  google_place_id text,
  updated_at timestamptz not null,
  deleted boolean not null default false,
  server_ts timestamptz not null default now()
);

create table public.notes (
  id uuid primary key,
  trip_id uuid not null references public.trips on delete cascade,
  place_id uuid not null,
  by text not null,
  text text not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted boolean not null default false,
  server_ts timestamptz not null default now()
);

create table public.tickets (
  id uuid primary key,
  trip_id uuid not null references public.trips on delete cascade,
  kind text not null,
  title text not null,
  day_id uuid,
  place_id uuid,
  time text,
  origin text,
  destination text,
  arrive_time text,
  code text,
  seat text,
  extra text,
  note text,
  note_by text,
  used_by text,
  used_at timestamptz,
  created_by text not null,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted boolean not null default false,
  server_ts timestamptz not null default now()
);

create table public.ticket_files (
  id uuid primary key,
  trip_id uuid not null references public.trips on delete cascade,
  ticket_id uuid not null,
  name text not null,
  mime text not null,
  remote_path text,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted boolean not null default false,
  server_ts timestamptz not null default now()
);

create index on public.days (trip_id, server_ts);
create index on public.places (trip_id, server_ts);
create index on public.notes (trip_id, server_ts);
create index on public.tickets (trip_id, server_ts);
create index on public.ticket_files (trip_id, server_ts);

-- server_ts always comes from the server; an older write never overwrites a newer one.
create or replace function public.tappa_stamp() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.updated_at < old.updated_at then
    return null;
  end if;
  new.server_ts := now();
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['trips', 'days', 'places', 'notes', 'tickets', 'ticket_files'] loop
    execute format('create trigger stamp before insert or update on public.%I for each row execute function public.tappa_stamp()', t);
  end loop;
end $$;

-- Membership check used by every policy.
create or replace function public.is_trip_member(t uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from trip_members where trip_id = t and user_id = auth.uid());
$$;

alter table public.trips enable row level security;
alter table public.trip_members enable row level security;
alter table public.days enable row level security;
alter table public.places enable row level security;
alter table public.notes enable row level security;
alter table public.tickets enable row level security;
alter table public.ticket_files enable row level security;

create policy "members read trip" on public.trips for select using (public.is_trip_member(id));
create policy "members update trip" on public.trips for update using (public.is_trip_member(id)) with check (public.is_trip_member(id));
create policy "members see members" on public.trip_members for select using (public.is_trip_member(trip_id));

do $$
declare t text;
begin
  foreach t in array array['days', 'places', 'notes', 'tickets', 'ticket_files'] loop
    execute format('create policy "members read" on public.%I for select using (public.is_trip_member(trip_id))', t);
    execute format('create policy "members insert" on public.%I for insert with check (public.is_trip_member(trip_id))', t);
    execute format('create policy "members update" on public.%I for update using (public.is_trip_member(trip_id)) with check (public.is_trip_member(trip_id))', t);
  end loop;
end $$;

-- Share a trip that so far lived only on this phone. Returns the invite code.
create or replace function public.share_trip(p_id uuid, p_name text, p_start text, p_updated_at timestamptz, p_person text)
returns text language plpgsql security definer set search_path = public as $$
declare code text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  insert into trips (id, name, start_date, updated_at, created_by)
  values (p_id, p_name, p_start, p_updated_at, auth.uid())
  on conflict (id) do nothing;
  if not exists (select 1 from trips where id = p_id and created_by = auth.uid()) and not is_trip_member(p_id) then
    raise exception 'not allowed';
  end if;
  insert into trip_members (trip_id, user_id, person) values (p_id, auth.uid(), p_person)
  on conflict (trip_id, user_id) do update set person = excluded.person;
  select invite_code into code from trips where id = p_id;
  return code;
end $$;

-- Join with the six-letter code. Returns the trip.
create or replace function public.join_trip(p_code text, p_person text)
returns setof public.trips language plpgsql security definer set search_path = public as $$
declare t uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into t from trips where invite_code = upper(trim(p_code));
  if t is null then raise exception 'code not found'; end if;
  insert into trip_members (trip_id, user_id, person) values (t, auth.uid(), p_person)
  on conflict (trip_id, user_id) do update set person = excluded.person;
  return query select * from trips where id = t;
end $$;

revoke all on function public.share_trip(uuid, text, text, timestamptz, text) from public, anon;
revoke all on function public.join_trip(text, text) from public, anon;
grant execute on function public.share_trip(uuid, text, text, timestamptz, text) to authenticated;
grant execute on function public.join_trip(text, text) to authenticated;

-- Live updates between the two phones.
alter publication supabase_realtime add table public.trips, public.days, public.places, public.notes, public.tickets, public.ticket_files;

-- Ticket files: private bucket, one folder per trip.
insert into storage.buckets (id, name, public) values ('tickets', 'tickets', false) on conflict (id) do nothing;

create policy "trip members read files" on storage.objects for select
  using (bucket_id = 'tickets' and public.is_trip_member(((storage.foldername(name))[1])::uuid));
create policy "trip members upload files" on storage.objects for insert
  with check (bucket_id = 'tickets' and public.is_trip_member(((storage.foldername(name))[1])::uuid));
