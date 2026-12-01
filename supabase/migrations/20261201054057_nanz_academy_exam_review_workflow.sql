-- NANZ Recruiter Academy: durable module/exam scoring, leadership review and role-sync lifecycle.
-- This migration is additive. Existing profiles, module attempts and exam history are retained.

ALTER TABLE public.nanz_admin_accounts
  ADD COLUMN IF NOT EXISTS access_role text NOT NULL DEFAULT 'owner',
  ADD COLUMN IF NOT EXISTS discord_user_id text;

ALTER TABLE public.nanz_recruiter_module_attempts
  ADD COLUMN IF NOT EXISTS correct_count integer,
  ADD COLUMN IF NOT EXISTS total_questions integer;

ALTER TABLE public.nanz_recruiter_exam_attempts
  ADD COLUMN IF NOT EXISTS correct_count integer,
  ADD COLUMN IF NOT EXISTS total_questions integer;

ALTER TABLE public.nanz_recruiter_profiles
  ADD COLUMN IF NOT EXISTS promotion_discord_synced_at timestamptz,
  ADD COLUMN IF NOT EXISTS promotion_discord_sync_error text;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.nanz_admin_accounts'::regclass
      AND conname = 'nanz_admin_accounts_access_role_check'
  ) THEN
    ALTER TABLE public.nanz_admin_accounts
      ADD CONSTRAINT nanz_admin_accounts_access_role_check
      CHECK (access_role IN ('owner', 'senior_recruiter'));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.nanz_recruiter_exam_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recruiter_id uuid NOT NULL REFERENCES public.nanz_recruiter_profiles(id) ON DELETE CASCADE,
  exam_attempt_id uuid NOT NULL UNIQUE REFERENCES public.nanz_recruiter_exam_attempts(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewer_account_id uuid REFERENCES public.nanz_admin_accounts(id) ON DELETE SET NULL,
  reviewer_username text,
  reviewer_role text CHECK (reviewer_role IS NULL OR reviewer_role IN ('owner', 'senior_recruiter')),
  reviewer_discord_id text,
  decision_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);

CREATE INDEX IF NOT EXISTS nanz_recruiter_exam_reviews_queue_idx
  ON public.nanz_recruiter_exam_reviews(status, created_at DESC);
CREATE INDEX IF NOT EXISTS nanz_recruiter_exam_reviews_recruiter_idx
  ON public.nanz_recruiter_exam_reviews(recruiter_id, created_at DESC);

ALTER TABLE public.nanz_recruiter_exam_reviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.nanz_recruiter_exam_reviews FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.nanz_recruiter_exam_reviews TO service_role;

ALTER TABLE public.nanz_recruiter_profiles
  DROP CONSTRAINT IF EXISTS nanz_recruiter_profiles_status_check;
ALTER TABLE public.nanz_recruiter_profiles
  ADD CONSTRAINT nanz_recruiter_profiles_status_check
  CHECK (status IN ('trainee','exam_passed','promotion_pending','recruiter','senior_recruiter','suspended'));

