create table public.vercel_dashboard(id integer primary key check(id=1),auth_digest text not null,rev integer not null default 0,data jsonb);
alter table public.vercel_dashboard enable row level security;
revoke all on public.vercel_dashboard from public,anon,authenticated;
grant select,update on public.vercel_dashboard to service_role;
alter table public.devices add column plan jsonb not null default '{}', add column revision bigint default -1, add column delivered jsonb not null default '{}';
create view public.due_alerts with (security_invoker=true) as
with slots as (select d.*,date_trunc('minute',(now() at time zone zone))-i*interval '1 minute' as slot from public.devices d cross join generate_series(0,4) i),
dates as (select *,to_char(slot,'YYYY-MM-DD') as daykey,to_char(slot,'HH24:MI') as hm,to_char(slot+interval '15 minutes','YYYY-MM-DD"T"HH24:MI') as upcoming from slots)
select endpoint,sub,delivered,daykey,kind,daykey||':'||kind as tag,coalesce(plan->'days'->daykey,'{}'::jsonb) as progress from dates cross join lateral (
select 'morning' as kind where hm=coalesce(plan->>'morning','07:00')
union all select 'pending' where hm=coalesce(plan->>'pending',alarm) and coalesce((plan->'days'->daykey->>'left')::int,1)>0
union all select 'evening' where hm=coalesce(plan->>'evening','21:00')
union all select 'event:'||upcoming where coalesce((plan->>'eventsOn')::boolean,true) and (plan->'events') ? upcoming
) reminders where not (delivered ? (daykey||':'||kind));
revoke all on public.due_alerts from public,anon,authenticated;
grant select on public.due_alerts to service_role;
