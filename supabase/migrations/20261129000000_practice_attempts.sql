create table public.practice_attempts (
  user_id uuid not null references auth.users (id) on delete cascade,
  id uuid not null,
  updated_at timestamptz not null,
  payload jsonb not null,
  primary key (user_id, id),
  constraint attempt_payload_is_object check (jsonb_typeof(payload) = 'object'),
  constraint attempt_payload_id_matches check ((payload ->> 'id')::uuid is not distinct from id)
);

create index practice_attempts_by_owner_and_time
  on public.practice_attempts (user_id, updated_at desc);

alter table public.practice_attempts enable row level security;

revoke all on public.practice_attempts from public, anon, authenticated;
grant select on public.practice_attempts to authenticated;

create policy "Read own practice attempts" on public.practice_attempts
  for select to authenticated
  using ((select auth.uid()) = user_id);

-- All app writes go through this RPC so overlapping requests cannot overwrite
-- a newer or completed attempt. Its owner may write only the authenticated
-- account's rows. Client roles have no direct insert/update permissions.
create function public.save_practice_attempt(
  expected_user_id uuid,
  attempt_data jsonb,
  attempt_updated_at timestamptz
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  owner_id uuid := auth.uid();
  attempt_id uuid := (attempt_data ->> 'id')::uuid;
  saved_payload jsonb;
begin
  if owner_id is null or owner_id is distinct from expected_user_id then
    raise exception 'This session cannot save for the requested account' using errcode = '42501';
  end if;

  if attempt_id is null
    or attempt_updated_at is null
    or jsonb_typeof(attempt_data) <> 'object'
    or pg_column_size(attempt_data) > 2000000 then
    raise exception 'Invalid practice attempt' using errcode = '22023';
  end if;

  insert into public.practice_attempts as existing (user_id, id, updated_at, payload)
  values (owner_id, attempt_id, attempt_updated_at, attempt_data)
  on conflict (user_id, id) do update
    set updated_at = excluded.updated_at,
        payload = excluded.payload
    where (existing.payload ->> 'endedAt') is null
      and ((excluded.payload ->> 'endedAt') is not null or existing.updated_at < excluded.updated_at)
  returning payload into saved_payload;

  if not found then
    select entry.payload into saved_payload
    from public.practice_attempts as entry
    where entry.user_id = owner_id and entry.id = attempt_id;
  end if;

  return saved_payload;
end;
$$;

revoke all on function public.save_practice_attempt(uuid, jsonb, timestamptz) from public, anon, authenticated;
grant execute on function public.save_practice_attempt(uuid, jsonb, timestamptz) to authenticated;
