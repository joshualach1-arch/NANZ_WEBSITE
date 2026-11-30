alter table public.nanz_identity_sessions
  add column if not exists discord_display_name text,
  add column if not exists discord_avatar_url text;

alter table public.nanz_identity_links
  add column if not exists discord_display_name text,
  add column if not exists discord_avatar_url text;
