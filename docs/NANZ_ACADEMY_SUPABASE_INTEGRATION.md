# NANZ Recruiter Academy — Supabase integration

## Current implementation

The Academy now uses Supabase as the authoritative source for progress and assessment results.

- Four active modules are loaded from `public.nanz_recruiter_modules`.
- Module assessments use the same five questions and answer keys as the Academy client. The server validates every submitted choice and calculates the score.
- Module attempts store the selected answers, question text, answer options, correctness, correct count, total questions, score and timestamp in `public.nanz_recruiter_module_attempts`.
- Module passing threshold: 80%.
- Failed module attempts have a server-enforced 10-minute retry cooldown.
- Final examination: 20 assessed tasks, with 15 randomized knowledge questions (4 points each = 60) followed by five sequential Discord-style ticket-simulation decisions (up to 8 points each = 40). Maximum score: 100 points; pass mark: 85 points. The exam session is single-use and expires after 45 minutes. A maximum of three active attempts is allowed, with a 10-minute retry cooldown after a failed attempt.
- The ticket simulation records each selected reply, the applicant's scripted response and the points earned for each decision. The simulated Owner assessment is shown only after submission and is persisted with the attempt; it is not a real recruitment decision or promotion. Task-level points are visible to the trainee and reviewers only after submission.
- Final attempts store question and answer snapshots, selected options, simulation replies, total points, knowledge points, simulation points, attempt number and submission time.
- A successful final exam creates a pending row in `public.nanz_recruiter_exam_reviews` and changes the trainee profile to `exam_passed`.
- Owner and Senior Recruiter accounts may approve or reject a pending final exam. Decisions are recorded with reviewer account, role, Discord ID, timestamp and note.
- Approvals change the trainee profile to `promotion_pending`. The profile changes to `recruiter` only after the bot confirms that Discord role synchronization succeeded.
- Rejections preserve the attempt history and leave the profile in `trainee`.
- Senior Recruiters are bound to a specific Discord ID. The Admin Edge Function verifies that the current authenticated Discord identity matches the ID stored for that account.
- Only Owner accounts may create Senior Recruiter accounts and use the wider Staff Admin dashboard. Senior Recruiters are limited to Academy review.
- Review decisions and bot role synchronization outcomes are written to `public.nanz_recruiter_audit_logs`.

## Relevant Supabase functions

| Function | Current version | JWT gateway |
|---|---:|---|
| `nanz-recruit-academy` | 16 | Off; validates Discord OAuth session or the bot shared-secret header in code |
| `nanz-admin-auth` | 16 | On; validates admin sessions and live Owner / Senior Recruiter Discord role membership |

Both function sources are tracked in `supabase/functions/`. Their entrypoints are registered in `supabase/config.toml`.

## Discord bot contract still required

The Website and Supabase project do not contain the separate NANZ Recruit Discord bot source code. The role-sync queue is ready, but the bot must be updated to consume it and call back after the Discord API operation succeeds.

The bot must use the existing server-side secret `NANZ_RECRUIT_BOT_SECRET` as the `x-nanz-bot-secret` header. Never expose this secret in the website or browser code.

### Poll pending promotions

Send a POST request to:

`https://wrasujyuhsokvfqqabvq.supabase.co/functions/v1/nanz-recruit-academy`

Headers:
- `Content-Type: application/json`
- `x-nanz-bot-secret: <NANZ_RECRUIT_BOT_SECRET>`

Body:

```json
{
  "action": "bot_pending_promotions",
  "discord_user_id": "<BOT_DISCORD_USER_ID>"
}
```

The response contains profiles in `promotion_pending` and their approved review metadata. For each profile, the bot should:

1. Remove the Recruiter Trainee Discord role.
2. Add the Recruiter Discord role.
3. Only after both changes succeed, send the completion callback below.

### Confirm successful role sync

```json
{
  "action": "bot_promotion_result",
  "discord_user_id": "<BOT_DISCORD_USER_ID>",
  "target_discord_user_id": "<TRAINEE_DISCORD_USER_ID>",
  "success": true
}
```

If Discord role synchronization fails, keep the profile in `promotion_pending` and report the failure:

```json
{
  "action": "bot_promotion_result",
  "discord_user_id": "<BOT_DISCORD_USER_ID>",
  "target_discord_user_id": "<TRAINEE_DISCORD_USER_ID>",
  "success": false,
  "error": "<DISCORD_API_ERROR>"
}
```

The bot must retry failed or pending items idempotently. It should not report success until the Discord role changes have actually completed.

### Required bot configuration

The bot needs the target NANZ guild ID and the role IDs for:
- Recruiter Trainee
- Recruiter

The existing `nanz_discord_config.role_mapping` is currently empty, so these IDs have not yet been registered in Supabase. Senior Recruiter and Owner role assignment remains an Owner-only staff operation and is not part of the trainee promotion callback.

## Deployment status

The Supabase migrations and both Edge Functions are already applied to the connected production project. The 20-task Final Examination and its detailed correct-answer snapshots are merged into `main`. The dedicated `/training/admin` Discord-gated portal is being prepared in the feature branch `feature/nanz-training-admin-discord-gate`; it is not yet merged into `main`.

The final Discord role-sync step cannot be verified until the bot source or deployment repository is available and the actual role IDs are configured.


The `nanz-admin-auth` function also exposes an Owner/Senior-only `academy_overview` action used by the private Recruiter Administration dashboard. It returns trainee profiles, module attempts, Final Exam attempts, and current review state from Supabase; it does not expose a service-role key to the browser.


The `academy_overview` admin action calls a service-role-only SQL RPC to aggregate Recruiter profiles, module attempts, Final Exam attempts and review history for the private Admin dashboard.


The Recruiter Administration overview is backed by `public.nanz_admin_recruiter_academy_overview()`, granted to `service_role` only. It returns only the profile fields required by the dashboard and calculates the trainee progress/approval KPIs in SQL.


## Dedicated Academy Admin route

A separate private Admin portal is being added at `/training/admin`. It reuses the Owner/Senior-only `academy_overview` endpoint and the existing final-exam review queue. Discord OAuth requests `identify guilds.members.read`; every Admin API request checks the live NANZ guild membership and configured role ID on the server.

The live Admin function's snowflake validators were corrected in v16. The current Supabase config already contains the NANZ guild ID, but `role_mapping` is still empty. An Owner must set `owner_role_id` and `senior_recruiter_role_id` in the legacy Owner Admin panel before the new route can grant access. The redirect `https://nanz-clan.com/training/admin` must also be present in Supabase Auth's Redirect URL allowlist.
