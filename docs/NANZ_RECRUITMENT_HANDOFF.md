# NANZ Recruitment — handoff

The feature branch and draft PR contain the website academy route and UI. The SQL migration and Edge Function have been deployed by the owner according to their latest update, but their exact source files are not yet tracked in this repository. The complete standalone bot source remains in the separately supplied ZIP and has not yet been committed under bots/nanz-recruit.

## Owner tasks remaining
- Create Discord roles Recruiter Trainee, Recruiter and Senior Recruiter.
- Configure Discord OAuth and redirect URL https://nanz-clan.com/training.
- Deploy the website from the approved branch after source review.
- Install the standalone NANZ RECRUIT bot and configure its own token and role IDs.
- Test role permissions, tickets, staff applications, escalation, training and promotion.

## Before the draft PR can be marked ready
- Add exact deployed SQL migration and Edge Function source to GitHub.
- Commit full bot source, preserving the existing legacy ticket behavior.
- Run website typecheck, lint and production build.
- Verify the academy login identity against a real enrolled trainee.
- Test every role using dedicated test accounts.

Do not rerun the already-applied migration or redeploy the already-deployed Edge Function just to satisfy source control. The draft PR is not a production-ready release.