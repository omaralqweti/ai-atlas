-- Additive migration. Existing auth users, tools and admin roles are read only here.
begin;
create schema if not exists atlas_private;
revoke all on schema atlas_private from public, anon, authenticated;

create table if not exists atlas_private.items (
  owner uuid not null references auth.users(id) on delete cascade,
  slot text not null check (slot in ('favorites','collections','prompts','comparisons','learning','preferences','activity')),
  value jsonb not null check (octet_length(value::text) <= 49152),
  revision bigint not null default 1,
  primary key(owner,slot)
);
create table if not exists atlas_private.reviews (
  id bigint generated always as identity primary key,
  owner uuid not null references auth.users(id) on delete cascade,
  tool text not null check (tool ~ '^[a-z0-9][a-z0-9-]{0,90}$'),
  stars smallint not null check (stars between 1 and 5),
  ease smallint not null check (ease between 1 and 5),
  value_score smallint not null check (value_score between 1 and 5),
  arabic smallint check (arabic between 1 and 5),
  body text not null check (length(trim(body)) between 10 and 1200),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  updated_at timestamptz not null default now(), unique(owner,tool)
);
create index if not exists atlas_reviews_lookup on atlas_private.reviews(tool,status,updated_at desc);
create table if not exists atlas_private.requests (
  id bigint generated always as identity primary key,
  owner uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('tool','report','feature')),
  title text not null check (length(trim(title)) between 2 and 120),
  url text not null default '' check (length(url)<=512 and (url='' or url ~ '^https://')),
  body text not null check (length(trim(body)) between 5 and 1500),
  status text not null default 'pending' check(status in ('pending','approved','rejected')),
  created_at timestamptz not null default now(), unique(owner,kind,title,url)
);
create table if not exists atlas_private.votes (
  owner uuid not null references auth.users(id) on delete cascade,
  duel text not null check (duel in ('summaries-en-1','summaries-ar-1')),
  choice text not null check (choice in ('frequency','position','tie')),
  primary key(owner,duel)
);
create table if not exists atlas_private.quotas (
  owner uuid not null references auth.users(id) on delete cascade,
  bucket text not null,
  window_start timestamptz not null,
  hits integer not null,
  primary key(owner,bucket)
);
create table if not exists atlas_private.metrics (
  day date not null, event text not null, total integer not null default 1, primary key(day,event)
);
alter table atlas_private.items enable row level security;
alter table atlas_private.reviews enable row level security;
alter table atlas_private.requests enable row level security;
alter table atlas_private.votes enable row level security;
alter table atlas_private.quotas enable row level security;
alter table atlas_private.metrics enable row level security;
revoke all on all tables in schema atlas_private from public,anon,authenticated;

create or replace function atlas_private.limit_write(bucket_name text, maximum integer)
returns uuid language plpgsql security definer set search_path='' as $$
declare who uuid := auth.uid(); ticks integer;
begin
  if who is null or not exists(select 1 from auth.users u where u.id=who and u.email_confirmed_at is not null) then
    raise exception 'confirmed_account_required';
  end if;
  insert into atlas_private.quotas as q(owner,bucket,window_start,hits) values(who,bucket_name,date_trunc('hour',now()),1)
  on conflict(owner,bucket) do update set hits=case when q.window_start=excluded.window_start then q.hits+1 else 1 end,
  window_start=excluded.window_start returning hits into ticks;
  if ticks>maximum then raise exception 'hourly_limit'; end if;
  return who;
end $$;

create or replace function public.atlas_state_read() returns jsonb
language sql stable security definer set search_path='' as $$
select coalesce(jsonb_object_agg(slot,jsonb_build_object('value',value,'revision',revision)),'{}'::jsonb)
from atlas_private.items where owner=auth.uid()
$$;
create or replace function public.atlas_state_write(p_slot text,p_value jsonb,p_revision bigint) returns bigint
language plpgsql security definer set search_path='' as $$
declare who uuid:=atlas_private.limit_write('sync',240); version bigint;
begin
  if p_revision=0 then
    insert into atlas_private.items(owner,slot,value) values(who,p_slot,p_value)
    on conflict do nothing returning revision into version;
  else
    update atlas_private.items set value=p_value, revision=revision+1 where owner=who and slot=p_slot and revision=p_revision returning revision into version;
  end if;
  if version is null then raise exception 'version_conflict'; end if;
  return version;
end $$;

create or replace function public.atlas_review_save(p_tool text,p_stars integer,p_ease integer,p_value integer,p_arabic integer,p_body text)
returns void language plpgsql security definer set search_path='' as $$
declare who uuid:=atlas_private.limit_write('review',6);
begin
  if not exists(select 1 from public.tools where id::text=p_tool) then raise exception 'unknown_tool'; end if;
  insert into atlas_private.reviews(owner,tool,stars,ease,value_score,arabic,body) values(who,p_tool,p_stars,p_ease,p_value,p_arabic,trim(p_body))
  on conflict(owner,tool) do update set stars=excluded.stars,ease=excluded.ease,value_score=excluded.value_score,arabic=excluded.arabic,body=excluded.body,status='pending',updated_at=now();
