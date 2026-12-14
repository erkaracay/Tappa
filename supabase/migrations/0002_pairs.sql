-- Tappa: pair the two phones once, then every trip is shared.
-- Run once in Supabase after 0001: Dashboard > SQL Editor > New query > paste > Run.
--
-- A pair is two people (two anonymous users). Every trip that either of them
-- puts on the server gets the pair's id, and both become trip members. The
-- per-trip tables and their policies stay as they are: trip_members is still
-- what grants access.

create table public.pairs (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  created_at timestamptz not null default now()
);

create table public.pair_members (
  pair_id uuid not null references public.pairs on delete cascade,
  user_id uuid not null unique default auth.uid(),
  person text not null check (person in ('erkin', 'ezgi')),
  joined_at timestamptz not null default now(),
  primary key (pair_id, user_id)
);

alter table public.trips add column pair_id uuid references public.pairs on delete set null;
create index on public.trips (pair_id);

alter table public.pairs enable row level security;
alter table public.pair_members enable row level security;

create or replace function public.my_pair_id() returns uuid
language sql stable security definer set search_path = public as $$
  select pair_id from pair_members where user_id = auth.uid();
$$;

create policy "pair members read pair" on public.pairs for select using (id = public.my_pair_id());
create policy "pair members see each other" on public.pair_members for select using (pair_id = public.my_pair_id());

-- Give every trip of the pair's people to the pair, and make both people members.
create or replace function public.tappa_link_pair(p uuid) returns void
language plpgsql security definer set search_path = public as $$
begin
  update trips t set pair_id = p
  where t.pair_id is null
    and exists (select 1 from trip_members m join pair_members pm on pm.user_id = m.user_id
                where m.trip_id = t.id and pm.pair_id = p);
  insert into trip_members (trip_id, user_id, person)
  select t.id, pm.user_id, pm.person from trips t join pair_members pm on pm.pair_id = t.pair_id
  where t.pair_id = p
  on conflict (trip_id, user_id) do nothing;
end $$;

revoke all on function public.tappa_link_pair(uuid) from public, anon, authenticated;

-- The caller's pair code; makes the pair on first call. Anyone who already
-- shares a trip with the caller and has no pair yet joins it right away, so
-- two phones that shared a trip the old way need no new code.
create or replace function public.pair_code(p_person text)
returns text language plpgsql security definer set search_path = public as $$
declare p uuid; c text;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  p := my_pair_id();
  if p is null then
    insert into pairs default values returning id into p;
    insert into pair_members (pair_id, user_id, person) values (p, auth.uid(), p_person);
    insert into pair_members (pair_id, user_id, person)
    select distinct on (o.user_id) p, o.user_id, o.person
    from trip_members mine join trip_members o on o.trip_id = mine.trip_id and o.user_id <> mine.user_id
    where mine.user_id = auth.uid()
      and not exists (select 1 from pair_members x where x.user_id = o.user_id)
    on conflict do nothing;
  else
    update pair_members set person = p_person where user_id = auth.uid();
  end if;
  perform tappa_link_pair(p);
  select code into c from pairs where id = p;
  return c;
end $$;

-- Join the other phone's pair with its six-letter code. Returns the code.
-- 'code not found' means it may be an old per-trip code (see join_trip).
create or replace function public.join_pair(p_code text, p_person text)
returns text language plpgsql security definer set search_path = public as $$
declare p uuid; old uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into p from pairs where code = upper(trim(p_code));
  if p is null then raise exception 'code not found'; end if;
  old := my_pair_id();
  if old is not null and old <> p then
    delete from pair_members where user_id = auth.uid();
    -- A pair left with nobody else: its trips come along to the new pair.
    if not exists (select 1 from pair_members where pair_id = old) then
      update trips set pair_id = p where pair_id = old;
      delete from pairs where id = old;
    end if;
  end if;
  insert into pair_members (pair_id, user_id, person) values (p, auth.uid(), p_person)
  on conflict (user_id) do update set pair_id = excluded.pair_id, person = excluded.person;
  perform tappa_link_pair(p);
  return upper(trim(p_code));
end $$;

-- This phone's pair code, if another phone paired it. Null if none.
create or replace function public.my_pair()
returns text language sql stable security definer set search_path = public as $$
  select code from pairs where id = my_pair_id();
$$;

-- Sharing a trip now also hands it to the caller's pair.
create or replace function public.share_trip(p_id uuid, p_name text, p_start text, p_updated_at timestamptz, p_person text)
returns text language plpgsql security definer set search_path = public as $$
declare code text; p uuid;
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
  p := my_pair_id();
  if p is not null then perform tappa_link_pair(p); end if;
  select invite_code into code from trips where id = p_id;
  return code;
end $$;

-- An old per-trip code still works. If that trip belongs to a pair, the
-- joiner joins the pair too (unless already in one) and gets all its trips.
create or replace function public.join_trip(p_code text, p_person text)
returns setof public.trips language plpgsql security definer set search_path = public as $$
declare t uuid; p uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id, pair_id into t, p from trips where invite_code = upper(trim(p_code));
  if t is null then raise exception 'code not found'; end if;
  insert into trip_members (trip_id, user_id, person) values (t, auth.uid(), p_person)
  on conflict (trip_id, user_id) do update set person = excluded.person;
  if p is not null and my_pair_id() is null then
    insert into pair_members (pair_id, user_id, person) values (p, auth.uid(), p_person);
    perform tappa_link_pair(p);
  end if;
  return query select * from trips where id = t;
end $$;

revoke all on function public.my_pair_id() from public, anon;
revoke all on function public.pair_code(text) from public, anon;
revoke all on function public.join_pair(text, text) from public, anon;
revoke all on function public.my_pair() from public, anon;
grant execute on function public.my_pair_id() to authenticated;
grant execute on function public.pair_code(text) to authenticated;
grant execute on function public.join_pair(text, text) to authenticated;
grant execute on function public.my_pair() to authenticated;

-- A new trip from the other phone shows up live: phones listen for their own
-- membership rows.
alter publication supabase_realtime add table public.trip_members;
