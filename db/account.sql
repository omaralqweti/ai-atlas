-- Run after community.sql. Creates private space guard and self-service closure.
begin;
create table if not exists atlas_private.space_sample (
  singleton boolean primary key default true check(singleton),
  sampled_at timestamptz not null, bytes bigint not null
);
alter table atlas_private.space_sample enable row level security;
revoke all on atlas_private.space_sample from public,anon,authenticated;
create or replace function atlas_private.guard_space() returns trigger
language plpgsql security definer set search_path='' as $$
declare sample atlas_private.space_sample;
begin
  select * into sample from atlas_private.space_sample where singleton;
  if sample.sampled_at is null or sample.sampled_at < now()-interval '2 minutes' then
    insert into atlas_private.space_sample values(true,now(),pg_database_size(current_database()))
      on conflict(singleton) do update set sampled_at=excluded.sampled_at,bytes=excluded.bytes
      returning * into sample;
  end if;
  if sample.bytes >= 450000000 then raise exception 'community_storage_limit'; end if;
  return new;
end $$;
revoke all on function atlas_private.guard_space() from public,anon,authenticated;
create or replace trigger atlas_community_space before insert or update on atlas_private.quotas
for each row execute function atlas_private.guard_space();

create or replace function public.atlas_close_own_account() returns void
language plpgsql security definer set search_path='' as $$
declare who uuid:=auth.uid(); recent boolean;
begin
  if who is null then raise exception 'auth_required'; end if;
  if exists(select 1 from public.admins where user_id=who) then raise exception 'admin_account'; end if;
  select exists(select 1 from jsonb_array_elements(coalesce(auth.jwt()->'amr','[]'::jsonb)) as a
    where a->>'method'='password' and (a->>'timestamp')::bigint
    between extract(epoch from now())::bigint-300 and extract(epoch from now())::bigint+5) into recent;
  if not recent then raise exception 'fresh_password_required'; end if;
  delete from auth.users where id=who;
  if not found then raise exception 'account_not_found'; end if;
end $$;
revoke all on function public.atlas_close_own_account() from public,anon,authenticated;
grant execute on function public.atlas_close_own_account() to authenticated;
notify pgrst, 'reload schema';
commit;
