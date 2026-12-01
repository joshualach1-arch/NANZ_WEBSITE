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
    WHERE conrelid='public.nanz_admin_accounts'::regclass
      AND conname='nanz_admin_accounts_access_role_check'
  ) THEN
    ALTER TABLE public.nanz_admin_accounts
      ADD CONSTRAINT nanz_admin_accounts_access_role_check
      CHECK (access_role IN ('owner','senior_recruiter'));
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS public.nanz_recruiter_exam_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  recruiter_id uuid NOT NULL REFERENCES public.nanz_recruiter_profiles(id) ON DELETE CASCADE,
  exam_attempt_id uuid NOT NULL UNIQUE REFERENCES public.nanz_recruiter_exam_attempts(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','approved','rejected')),
  reviewer_account_id uuid REFERENCES public.nanz_admin_accounts(id) ON DELETE SET NULL,
  reviewer_username text,
  reviewer_role text CHECK (reviewer_role IS NULL OR reviewer_role IN ('owner','senior_recruiter')),
  reviewer_discord_id text,
  decision_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz
);

CREATE INDEX IF NOT EXISTS nanz_recruiter_exam_reviews_queue_idx
  ON public.nanz_recruiter_exam_reviews(status,created_at DESC);
CREATE INDEX IF NOT EXISTS nanz_recruiter_exam_reviews_recruiter_idx
  ON public.nanz_recruiter_exam_reviews(recruiter_id,created_at DESC);

ALTER TABLE public.nanz_recruiter_exam_reviews ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.nanz_recruiter_exam_reviews FROM anon,authenticated;
GRANT SELECT,INSERT,UPDATE,DELETE ON public.nanz_recruiter_exam_reviews TO service_role;

