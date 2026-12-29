-- USAAIO Pocket: all tables, security rules and helper functions.
-- Every table has row level security. The app only ever uses the public key.

-- ---------- Tables ----------
create table public.profiles (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  username   text not null check (username ~ '^[A-Za-z0-9_]{3,20}$'),
  last_seq   bigint not null default 0,          -- number of the newest event, used for syncing
  created_at timestamptz not null default now()
);
create unique index profiles_username_key on public.profiles (lower(username));

-- Progress is a list of small events that never change. Merging two devices is a union by id.
create table public.events (
  user_id uuid   not null default auth.uid() references auth.users (id) on delete cascade,
  id      uuid   not null,
  seq     bigint not null default 0,             -- set by the server
  at      bigint not null,                       -- time on the device, in milliseconds
  day     date   not null,                       -- calendar date on the device
  kind    text   not null check (kind in ('answer', 'mark', 'set_start', 'set_finish', 'session', 'settings', 'reset')),
  p       jsonb  not null check (jsonb_typeof(p) = 'object' and pg_column_size(p) < 65536),
  primary key (user_id, id)
);
create index events_user_seq on public.events (user_id, seq);

-- Only a hash of the recovery code is stored. No one can read these tables with the public key.
create table public.recovery_codes (
  user_id    uuid primary key references auth.users (id) on delete cascade,
  hash       text not null check (hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);
create table public.recovery_attempts (
  name         text primary key,                 -- username typed, also when it does not exist
  wrong        int  not null default 0,
  first_at     timestamptz not null default now(),
  locked_until timestamptz
);

-- ---------- Row level security ----------
alter table public.profiles          enable row level security;
alter table public.events            enable row level security;
alter table public.recovery_codes    enable row level security;
alter table public.recovery_attempts enable row level security;

revoke all on public.profiles, public.events, public.recovery_codes, public.recovery_attempts from anon, authenticated;
grant select                 on public.profiles to authenticated;
grant select, insert, delete on public.events   to authenticated;
grant all on public.profiles, public.events, public.recovery_codes, public.recovery_attempts to service_role;

create policy "read own profile"  on public.profiles for select to authenticated using (user_id = (select auth.uid()));
create policy "read own events"   on public.events   for select to authenticated using (user_id = (select auth.uid()));
create policy "add own events"    on public.events   for insert to authenticated with check (user_id = (select auth.uid()));
create policy "delete own events" on public.events   for delete to authenticated using (user_id = (select auth.uid()));
-- recovery_codes and recovery_attempts have no policies on purpose: only the server function can use them.

-- ---------- Sign up ----------
-- The login address is made from the username. This makes the profile and refuses anything else.
create function public.on_user_created() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  name  text := split_part(new.email, '@', 1);
  shown text := new.raw_user_meta_data ->> 'username';
begin
  if new.email is null or split_part(new.email, '@', 2) <> 'users.usaaio-pocket.invalid' or name !~ '^[a-z0-9_]{3,20}$' then
    raise exception 'invalid username';
  end if;
  if shown is null or lower(shown) <> name then shown := name; end if;
  insert into public.profiles (user_id, username) values (new.id, shown);
  return new;
end $$;
create trigger usaaio_user_created after insert on auth.users for each row execute function public.on_user_created();

-- The internal address can never be changed, so no real email can ever be stored.
create function public.on_user_email() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email is distinct from old.email or coalesce(new.email_change, '') <> '' or coalesce(new.phone, '') <> '' then
    raise exception 'usernames cannot be changed';
  end if;
  return new;
end $$;
create trigger usaaio_user_email before update on auth.users for each row execute function public.on_user_email();

-- ---------- Sync order ----------
-- Numbers the events of one person 1, 2, 3 and so on. The row lock keeps the order right with several devices.
create function public.on_event_insert() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set last_seq = last_seq + 1 where user_id = new.user_id returning last_seq into new.seq;
  if new.seq is null then raise exception 'no profile'; end if;
  if new.seq > 200000 then raise exception 'too many events'; end if;
  return new;
end $$;
create trigger usaaio_event_insert before insert on public.events for each row execute function public.on_event_insert();

-- ---------- Recovery codes (server function only) ----------
-- Checks a code and swaps in the hash of a new one in a single step, so a code works once.
-- 5 wrong tries lock a username for 15 minutes. Unknown usernames behave the same.
create function public.redeem_recovery(p_name text, p_hash text, p_new text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  a   public.recovery_attempts;
  uid uuid;
begin
  delete from public.recovery_attempts where first_at < now() - interval '1 day' and (locked_until is null or locked_until < now());
  insert into public.recovery_attempts (name) values (p_name) on conflict (name) do nothing;
  select * into a from public.recovery_attempts where name = p_name for update;
  if a.locked_until > now() then
    return jsonb_build_object('status', 'locked', 'seconds', ceil(extract(epoch from a.locked_until - now())));
  end if;
  update public.recovery_codes c set hash = p_new, created_at = now()
    from public.profiles f
    where f.user_id = c.user_id and lower(f.username) = p_name and c.hash = p_hash
    returning c.user_id into uid;
  if uid is not null then
    delete from public.recovery_attempts where name = p_name;
    return jsonb_build_object('status', 'ok', 'user_id', uid);
  end if;
  if a.locked_until is not null or a.first_at < now() - interval '15 minutes' then a.wrong := 0; end if;
  update public.recovery_attempts set
    wrong = a.wrong + 1,
    first_at = case when a.wrong = 0 then now() else a.first_at end,
    locked_until = case when a.wrong + 1 >= 5 then now() + interval '15 minutes' end
    where name = p_name;
  if a.wrong + 1 >= 5 then return jsonb_build_object('status', 'locked', 'seconds', 900); end if;
  return jsonb_build_object('status', 'wrong', 'left', 4 - a.wrong);
end $$;

revoke all on function public.redeem_recovery(text, text, text) from public, anon, authenticated;
grant execute on function public.redeem_recovery(text, text, text) to service_role;
revoke all on function public.on_user_created(), public.on_user_email(), public.on_event_insert() from public, anon, authenticated;
