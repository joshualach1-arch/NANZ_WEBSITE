
# NANZ Recruiter Administration

The private staff area is reached through the website's existing `#admin` route. After logging in, Owner and Senior Recruiter accounts now see a full Recruiter Academy overview before the existing Final Exam review queue.

## Live overview

The dashboard uses the `academy_overview` action in `nanz-admin-auth`. It reads Supabase directly through the service-role Edge Function and returns:
- Recruiter profiles and current Academy status.
- Each of the four active modules, pass state, best result, latest attempt and full module attempt history.
- Final examination attempts, archived/reset state, point totals, knowledge/simulation breakdown and saved responses.
- Leadership review state, reviewer identity, note and timestamp.
- Promotion pending / Discord role synchronization metadata.

The dashboard calculates the live totals for:
- Trainees (including passed exams waiting for review and promotion-pending profiles).
- Training in progress.
- Not started.
- Four modules completed / ready for the final exam.
- Awaiting leadership approval.
- Active Recruiters and Senior Recruiters.

The list supports search by Discord username or Discord ID and status filters. Clicking a trainee expands the full module and exam history.

## Access control

Only Owner and Senior Recruiter admin accounts can call `academy_overview`. The Edge Function checks the authenticated admin session and account role before querying the database. Senior Recruiter accounts remain bound to their assigned Discord OAuth identity. The browser does not receive a Supabase service-role key and has no direct write access to Academy review tables.

## Important data distinction

Module completion in this overview means the saved module assessment has passed. Lesson reading/checkpoint state is still local in the current Academy frontend and is not represented as a durable Supabase field. The dashboard does not invent a persistent lesson completion percentage for it.


The overview loads its dashboard payload through the server-only `public.nanz_admin_recruiter_academy_overview()` RPC. The RPC is granted to `service_role` only; the Edge Function checks the staff session and Owner/Senior role before invoking it.


The overview SQL RPC returns only the profile fields required by the admin UI; the internal Supabase Auth user UUID is not included in the dashboard payload. The `awaiting_approval` KPI is computed from `exam_passed` profile state, and the 4/4 module KPI includes profiles already in the review/promotion lifecycle.
