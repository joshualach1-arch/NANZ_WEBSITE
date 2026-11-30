# NANZ Recruitment — handoff status

The branch currently contains planning/status documentation only. The bot, website component, migration and Edge Function source are delivered as a separate release ZIP and are not yet committed to this repository.

Do not merge this documentation branch as if it were the completed feature. Review and integrate the release source, run build/type checks, apply the migration, configure Supabase secrets and deploy the Edge Function, then run Discord permission tests before production use.

The release ZIP contains:
- `bot/`: standalone NANZ RECRUIT implementation and `.env.example`
- `supabase/migrations/`: additive recruitment academy schema
- `supabase/functions/nanz-recruit-academy/`: Discord identity-bound academy API
- `website/src/components/`: academy UI styled to match NANZ's dark blue/cyan design
- `website/src/main.tsx`: route example for `/training`
- `docs/NANZ_RECRUITMENT_DEPLOYMENT.md`: installation and deployment sequence

No live website, Discord server, or Supabase project has been modified by this handoff.