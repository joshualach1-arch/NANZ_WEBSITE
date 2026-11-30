create extension if not exists pgcrypto;
create table if not exists public.nanz_admin_accounts (
 id uuid primary key default gen_random_uuid(),
 username text not null unique,
 password_hash text not null,
 must_change_credentials boolean not null default true,
 created_at timestamptz not null default now(),
 updated_at timestamptz not null default now(),
 last_login_at timestamptz
);
alter table public.nanz_admin_accounts enable row level security;
revoke all on public.nanz_admin_accounts from public, anon, authenticated;
create table if not exists public.nanz_admin_sessions (
 id uuid primary key default gen_random_uuid(),
 account_id uuid not null references public.nanz_admin_accounts(id) on delete cascade,
 token_hash text not null unique,
 created_at timestamptz not null default now(),
 expires_at timestamptz not null,
 revoked_at timestamptz,
 last_seen_at timestamptz not null default now()
);
create index if not exists nanz_admin_sessions_active_idx on public.nanz_admin_sessions(token_hash,expires_at) where revoked_at is null;
alter table public.nanz_admin_sessions enable row level security;
revoke all on public.nanz_admin_sessions from public, anon, authenticated;
create or replace function public.nanz_admin_session_valid(p_hash text)
returns boolean language sql security definer set search_path=public as $$
 select exists(select 1 from public.nanz_admin_sessions where token_hash=p_hash and revoked_at is null and expires_at>now());
$$;
revoke all on function public.nanz_admin_session_valid(text) from public,anon,authenticated;
grant execute on function public.nanz_admin_session_valid(text) to service_role;
create or replace function public.staff_assert(p_passkey text)
returns void language plpgsql security definer set search_path=public as $$
begin
 if p_passkey is null or not public.nanz_admin_session_valid(encode(extensions.digest(convert_to(p_passkey, 'UTF8'::name), 'sha256'::text),'hex')) then
  raise exception 'staff_session_invalid';
 end if;
end; $$;
create or replace function public.staff_verify(p_passkey text)
returns boolean language sql security definer set search_path=public as $$
 select p_passkey is not null and public.nanz_admin_session_valid(encode(extensions.digest(convert_to(p_passkey, 'UTF8'::name), 'sha256'::text),'hex'));
$$;
create or replace function public.staff_discord_channel_list(p_passkey text)
returns table(id uuid,channel_id text,display_name text,category text,description text,display_order integer,is_public boolean,channel_url text)
language plpgsql security definer set search_path=public as $$
begin
 perform public.staff_assert(p_passkey);
 return query select c.id,c.channel_id,c.display_name,c.category,c.description,c.display_order,c.is_public,c.channel_url from public.nanz_discord_channels c order by c.category,c.display_order,c.display_name;
end; $$;
create or replace function public.staff_discord_rule_list(p_passkey text)
returns table(id uuid,title text,description text,category text,display_order integer,is_enabled boolean,is_placeholder boolean)
language plpgsql security definer set search_path=public as $$
begin
 perform public.staff_assert(p_passkey);
 return query select r.id,r.title,r.description,r.category,r.display_order,r.is_enabled,r.is_placeholder from public.nanz_discord_rules r order by r.display_order,r.title;
end; $$;
create or replace function public.staff_discord_announcement_list(p_passkey text)
returns table(id uuid,title text,body text,author_label text,pinned boolean,is_enabled boolean)
language plpgsql security definer set search_path=public as $$
begin
 perform public.staff_assert(p_passkey);
 return query select a.id,a.title,a.body,a.author_label,a.pinned,a.is_enabled from public.nanz_discord_announcements a order by a.pinned desc,a.created_at desc;
end; $$;
create or replace function public.staff_discord_delivery_overview(p_passkey text)
returns table(id uuid,reference_code text,roblox_username text,status text,created_at timestamptz,discord_delivery_status text,discord_delivery_error text,discord_delivery_attempts integer)
language plpgsql security definer set search_path=public as $$
begin
 perform public.staff_assert(p_passkey);
 return query select a.id,a.reference_code,a.roblox_username,a.status,a.created_at,a.discord_delivery_status,a.discord_delivery_error,a.discord_delivery_attempts from public.nanz_recruitment_applications a where a.discord_delivery_status in ('failed','pending') order by a.created_at desc limit 50;
end; $$;
create or replace function public.nanz_admin_bootstrap_account(p_username text,p_password text)
returns uuid language plpgsql security definer set search_path=public as $$
declare v_id uuid;
begin
 if exists(select 1 from public.nanz_admin_accounts) then raise exception 'already_bootstrapped'; end if;
 if p_username !~ '^[a-zA-Z0-9._-]{3,32}$' or length(p_password)<14 then raise exception 'invalid_credentials'; end if;
 insert into public.nanz_admin_accounts(username,password_hash,must_change_credentials) values(p_username,extensions.crypt(p_password,extensions.gen_salt('bf',12)),true) returning id into v_id;
 return v_id;
end; $$;
create or replace function public.nanz_admin_password_verify(p_account_id uuid,p_password text)
returns boolean language sql security definer set search_path=public as $fn$
 select exists(select 1 from public.nanz_admin_accounts where id=p_account_id and password_hash=extensions.crypt(p_password,password_hash));
$fn$;
revoke all on function public.nanz_admin_password_verify(uuid,text) from public,anon,authenticated;
grant execute on function public.nanz_admin_password_verify(uuid,text) to service_role;
create or replace function public.nanz_admin_update_credentials(p_account_id uuid,p_username text,p_password text)
returns void language plpgsql security definer set search_path=public as $$
begin
 if p_username !~ '^[a-zA-Z0-9._-]{3,32}$' or length(p_password)<14 or p_password !~ '[a-z]' or p_password !~ '[A-Z]' or p_password !~ '[0-9]' or p_password !~ '[^A-Za-z0-9]' then raise exception 'password_policy'; end if;
 update public.nanz_admin_accounts set username=p_username,password_hash=extensions.crypt(p_password,extensions.gen_salt('bf',12)),must_change_credentials=false,updated_at=now() where id=p_account_id;
 if not found then raise exception 'account_missing'; end if;
end; $$;
revoke all on function public.nanz_admin_bootstrap_account(text,text) from public,anon,authenticated;
revoke all on function public.nanz_admin_update_credentials(uuid,text,text) from public,anon,authenticated;
grant execute on function public.nanz_admin_bootstrap_account(text,text) to service_role;
grant execute on function public.nanz_admin_update_credentials(uuid,text,text) to service_role;
grant execute on function public.staff_verify(text) to anon,authenticated;
grant execute on function public.staff_discord_channel_list(text) to anon,authenticated;
grant execute on function public.staff_discord_rule_list(text) to anon,authenticated;
grant execute on function public.staff_discord_announcement_list(text) to anon,authenticated;
grant execute on function public.staff_discord_delivery_overview(text) to anon,authenticated;