CREATE OR REPLACE FUNCTION public.nanz_admin_create_reviewer(
  p_created_by_account_id uuid,p_username text,p_password text,p_discord_user_id text
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path=public,extensions
AS $$
DECLARE v_actor_role text; v_new_id uuid;
BEGIN
  SELECT access_role INTO v_actor_role
  FROM public.nanz_admin_accounts WHERE id=p_created_by_account_id;
  IF v_actor_role IS DISTINCT FROM 'owner' THEN RAISE EXCEPTION 'owner_required'; END IF;
  IF p_username IS NULL OR p_username !~ '^[a-zA-Z0-9._-]{3,32}$' THEN RAISE EXCEPTION 'username_invalid'; END IF;
  IF p_password IS NULL OR length(p_password)<14 OR length(p_password)>128
     OR p_password !~ '[a-z]' OR p_password !~ '[A-Z]'
     OR p_password !~ '[0-9]' OR p_password !~ '[^A-Za-z0-9]' THEN RAISE EXCEPTION 'password_policy'; END IF;
  IF p_discord_user_id IS NULL OR p_discord_user_id !~ '^\d{15,22}$' THEN RAISE EXCEPTION 'discord_user_id_invalid'; END IF;
  INSERT INTO public.nanz_admin_accounts(username,password_hash,must_change_credentials,access_role,discord_user_id)
  VALUES(p_username,extensions.crypt(p_password,extensions.gen_salt('bf',12)),true,'senior_recruiter',p_discord_user_id)
  RETURNING id INTO v_new_id;
  RETURN v_new_id;
END;
$$;

REVOKE ALL ON FUNCTION public.nanz_admin_create_reviewer(uuid,text,text,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.nanz_admin_create_reviewer(uuid,text,text,text) TO service_role;

CREATE OR REPLACE FUNCTION public.nanz_recruiter_apply_exam_review(
  p_review_id uuid,p_decision text,p_reviewer_account_id uuid,p_decision_note text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path=public
AS $$
DECLARE
  v_review public.nanz_recruiter_exam_reviews%ROWTYPE;
  v_exam public.nanz_recruiter_exam_attempts%ROWTYPE;
  v_profile public.nanz_recruiter_profiles%ROWTYPE;
  v_actor public.nanz_admin_accounts%ROWTYPE;
  v_now timestamptz:=now();
  v_action text;
BEGIN
  IF p_decision NOT IN ('approved','rejected') THEN RAISE EXCEPTION 'invalid_decision'; END IF;
  SELECT * INTO v_actor FROM public.nanz_admin_accounts WHERE id=p_reviewer_account_id;
  IF NOT FOUND OR v_actor.access_role NOT IN ('owner','senior_recruiter') OR v_actor.must_change_credentials THEN
    RAISE EXCEPTION 'reviewer_not_authorized';
  END IF;
  SELECT * INTO v_review FROM public.nanz_recruiter_exam_reviews WHERE id=p_review_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'review_not_found'; END IF;
  IF v_review.status<>'pending' THEN RAISE EXCEPTION 'review_already_decided'; END IF;
  SELECT * INTO v_exam FROM public.nanz_recruiter_exam_attempts WHERE id=v_review.exam_attempt_id;
  IF NOT FOUND OR v_exam.passed IS NOT TRUE OR v_exam.score_percent<85 THEN RAISE EXCEPTION 'exam_not_eligible_for_approval'; END IF;
  SELECT * INTO v_profile FROM public.nanz_recruiter_profiles WHERE id=v_review.recruiter_id FOR UPDATE;
  IF NOT FOUND OR v_profile.status<>'exam_passed' THEN RAISE EXCEPTION 'profile_not_awaiting_review'; END IF;

  UPDATE public.nanz_recruiter_exam_reviews
  SET status=p_decision,reviewer_account_id=v_actor.id,reviewer_username=v_actor.username,
      reviewer_role=v_actor.access_role,reviewer_discord_id=v_actor.discord_user_id,
      decision_note=NULLIF(left(coalesce(p_decision_note,''),2000),''),reviewed_at=v_now
  WHERE id=v_review.id;

  IF p_decision='approved' THEN
    UPDATE public.nanz_recruiter_profiles
    SET status='recruiter',owner_approved_at=v_now,
        owner_approved_by=v_actor.username||' ('||v_actor.access_role||')',
        promotion_discord_synced_at=NULL,promotion_discord_sync_error=NULL,updated_at=v_now
    WHERE id=v_profile.id AND status='exam_passed';
    IF NOT FOUND THEN RAISE EXCEPTION 'profile_promotion_conflict'; END IF;
    v_action:='EXAM_REVIEW_APPROVED';
  ELSE
    UPDATE public.nanz_recruiter_profiles
    SET status='trainee',owner_approved_at=NULL,owner_approved_by=NULL,
        promotion_discord_synced_at=NULL,promotion_discord_sync_error=NULL,updated_at=v_now
    WHERE id=v_profile.id AND status='exam_passed';
    IF NOT FOUND THEN RAISE EXCEPTION 'profile_review_conflict'; END IF;
    v_action:='EXAM_REVIEW_REJECTED';
  END IF;

  INSERT INTO public.nanz_recruiter_audit_logs(actor_discord_id,action,target_ref,details,created_at)
  VALUES(
    coalesce(nullif(v_actor.discord_user_id,''),'admin:'||v_actor.username),v_action,v_profile.discord_user_id,
    jsonb_build_object('review_id',v_review.id,'exam_attempt_id',v_exam.id,'score_percent',v_exam.score_percent,
      'reviewer_username',v_actor.username,'reviewer_role',v_actor.access_role,'decision',p_decision,
      'note',NULLIF(left(coalesce(p_decision_note,''),2000),'')),v_now
  );
  RETURN jsonb_build_object('ok',true,'decision',p_decision,'profile_status',
    CASE WHEN p_decision='approved' THEN 'recruiter' ELSE 'trainee' END,
    'discord_role_sync_pending',p_decision='approved');
END;
$$;

REVOKE ALL ON FUNCTION public.nanz_recruiter_apply_exam_review(uuid,text,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.nanz_recruiter_apply_exam_review(uuid,text,uuid,text) TO service_role;