end $$;
create or replace function public.atlas_reviews(p_tool text) returns jsonb
language sql stable security definer set search_path='' as $$
select jsonb_build_object('count',count(*),'average',round(avg(stars),1),'latest',
  (select coalesce(jsonb_agg(to_jsonb(v) order by v.updated_at desc),'[]'::jsonb) from
   (select id,stars,ease,value_score,arabic,body,updated_at from atlas_private.reviews where tool=p_tool and status='approved' order by updated_at desc limit 20) v))
from atlas_private.reviews where tool=p_tool and status='approved'
$$;
create or replace function public.atlas_request(p_kind text,p_title text,p_url text,p_body text) returns void
language plpgsql security definer set search_path='' as $$
declare who uuid:=atlas_private.limit_write('request',5);
begin
  insert into atlas_private.requests(owner,kind,title,url,body) values(who,p_kind,trim(p_title),trim(p_url),trim(p_body));
end $$;
create or replace function public.atlas_vote(p_duel text,p_choice text) returns void
language plpgsql security definer set search_path='' as $$
declare who uuid:=atlas_private.limit_write('vote',12);
begin
  insert into atlas_private.votes(owner,duel,choice) values(who,p_duel,p_choice)
  on conflict(owner,duel) do update set choice=excluded.choice;
end $$;
create or replace function public.atlas_votes(p_duel text) returns jsonb
language sql stable security definer set search_path='' as $$
select coalesce(jsonb_object_agg(choice,total),'{}'::jsonb) from
  (select choice,count(*) total from atlas_private.votes where duel=p_duel group by choice) v
$$;
create or replace function public.atlas_metric(p_event text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if p_event not in ('visit','search','empty','details','compare','advisor','mobile','desktop') then raise exception 'unknown_event'; end if;
  perform atlas_private.limit_write('metric',16);
  insert into atlas_private.metrics as m(day,event) values(current_date,p_event) on conflict(day,event) do update set total=m.total+1;
end $$;
create or replace function public.atlas_moderation() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  if not exists(select 1 from public.admins where user_id=auth.uid()) then raise exception 'admin_required'; end if;
  return jsonb_build_object(
    'reviews',(select coalesce(jsonb_agg(to_jsonb(v)),'[]'::jsonb) from (select id,tool,stars,body from atlas_private.reviews where status='pending' order by updated_at limit 50)v),
    'requests',(select coalesce(jsonb_agg(to_jsonb(v)),'[]'::jsonb) from (select id,kind,title,url,body from atlas_private.requests where status='pending' order by created_at limit 50)v),
    'metrics',(select coalesce(jsonb_object_agg(event,total),'{}'::jsonb) from (select event,sum(total) total from atlas_private.metrics where day>=current_date-29 group by event)v),
    'db_bytes',pg_database_size(current_database()));
end $$;
create or replace function public.atlas_moderate(p_kind text,p_id bigint,p_status text) returns void
language plpgsql security definer set search_path='' as $$
begin
  if not exists(select 1 from public.admins where user_id=auth.uid()) then raise exception 'admin_required'; end if;
  if p_status not in ('approved','rejected') then raise exception 'unknown_status'; end if;
  if p_kind='reviews' then update atlas_private.reviews set status=p_status where id=p_id and status='pending';
  elsif p_kind='requests' then update atlas_private.requests set status=p_status where id=p_id and status='pending';
  else raise exception 'unknown_queue'; end if;
  if not found then raise exception 'already_reviewed'; end if;
end $$;
create or replace function public.atlas_my_contributions() returns jsonb
language sql stable security definer set search_path='' as $$
select jsonb_build_object(
  'reviews',(select coalesce(jsonb_agg(to_jsonb(r)-'owner'),'[]') from atlas_private.reviews r where owner=auth.uid()),
  'requests',(select coalesce(jsonb_agg(to_jsonb(r)-'owner'),'[]') from atlas_private.requests r where owner=auth.uid()),
  'votes',(select coalesce(jsonb_agg(to_jsonb(v)-'owner'),'[]') from atlas_private.votes v where owner=auth.uid()))
$$;
revoke all on function atlas_private.limit_write(text,integer) from public,anon,authenticated;
do $$
declare signature text;
begin
  foreach signature in array array['atlas_state_read()','atlas_state_write(text,jsonb,bigint)','atlas_review_save(text,integer,integer,integer,integer,text)','atlas_request(text,text,text,text)','atlas_vote(text,text)','atlas_metric(text)','atlas_moderation()','atlas_moderate(text,bigint,text)','atlas_my_contributions()','atlas_reviews(text)','atlas_votes(text)']
  loop
    execute format('revoke all on function public.%s from public,anon,authenticated',signature);
    execute format('grant execute on function public.%s to authenticated',signature);
  end loop;
end $$;
grant execute on function public.atlas_reviews(text), public.atlas_votes(text) to anon;
notify pgrst, 'reload schema';
commit;
