# NANZ Recruitment Academy — branch status

## Owner-confirmed deployment state (2026-12-01)
The owner confirms that the recruitment SQL migration has already been executed in Supabase, the NANZ_RECRUIT_BOT_SECRET is configured, and the nanz-recruit-academy Edge Function is deployed. The website OAuth setup, website deployment, standalone bot installation and Discord permission tests remain owner tasks.

This status is based on the owner's latest confirmation; the current branch commit does not independently verify those live changes.

## Included in this branch
- Website /training route.
- Discord OAuth sign-in using the existing Supabase client.
- Recruiter Academy dashboard and module/final exam interface.
- Dark navy / blue NANZ styling.
- The intended authority model documented below.

## Required authority model
- Verified members may submit a staff application.
- Only Owner and Senior Recruiter can review staff applications; acceptance grants Recruiter Trainee only.
- Trainees may claim tickets as Trainee and submit recommendations, but cannot accept/reject, promote, or assign any staff role.
- Recruiter, Senior Recruiter and Owner can make final application decisions.
- Senior Recruiter may accept new staff applications into Trainee only.
- Only Owner may promote Trainee to Recruiter, appoint Senior Recruiter, or appoint Owner.
- Owner escalation sends a private DM.
- Four modules use an 80% pass threshold; final exam requires 85%; passing requires explicit Owner approval for promotion.

## Not yet included / not ready to merge
- Exact SQL migration source and deployed Edge Function source are not committed in this repository yet.
- Complete standalone NANZ RECRUIT bot source is not committed under bots/nanz-recruit yet. The local release ZIP is separate.
- Existing legacy ticket workflow still needs a verified merge with the new role and academy integration.
- Website typecheck, lint, production build and live Discord OAuth testing have not been completed.

This PR remains a draft until these source and test gaps are closed.