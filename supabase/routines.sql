create table public.mission_snapshots (
 day date primary key,
 saved_at timestamptz not null default now(),
 revision bigint not null,
 payload jsonb not null
);
alter table public.mission_snapshots enable row level security;
revoke all on public.mission_snapshots from public,anon,authenticated;
grant select on public.mission_snapshots to service_role;
create schema if not exists mission_private;
revoke all on schema mission_private from public,anon,authenticated;
create function mission_private.snapshot() returns void
language plpgsql security invoker set search_path='' as $$
declare d date := (now() at time zone 'Asia/Kolkata')::date;
begin
 insert into public.mission_snapshots(day,revision,payload)
 select d,rev,data from public.vercel_dashboard where id=1 and data is not null
 on conflict(day) do update set revision=excluded.revision,payload=excluded.payload,saved_at=now();
 delete from public.mission_snapshots where day<d-29;
end $$;
revoke execute on function mission_private.snapshot() from public,anon,authenticated;
select mission_private.snapshot();
select cron.schedule('mission-nightly-snapshot','25 18 * * *','select mission_private.snapshot()');
create view public.mission_alerts with(security_invoker=true) as
with clock as (
 select to_char(now() at time zone 'Asia/Kolkata','YYYY-MM-DD') daykey,
 (now() at time zone 'Asia/Kolkata')::time between time '21:00' and time '21:04:59.999999' as due
), missing as (
 select d.endpoint,d.sub,d.delivered,c.daykey
 from public.devices d cross join clock c cross join public.vercel_dashboard v
 where d.owner_id='vercel-owner' and c.due and v.id=1
 and coalesce(v.data#>>'{alerts,planningOn}','true')='true'
 and jsonb_array_length(case when jsonb_typeof(v.data->'days'->c.daykey->'tomorrow')='array'
 then v.data->'days'->c.daykey->'tomorrow' else '[]'::jsonb end)<>3
)
select a.*,m.endpoint is not null and a.kind='evening' as planning
from public.due_alerts a left join missing m on m.endpoint=a.endpoint
union all
select m.endpoint,m.sub,m.delivered,m.daykey,'planning',m.daykey||':planning','{}'::jsonb,true
from missing m where not (m.delivered ? (m.daykey||':planning'))
 and not exists(select from public.due_alerts a where a.endpoint=m.endpoint and a.kind='evening');
revoke all on public.mission_alerts from public,anon,authenticated;
grant select on public.mission_alerts to service_role;
