create table public.ruang_periksa_ai_quota (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null,
  endpoint text not null check (endpoint in ('patient', 'transcribe')),
  claims smallint not null check (claims between 1 and 60),
  primary key (user_id, usage_date, endpoint)
);

alter table public.ruang_periksa_ai_quota enable row level security;
revoke all on public.ruang_periksa_ai_quota from public, anon, authenticated, service_role;

-- Called solely by the server after verifying the user's Supabase Auth token
-- and account allowlist. Claim before invoking a billed provider. An atomic
-- upsert prevents concurrent function invocations from overspending a quota.
create function public.claim_ruang_periksa_ai_quota(p_user_id uuid, p_endpoint text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  allowed_claims smallint;
  claimed smallint;
begin
  if p_user_id is null then
    raise exception 'User ID is required' using errcode = '22023';
  end if;

  allowed_claims := case p_endpoint
    when 'patient' then 60
    when 'transcribe' then 30
  end;
  if allowed_claims is null then
    raise exception 'Unsupported AI endpoint' using errcode = '22023';
  end if;

  insert into public.ruang_periksa_ai_quota as daily_usage
    (user_id, usage_date, endpoint, claims)
  values (p_user_id, timezone('utc', statement_timestamp())::date, p_endpoint, 1)
  on conflict (user_id, usage_date, endpoint) do update
    set claims = daily_usage.claims + 1
    where daily_usage.claims < allowed_claims
  returning claims into claimed;

  return claimed is not null;
end;
$$;

revoke all on function public.claim_ruang_periksa_ai_quota(uuid, text)
  from public, anon, authenticated;
grant execute on function public.claim_ruang_periksa_ai_quota(uuid, text)
  to service_role;
