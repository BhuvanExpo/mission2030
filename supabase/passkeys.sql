create table public.owner_passkeys(id text primary key, pub text not null, counter bigint not null, created timestamptz default now());
create table public.used_challenges(id text primary key, created timestamptz default now());
alter table public.owner_passkeys enable row level security;
alter table public.used_challenges enable row level security;
revoke all on public.owner_passkeys,public.used_challenges from public,anon,authenticated;
grant select,insert,update,delete on public.owner_passkeys,public.used_challenges to service_role;
