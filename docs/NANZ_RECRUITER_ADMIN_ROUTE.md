# NANZ Recruiter Administration

The dedicated Recruitment Admin Dashboard is available at:

`https://nanz-clan.com/training/admin`

## Sign-in and role verification

The page starts a Discord OAuth sign-in using the scopes `identify guilds.members.read`. On the OAuth callback, the browser sends its Supabase session JWT and Discord provider access token to the `nanz-admin-auth` Edge Function.

The Edge Function:
1. Verifies the Supabase JWT and extracts the Discord identity from the Discord Auth identity record.
2. Calls Discord `/users/@me` and confirms the returned Discord ID matches the Supabase identity.
3. Reads the configured NANZ guild ID and Owner/Senior Recruiter role IDs from `nanz_discord_config.role_mapping`.
4. Calls Discord's current guild-member endpoint and checks the live role IDs on that member.
5. Creates/refreshes a server-side admin session only when the member holds the configured Owner or Senior Recruiter role.
6. Re-checks the Discord identity and current role on every subsequent admin request.

The browser never decides its own access role. It receives no Supabase service-role key. Removing the user's role in Discord causes subsequent API calls to fail authorization.

## First-time role configuration

The current connected Supabase project already has the NANZ guild ID configured, but the role mapping was empty at implementation time. The role IDs must be filled once by an Owner using the existing legacy Owner Admin area:

- Open `/#admin` and sign in with the existing Owner admin account.
- In **Discord Role Verification**, paste the NANZ Owner role ID and Senior Recruiter role ID.
- Save both IDs. They are stored in `nanz_discord_config.role_mapping` as `owner_role_id` and `senior_recruiter_role_id`.
- Return to `/training/admin` and click **Retry role verification**. Keep the Admin page open in another tab to avoid restarting the OAuth flow.

To copy an ID, enable Developer Mode in Discord, open Server Settings → Roles, right-click the role and choose Copy Role ID. The backend validates both values as Discord snowflake IDs and rejects identical IDs.

## OAuth redirect allowlist

Add `https://nanz-clan.com/training/admin` to the Supabase Auth URL Configuration → Redirect URLs if the project does not already allow that path. The page uses that exact redirect URL so the OAuth callback returns to the dedicated Admin route.

## Admin dashboard

After authorization the page displays the existing Supabase-backed Recruiter Academy Overview and the Final Examination Review queue. Owner and Senior Recruiter can inspect and approve/reject Final Exams; the broader staff-management controls remain Owner-only in the existing `/#admin` area.


## Root application routing

The root entrypoint `src/main.tsx` now matches `/training/admin` before the general `/training/*` Academy route. This ensures the Admin portal component is mounted directly and cannot be swallowed by the Academy route. The Admin portal branding and OAuth call-to-action explicitly identify this as the Recruitment Admin Dashboard, not the trainee Academy login.
