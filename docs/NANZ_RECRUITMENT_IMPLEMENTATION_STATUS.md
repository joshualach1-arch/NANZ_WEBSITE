# NANZ Recruitment Academy — branch status

This branch is currently a documentation and audit handoff only. It does NOT yet contain the complete website feature, production bot source, deployable SQL migration, or deployable Edge Function. Do not approve or merge it as a completed recruitment implementation.

## Confirmed intended policy
- Verified members may apply for Recruiter Trainee.
- Only Owner and Senior Recruiter can review staff applications; acceptance grants Recruiter Trainee only.
- Trainees may claim tickets as Trainee and submit written recommendations, but cannot accept/reject, promote, or assign any staff role.
- Recruiter, Senior Recruiter and Owner can make final application decisions.
- Senior Recruiter may accept new staff applications into Trainee only.
- Only Owner may promote Trainee to Recruiter, appoint Senior Recruiter, or appoint Owner.
- Owner escalation sends a private DM.
- Four training modules have an 80% pass threshold; final exam requires 85%; Owner approval is required for promotion.
- Academy identity should use Discord OAuth; no separate shared password.

## Live Supabase audit
See `NANZ_RECRUITMENT_SUPABASE_AUDIT.md` for the connected project's migration history, deployed Edge Functions, existing secret names and confirmation that recruitment tables/function are not deployed.

## Release archive
The local release archive is a prototype/integration source package, not a production-ready integrated release. It still needs legacy ticket workflow preservation, authorization hardening, website integration against the actual NANZ app, build/tests, and review of OAuth identity mapping. Do not replace the live bot with it.

## Deployment state
No live Supabase migration, Edge Function deployment, Discord bot deployment, or website deployment has been performed. The live Supabase audit was read-only. Merge only after all implementation files are committed and tested.