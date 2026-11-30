-- NANZ LINK: verified Discord ↔ Roblox identity links.
-- This migration deliberately keeps the legacy staff-managed player connections table.
-- Only the OAuth-backed identity flow may create rows in nanz_identity_links.

create table if not exists public.nanz_identity_sessions (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  discord_user_id text not null check (discord_user_id ~ '^[0-9]{17,20}$'),
  discord_username text,
  state_hash text not null unique,
  code_verifier text not null,
  roblox_user_id bigint,
  roblox_username text,
  roblox_display_name text,
  roblox_avatar_url text,
  expires_at timestamptz not null,
  callback_completed_at timestamptz,
  confirmed_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists nanz_identity_sessions_user_idx
  on public.nanz_identity_sessions(auth_user_id, created_at desc);

create table if not exists public.nanz_identity_links (
  id uuid primary key default gen_random_uuid(),
  auth_user_id uuid not null references auth.users(id) on delete cascade,
  discord_user_id text not null unique check (discord_user_id ~ '^[0-9]{17,20}$'),
  discord_username text,
  roblox_user_id bigint not null unique check (roblox_user_id > 0),
  roblox_username text not null,
  roblox_display_name text not null,
  roblox_avatar_url text,
  identity_status text not null default 'verified'
    check (identity_status in ('verified','revoked','sync_failed')),
  discord_role_synced boolean not null default false,
  discord_nickname_synced boolean not null default false,
  last_sync_error text,
  linked_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists nanz_identity_links_auth_user_idx
  on public.nanz_identity_links(auth_user_id);

create table if not exists public.nanz_identity_audit (
  id uuid primary key default gen_random_uuid(),
  identity_link_id uuid references public.nanz_identity_links(id) on delete set null,
  auth_user_id uuid,
  discord_user_id text,
  roblox_user_id bigint,
  event_type text not null,
  detail jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.nanz_identity_sessions enable row level security;
alter table public.nanz_identity_links enable row level security;
alter table public.nanz_identity_audit enable row level security;
revoke all on public.nanz_identity_sessions from public, anon, authenticated;
revoke all on public.nanz_identity_links from public, anon, authenticated;
revoke all on public.nanz_identity_audit from public, anon, authenticated;
grant all on public.nanz_identity_sessions to service_role;
grant all on public.nanz_identity_links to service_role;
grant all on public.nanz_identity_audit to service_role;

create or replace function public.staff_nanz_identity_list(p_passkey text)
returns table (
  id uuid,
  discord_user_id text,
  discord_username text,
  roblox_user_id bigint,
  roblox_username text,
  roblox_display_name text,
  roblox_avatar_url text,
  identity_status text,
  discord_role_synced boolean,
  discord_nickname_synced boolean,
  last_sync_error text,
  linked_at timestamptz,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.staff_verify(p_passkey) then
    raise exception 'staff_key_invalid';
  end if;
  return query
    select l.id, l.discord_user_id, l.discord_username, l.roblox_user_id,
           l.roblox_username, l.roblox_display_name, l.roblox_avatar_url,
           l.identity_status, l.discord_role_synced, l.discord_nickname_synced,
           l.last_sync_error, l.linked_at, l.updated_at
    from public.nanz_identity_links l
    order by l.updated_at desc;
end;
$$;

revoke execute on function public.staff_nanz_identity_list(text) from public, anon, authenticated;
grant execute on function public.staff_nanz_identity_list(text) to authenticated, service_role;
