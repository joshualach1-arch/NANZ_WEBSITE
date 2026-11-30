# NANZ Recruitment Academy — implementation

This feature branch adds a standalone NANZ RECRUIT bot and a Discord-linked recruiter academy. It does not modify the existing NANZ CORE, NANZ VERIFY, NANZ LINK, or NANZ Discord bridge workflows.

## Decisions encoded
- Recruiter Trainee may claim a ticket as a trainee, inspect evidence, and submit a written recommendation; cannot accept/reject.
- Recruiter and Senior Recruiter can make application decisions.
- Senior Recruiter and Owner can review trainee applications.
- Owner escalation sends a private DM to the configured Owner user.
- Four training modules, module quiz threshold 80%, final exam threshold 85%.
- Final exam pass is not an automatic promotion: Owner approval is required; bot swaps Trainee role for Recruiter.
- Public recruiter applications are available to verified members; Owner/Senior Recruiter review them; acceptance assigns Recruiter Trainee.
- Website identity is established with Discord OAuth2; no shared website password is created or emailed.

## Deployment state
A GitHub branch is a source change only. It does not deploy the website, apply Supabase migrations, set secrets, or run the Discord bot. Follow `NANZ_RECRUITMENT_DEPLOYMENT.md` after reviewing and merging the PR.