CREATE OR REPLACE FUNCTION public.nanz_admin_create_reviewer(
  p_created_by_account_id uuid,
  p_username text,
  p_password text,
  p_discord_user_id text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
DECLARE
  v_actor_role text;
  v_new_id uuid;
BEGIN
  SELECT access_role INTO v_actor_role
  FROM public.nanz_admin_accounts
  WHERE id = p_created_by_account_id;

  IF v_actor_role IS DISTINCT FROM 'owner' THEN RAISE EXCEPTION 'owner_required'; END IF;
  IF p_username IS NULL OR p_username !~ '^[a-zA-Z0-9._-]{3,32}$' THEN RAISE EXCEPTION 'username_invalid'; END IF;
  IF p_password IS NULL OR length(p_password) < 14 OR length(p_password) > 128
     OR p_password !~ '[a-z]' OR p_password !~ '[A-Z]'
     OR p_password !~ '[0-9]' OR p_password !~ '[^A-Za-z0-9]' THEN
    RAISE EXCEPTION 'password_policy';
  END IF;
  IF p_discord_user_id IS NULL OR p_discord_user_id !~ '^\d{15,22}$' THEN
    RAISE EXCEPTION 'discord_user_id_invalid';
  END IF;

  INSERT INTO public.nanz_admin_accounts (
    username, password_hash, must_change_credentials, access_role, discord_user_id
  ) VALUES (
    p_username,
    extensions.crypt(p_password, extensions.gen_salt('bf', 12)),
    true,
    'senior_recruiter',
    p_discord_user_id
  )
  RETURNING id INTO v_new_id;

  RETURN v_new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.nanz_admin_create_reviewer(uuid, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nanz_admin_create_reviewer(uuid, text, text, text) TO service_role;

CREATE OR REPLACE FUNCTION public.nanz_recruiter_apply_exam_review(
  p_review_id uuid,
  p_decision text,
  p_reviewer_account_id uuid,
  p_decision_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_review public.nanz_recruiter_exam_reviews%ROWTYPE;
  v_exam public.nanz_recruiter_exam_attempts%ROWTYPE;
  v_profile public.nanz_recruiter_profiles%ROWTYPE;
  v_actor public.nanz_admin_accounts%ROWTYPE;
  v_now timestamptz := now();
  v_action text;
BEGIN
  IF p_decision NOT IN ('approved', 'rejected') THEN RAISE EXCEPTION 'invalid_decision'; END IF;

  SELECT * INTO v_actor FROM public.nanz_admin_accounts WHERE id = p_reviewer_account_id;
  IF NOT FOUND OR v_actor.access_role NOT IN ('owner', 'senior_recruiter')
     OR v_actor.must_change_credentials THEN
    RAISE EXCEPTION 'reviewer_not_authorized';
  END IF;

  SELECT * INTO v_review
  FROM public.nanz_recruiter_exam_reviews WHERE id = p_review_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'review_not_found'; END IF;
  IF v_review.status <> 'pending' THEN RAISE EXCEPTION 'review_already_decided'; END IF;

  SELECT * INTO v_exam
  FROM public.nanz_recruiter_exam_attempts WHERE id = v_review.exam_attempt_id;
  IF NOT FOUND OR v_exam.passed IS NOT TRUE OR v_exam.score_percent < 85 THEN
    RAISE EXCEPTION 'exam_not_eligible_for_approval';
  END IF;

  SELECT * INTO v_profile
  FROM public.nanz_recruiter_profiles WHERE id = v_review.recruiter_id FOR UPDATE;
  IF NOT FOUND OR v_profile.status <> 'exam_passed' THEN RAISE EXCEPTION 'profile_not_awaiting_review'; END IF;

  UPDATE public.nanz_recruiter_exam_reviews
  SET status = p_decision,
      reviewer_account_id = v_actor.id,
      reviewer_username = v_actor.username,
      reviewer_role = v_actor.access_role,
      reviewer_discord_id = v_actor.discord_user_id,
      decision_note = NULLIF(left(coalesce(p_decision_note, ''), 2000), ''),
      reviewed_at = v_now
  WHERE id = v_review.id;

  IF p_decision = 'approved' THEN
    UPDATE public.nanz_recruiter_profiles
    SET status = 'promotion_pending',
        owner_approved_at = v_now,
        owner_approved_by = v_actor.username || ' (' || v_actor.access_role || ')',
        promotion_discord_synced_at = NULL,
        promotion_discord_sync_error = NULL,
        updated_at = v_now
    WHERE id = v_profile.id AND status = 'exam_passed';
    IF NOT FOUND THEN RAISE EXCEPTION 'profile_promotion_conflict'; END IF;
    v_action := 'EXAM_REVIEW_APPROVED';
  ELSE
    UPDATE public.nanz_recruiter_profiles
    SET status = 'trainee',
        owner_approved_at = NULL,
        owner_approved_by = NULL,
        promotion_discord_synced_at = NULL,
        promotion_discord_sync_error = NULL,
        updated_at = v_now
    WHERE id = v_profile.id AND status = 'exam_passed';
    IF NOT FOUND THEN RAISE EXCEPTION 'profile_review_conflict'; END IF;
    v_action := 'EXAM_REVIEW_REJECTED';
  END IF;

  INSERT INTO public.nanz_recruiter_audit_logs (actor_discord_id, action, target_ref, details, created_at)
  VALUES (
    coalesce(nullif(v_actor.discord_user_id, ''), 'admin:' || v_actor.username),
    v_action,
    v_profile.discord_user_id,
    jsonb_build_object(
      'review_id', v_review.id,
      'exam_attempt_id', v_exam.id,
      'score_percent', v_exam.score_percent,
      'reviewer_username', v_actor.username,
      'reviewer_role', v_actor.access_role,
      'decision', p_decision,
      'note', NULLIF(left(coalesce(p_decision_note, ''), 2000), '')
    ),
    v_now
  );

  RETURN jsonb_build_object(
    'ok', true,
    'decision', p_decision,
    'profile_status', CASE WHEN p_decision = 'approved' THEN 'promotion_pending' ELSE 'trainee' END,
    'discord_role_sync_pending', p_decision = 'approved'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.nanz_recruiter_apply_exam_review(uuid, text, uuid, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nanz_recruiter_apply_exam_review(uuid, text, uuid, text) TO service_role;

DROP FUNCTION IF EXISTS public.nanz_recruiter_save_exam_attempt(uuid, integer, integer, jsonb);
DROP FUNCTION IF EXISTS public.nanz_recruiter_save_exam_attempt(uuid, uuid, integer, integer, jsonb);

CREATE OR REPLACE FUNCTION public.nanz_recruiter_save_exam_attempt(
  p_recruiter_id uuid,
  p_exam_session_id uuid,
  p_correct_count integer,
  p_total_questions integer,
  p_answers jsonb
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile public.nanz_recruiter_profiles%ROWTYPE;
  v_latest public.nanz_recruiter_exam_attempts%ROWTYPE;
  v_session public.nanz_recruiter_exam_sessions%ROWTYPE;
  v_attempt_number integer;
  v_score numeric(5,2);
  v_passed boolean;
  v_exam_id uuid;
  v_review_id uuid;
  v_now timestamptz := now();
  v_completed_count integer;
  v_active_count integer;
BEGIN
  IF p_total_questions IS NULL OR p_total_questions <= 0
     OR p_correct_count IS NULL OR p_correct_count < 0 OR p_correct_count > p_total_questions
     OR jsonb_typeof(coalesce(p_answers, '{}'::jsonb)) <> 'object' THEN
    RAISE EXCEPTION 'invalid_exam_payload';
  END IF;

  SELECT * INTO v_profile
  FROM public.nanz_recruiter_profiles WHERE id = p_recruiter_id FOR UPDATE;
  IF NOT FOUND OR v_profile.status <> 'trainee' THEN RAISE EXCEPTION 'profile_not_exam_eligible'; END IF;

  SELECT * INTO v_session
  FROM public.nanz_recruiter_exam_sessions
  WHERE id = p_exam_session_id AND recruiter_id = p_recruiter_id
  FOR UPDATE;
  IF NOT FOUND OR v_session.submitted_at IS NOT NULL OR v_session.expires_at <= v_now THEN
    RAISE EXCEPTION 'invalid_or_expired_exam';
  END IF;
  IF cardinality(v_session.question_order) <> p_total_questions THEN RAISE EXCEPTION 'exam_session_mismatch'; END IF;

  SELECT count(*)::integer INTO v_active_count
  FROM public.nanz_recruiter_modules WHERE is_active = true;
  SELECT count(DISTINCT a.module_slug)::integer INTO v_completed_count
  FROM public.nanz_recruiter_module_attempts a
  JOIN public.nanz_recruiter_modules m ON m.slug = a.module_slug
  WHERE a.recruiter_id = p_recruiter_id AND a.passed = true AND m.is_active = true;
  IF v_completed_count < v_active_count THEN RAISE EXCEPTION 'modules_incomplete'; END IF;

  SELECT * INTO v_latest
  FROM public.nanz_recruiter_exam_attempts
  WHERE recruiter_id = p_recruiter_id
  ORDER BY attempt_number DESC
  LIMIT 1;
  IF FOUND AND v_latest.passed THEN RAISE EXCEPTION 'already_passed'; END IF;
  IF FOUND AND v_latest.attempt_number >= 3 THEN RAISE EXCEPTION 'owner_unlock_required'; END IF;
  IF FOUND AND NOT v_latest.passed AND v_latest.submitted_at > v_now - interval '10 minutes' THEN
    RAISE EXCEPTION 'retry_locked';
  END IF;

  SELECT coalesce(max(attempt_number), 0) + 1 INTO v_attempt_number
  FROM public.nanz_recruiter_exam_attempts
  WHERE recruiter_id = p_recruiter_id;

  v_score := round((p_correct_count::numeric / p_total_questions::numeric) * 100, 2);
  v_passed := v_score >= 85;

  INSERT INTO public.nanz_recruiter_exam_attempts (
    recruiter_id, score_percent, passed, answers, attempt_number,
    correct_count, total_questions, submitted_at
  ) VALUES (
    p_recruiter_id, v_score, v_passed, p_answers, v_attempt_number,
    p_correct_count, p_total_questions, v_now
  ) RETURNING id INTO v_exam_id;

  UPDATE public.nanz_recruiter_exam_sessions SET submitted_at = v_now WHERE id = p_exam_session_id;

  IF v_passed THEN
    UPDATE public.nanz_recruiter_profiles
    SET status = 'exam_passed', owner_notified_at = NULL, updated_at = v_now
    WHERE id = p_recruiter_id;
    INSERT INTO public.nanz_recruiter_exam_reviews (recruiter_id, exam_attempt_id, status, created_at)
    VALUES (p_recruiter_id, v_exam_id, 'pending', v_now)
    RETURNING id INTO v_review_id;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'exam_attempt_id', v_exam_id,
    'review_id', v_review_id,
    'attempt_number', v_attempt_number,
    'score_percent', v_score,
    'passed', v_passed,
    'required_percent', 85,
    'correct_count', p_correct_count,
    'total_questions', p_total_questions
  );
END;
$$;

REVOKE ALL ON FUNCTION public.nanz_recruiter_save_exam_attempt(uuid, uuid, integer, integer, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nanz_recruiter_save_exam_attempt(uuid, uuid, integer, integer, jsonb) TO service_role;
