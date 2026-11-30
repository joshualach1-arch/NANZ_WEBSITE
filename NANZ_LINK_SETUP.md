# NANZ LINK setup

This feature is intentionally isolated behind `/verify`. Do not remove Bloxlink or existing Discord roles until the new flow has been tested with a small staff cohort.

## 1. Discord OAuth provider in Supabase

1. Open Supabase Dashboard → Authentication → Providers → Discord.
2. Enable Discord and enter the Discord OAuth application's Client ID and Client Secret.
3. Set the Discord OAuth redirect URI at the Discord Developer Portal to:
   `https://<SUPABASE_PROJECT_REF>.supabase.co/auth/v1/callback`
4. Use only the `identify` scope for this flow.
5. In Supabase Authentication → URL Configuration, allow:
   - `https://nanz-clan.com/verify`
   - `https://www.nanz-clan.com/verify` (only if the www host is used)
   - Your local development verify URL if testing locally.

The Discord provider is only used to establish the Discord identity. The browser does not receive a Discord bot token.

## 2. Roblox OAuth application

Create an OAuth application in the Roblox Creator Dashboard:
- Name: `NANZ LINK`
- Scopes: `openid`, `profile`
- Authorization code flow with PKCE (S256)
- Redirect URI (must match exactly):
  `https://<SUPABASE_PROJECT_REF>.supabase.co/functions/v1/nanz-identity/callback`

The implementation requests only `openid profile`. It does not request inventory, friends, group management, Robux, or account-write permissions.

## 3. Supabase migration

Apply:
`supabase/migrations/20261130190000_nanz_link_identity.sql`

It creates:
- `nanz_identity_sessions`: short-lived OAuth state and PKCE session; closed to browser roles.
- `nanz_identity_links`: canonical Discord ↔ Roblox identity link; closed to browser roles.
- `nanz_identity_audit`: verification and sync events; closed to browser roles.
- `staff_nanz_identity_list`: passkey-protected read for the existing Staff Admin panel.

The existing `nanz_player_connections` table is preserved. A successful OAuth link is mirrored into it only if there is no conflicting manual connection.

## 4. Edge Function secrets

In Supabase Dashboard → Edge Functions → Secrets, set:

- `ROBLOX_CLIENT_ID`
- `ROBLOX_CLIENT_SECRET`
- `ROBLOX_REDIRECT_URI=https://<SUPABASE_PROJECT_REF>.supabase.co/functions/v1/nanz-identity/callback`
- `NANZ_DISCORD_BOT_TOKEN` (use the dedicated **NANZ VERIFY** bot token; this secret name is retained by the Edge Function)
- `NANZ_DISCORD_GUILD_ID` (official NANZ | CLAN BATTLES guild ID)
- `NANZ_LINK_VERIFIED_ROLE_ID` (new role ID)

Do not add any of these secrets to Vite environment variables or commit them to GitHub. The Discord bot token must remain in Supabase Edge Function Secrets.

Deploy the `nanz-identity` Edge Function after adding secrets.

## 5. Discord configuration

Create the role `NANZ LINK VERIFIED` in the NANZ Discord server. Do not delete the old Verified roles yet.

The **NANZ VERIFY** bot role must be above `NANZ LINK VERIFIED` and have:
- Manage Roles
- Manage Nicknames
- View Channels (for its other normal functions)

The user must already be a member of the official NANZ Discord server. The flow checks membership and does not silently add people to the server.

## 6. User flow

1. User opens `https://nanz-clan.com/verify`.
2. User signs in through Discord (Supabase Auth, `identify` only).
3. User clicks Verify with Roblox and authorizes `openid profile` at Roblox.
4. Roblox returns to the Supabase Edge Function callback. The function verifies the one-time state and PKCE exchange, then retrieves the Roblox profile from `/oauth/v1/userinfo`.
5. User sees the NANZ server confirmation card and confirms.
6. The Edge Function validates existing Discord server membership, stores the unique identity, mirrors the verified connection, assigns `NANZ LINK VERIFIED`, and changes the server nickname to `DisplayName (@Username)`.
7. The Staff Admin panel shows the verified link and role/nickname sync state.

## 7. Pre-production test checklist

Use a test Discord account and Roblox account first.

- Discord authorization succeeds and returns to `/verify?step=roblox`.
- Roblox authorization succeeds and returns to the confirmation card.
- Cancelled Roblox authorization does not create an identity link.
- Expired/replayed OAuth state is rejected.
- The same Roblox User ID cannot be linked to a second Discord account.
- The same Discord ID cannot be linked to a second Roblox account.
- A Discord user not in the NANZ server receives `join_nanz_discord_first`.
- Successful confirmation adds the role without removing other roles.
- Nickname is formatted as `DisplayName (@Username)`.
- If Discord blocks nickname editing (e.g. server owner/hierarchy), role assignment remains successful and the admin panel shows nickname sync as pending/failed.
- Staff Admin lists the identity.
- Existing manual player connections that conflict are not overwritten.
- Test on mobile and desktop.

## 8. Rollout and Bloxlink retirement

Do not remove or rename old verification roles as part of this deployment. First test NANZ LINK with staff, then migrate existing members deliberately. Only after the new flow is reliable should Bloxlink nickname/role management be disabled and legacy roles be cleaned up.
