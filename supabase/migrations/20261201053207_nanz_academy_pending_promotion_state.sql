ALTER TABLE public.nanz_recruiter_profiles
  DROP CONSTRAINT IF EXISTS nanz_recruiter_profiles_status_check;
ALTER TABLE public.nanz_recruiter_profiles
  ADD CONSTRAINT nanz_recruiter_profiles_status_check
  CHECK (status IN ('trainee','exam_passed','promotion_pending','recruiter','senior_recruiter','suspended'));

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
    SET status='promotion_pending',owner_approved_at=v_now,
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
    CASE WHEN p_decision='approved' THEN 'promotion_pending' ELSE 'trainee' END,
    'discord_role_sync_pending',p_decision='approved');
END;
$$;

REVOKE ALL ON FUNCTION public.nanz_recruiter_apply_exam_review(uuid,text,uuid,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.nanz_recruiter_apply_exam_review(uuid,text,uuid,text) TO service_role;
