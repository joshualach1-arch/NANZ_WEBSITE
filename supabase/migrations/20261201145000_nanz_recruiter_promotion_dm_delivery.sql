ALTER TABLE public.nanz_recruiter_profiles
  ADD COLUMN IF NOT EXISTS promotion_dm_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS promotion_dm_last_attempt_at timestamptz,
  ADD COLUMN IF NOT EXISTS promotion_dm_last_error text;

CREATE INDEX IF NOT EXISTS nanz_recruiter_promotion_dm_pending_idx
  ON public.nanz_recruiter_profiles (promotion_dm_last_attempt_at)
  WHERE status = 'recruiter'
    AND promotion_discord_synced_at IS NOT NULL
    AND promotion_dm_sent_at IS NULL;
