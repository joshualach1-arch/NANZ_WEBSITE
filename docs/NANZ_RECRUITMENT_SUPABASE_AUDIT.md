# NANZ Recruitment — live Supabase audit (2026-12-01)

## Project inspected
- Project name: bolt-native-database-72951557
- Project ref: wrasujyuhsokvfqqabvq
- Region: eu-west-2
- Status: ACTIVE_HEALTHY
- PostgreSQL: 17.11

## Existing database state
The connected Supabase project reports 51 applied migrations. The latest applied entries are:
- 20261124143500 — add egg collection
- 20261124144000 — add egg data RPC

The proposed recruitment tables were queried and none of these tables currently exist:
- public.nanz_recruiter_profiles
- public.nanz_recruiter_modules
- public.nanz_recruiter_module_attempts
- public.nanz_recruiter_exam_attempts
- public.nanz_recruiter_exam_sessions
- public.nanz_recruiter_staff_applications
- public.nanz_recruiter_owner_reviews
- public.nanz_recruiter_audit_logs

Therefore the recruitment migration is not applied.

## Existing deployed Edge Functions
The project reports 13 active functions:
- nanz-discord-bridge (v26)
- vault-biggames (v28)
- vault-player-inventory (v10)
- nanz-identity (v16)
- screenshot-trade-analyzer (v19)
- roblox-avatars (v19)
- vault-bridge (v29)
- nanz-intelligence (v18)
- nanz-admin-auth (v1)
- nanz-ranking (v28)
- vault-catalog (v32)
- nanz-awards (v18)
- vault-image (v11)

There is no deployed nanz-recruit-academy function. Do not overwrite nanz-identity or nanz-discord-bridge.

## Existing Supabase secret names
The project currently reports 20 configured secrets. Relevant existing names include:
- SUPABASE_URL
- SUPABASE_ANON_KEY
- SUPABASE_SERVICE_ROLE_KEY
- NANZ_DISCORD_BOT_TOKEN
- NANZ_DISCORD_GUILD_ID
- NANZ_LINK_VERIFIED_ROLE_ID
- NANZ_ADMIN_BOOTSTRAP_SECRET

Secret values are intentionally not recorded here.

The new recruitment Edge Function expects:
- SUPABASE_URL (already present; also provided by Supabase runtime)
- SUPABASE_SERVICE_ROLE_KEY (already present; also provided by Supabase runtime)
- SUPABASE_ANON_KEY (already present in this project)
- NANZ_RECRUIT_BOT_SECRET (not present in the current secret-name inventory)

The standalone NANZ RECRUIT bot must use a NEW Discord bot token in its own host-side .env. Do not reuse NANZ_DISCORD_BOT_TOKEN, which belongs to an existing NANZ integration.

## Required new migration and function
Release migration:
supabase/migrations/20261201090000_nanz_recruitment_academy.sql

Release Edge Function:
supabase/functions/nanz-recruit-academy/index.ts

These are present in the local release archive but are not yet in the GitHub main branch or deployed Supabase project.

## Authority rules to enforce
- Verified members may submit a recruiter staff application.
- Only Owner and Senior Recruiter can review staff applications and accept/reject them.
- Acceptance grants Recruiter Trainee only.
- Trainee can claim tickets as Trainee and write recommendations, but cannot accept/reject, promote, or assign any staff role.
- Recruiter and Senior Recruiter can make final application decisions.
- Senior Recruiter may accept new staff applications into Trainee only.
- Only Owner may promote Trainee to Recruiter, appoint Senior Recruiter, or appoint Owner.
- No user may grant themselves Owner.
- Owner escalation sends a private DM to the configured Owner user.
- Four modules use 80% pass threshold; final exam requires 85%; passing requires explicit Owner promotion approval.

## Deployment warning
Do not apply or deploy until the actual source is integrated into the feature branch, code review/build checks pass, and the bot/website identity flow is tested. This audit is read-only and has not changed the live Supabase project.
