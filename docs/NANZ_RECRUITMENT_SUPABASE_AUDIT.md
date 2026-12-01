# NANZ Recruitment — Supabase audit and owner update

## Initial read-only audit (2026-12-01)
The connected Supabase project was identified as:
- Project name: bolt-native-database-72951557
- Project ref: wrasujyuhsokvfqqabvq
- Region: eu-west-2
- Status at audit: ACTIVE_HEALTHY
- PostgreSQL: 17.11

At the time of the initial audit, 51 migration records were reported, with the latest visible entries 20261124143500 and 20261124144000. The proposed recruitment tables were not present in the schema query, and nanz-recruit-academy was not in the deployed Edge Function list.

The initial audit listed 13 existing Edge Functions, including nanz-discord-bridge, nanz-identity, nanz-admin-auth, nanz-ranking, vault-bridge and vault-catalog. Those existing functions must not be overwritten as part of Recruit.

## Owner's latest update
The owner has since confirmed:
- The recruitment migration has been executed in Supabase.
- NANZ_RECRUIT_BOT_SECRET is already configured.
- nanz-recruit-academy has been deployed.

These latest actions have not yet been independently re-queried in this chat. Treat the owner's confirmation as the current operational status; do not rerun the migration or redeploy the function merely because the earlier audit was stale.

## Required bot-side configuration still to be completed by owner
- Dedicated NANZ RECRUIT Discord bot token in the bot host's .env (do not reuse NANZ CORE / VERIFY tokens).
- Discord role IDs for Recruiter Trainee, Recruiter and Senior Recruiter after the owner creates those roles.
- Existing Verified role ID and Owner user/role IDs.
- The configured Supabase function URL and shared recruitment bot secret.

## Security / role policy
- Verified members may apply for Recruiter Trainee.
- Owner and Senior Recruiter can review staff applications and accept/reject them; acceptance grants Recruiter Trainee only.
- Trainees can claim tickets as Trainee and submit recommendations, but cannot decide or assign roles.
- Recruiter, Senior Recruiter and Owner can decide applicant tickets.
- Only Owner can promote Trainee to Recruiter, appoint Senior Recruiter, or appoint Owner.
- Final exam threshold is 85%; Owner approval is required for promotion.
- Owner escalation is sent by private DM.

This document is an audit trail, not a substitute for the exact deployed SQL or Edge Function source.