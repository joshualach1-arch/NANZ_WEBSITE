ALTER TABLE public.nanz_recruiter_exam_attempts
  ADD COLUMN IF NOT EXISTS voided_at timestamptz,
  ADD COLUMN IF NOT EXISTS voided_by text,
  ADD COLUMN IF NOT EXISTS voided_reason text;

ALTER TABLE public.nanz_recruiter_exam_reviews
  DROP CONSTRAINT IF EXISTS nanz_recruiter_exam_reviews_status_check;
ALTER TABLE public.nanz_recruiter_exam_reviews
  ADD CONSTRAINT nanz_recruiter_exam_reviews_status_check
  CHECK (status IN ('pending','approved','rejected','cancelled'));

CREATE INDEX IF NOT EXISTS nanz_recruiter_exam_attempts_active_idx
  ON public.nanz_recruiter_exam_attempts(recruiter_id,attempt_number DESC)
  WHERE voided_at IS NULL;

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
SET search_path=public
AS $$
DECLARE
  v_profile public.nanz_recruiter_profiles%ROWTYPE;
  v_latest public.nanz_recruiter_exam_attempts%ROWTYPE;
  v_session public.nanz_recruiter_exam_sessions%ROWTYPE;
  v_attempt_number integer;
  v_active_attempt_count integer;
  v_score numeric(5,2);
  v_passed boolean;
  v_exam_id uuid;
  v_review_id uuid;
  v_now timestamptz:=now();
  v_completed_count integer;
  v_active_count integer;
BEGIN
  IF p_total_questions IS NULL OR p_total_questions<=0
     OR p_correct_count IS NULL OR p_correct_count<0 OR p_correct_count>p_total_questions
     OR jsonb_typeof(coalesce(p_answers,'{}'::jsonb))<>'object' THEN
    RAISE EXCEPTION 'invalid_exam_payload';
  END IF;

  SELECT * INTO v_profile FROM public.nanz_recruiter_profiles WHERE id=p_recruiter_id FOR UPDATE;
  IF NOT FOUND OR v_profile.status<>'trainee' THEN RAISE EXCEPTION 'profile_not_exam_eligible'; END IF;

  SELECT * INTO v_session FROM public.nanz_recruiter_exam_sessions
  WHERE id=p_exam_session_id AND recruiter_id=p_recruiter_id FOR UPDATE;
  IF NOT FOUND OR v_session.submitted_at IS NOT NULL OR v_session.expires_at<=v_now THEN
    RAISE EXCEPTION 'invalid_or_expired_exam';
  END IF;
  IF cardinality(v_session.question_order)<>p_total_questions THEN RAISE EXCEPTION 'exam_session_mismatch'; END IF;

  SELECT count(*)::integer INTO v_active_count FROM public.nanz_recruiter_modules WHERE is_active=true;
  SELECT count(DISTINCT a.module_slug)::integer INTO v_completed_count
  FROM public.nanz_recruiter_module_attempts a
  JOIN public.nanz_recruiter_modules m ON m.slug=a.module_slug
  WHERE a.recruiter_id=p_recruiter_id AND a.passed=true AND m.is_active=true;
  IF v_completed_count<v_active_count THEN RAISE EXCEPTION 'modules_incomplete'; END IF;

  SELECT count(*)::integer INTO v_active_attempt_count
  FROM public.nanz_recruiter_exam_attempts
  WHERE recruiter_id=p_recruiter_id AND voided_at IS NULL;
  IF v_active_attempt_count>=3 THEN RAISE EXCEPTION 'owner_unlock_required'; END IF;

  SELECT * INTO v_latest FROM public.nanz_recruiter_exam_attempts
  WHERE recruiter_id=p_recruiter_id AND voided_at IS NULL
  ORDER BY attempt_number DESC LIMIT 1;
  IF FOUND AND v_latest.passed THEN RAISE EXCEPTION 'already_passed'; END IF;
  IF FOUND AND NOT v_latest.passed AND v_latest.submitted_at>v_now-interval '10 minutes' THEN
    RAISE EXCEPTION 'retry_locked';
  END IF;

  SELECT coalesce(max(attempt_number),0)+1 INTO v_attempt_number
  FROM public.nanz_recruiter_exam_attempts WHERE recruiter_id=p_recruiter_id;

  v_score:=round((p_correct_count::numeric/p_total_questions::numeric)*100,2);
  v_passed:=v_score>=85;

  INSERT INTO public.nanz_recruiter_exam_attempts(
    recruiter_id,score_percent,passed,answers,attempt_number,correct_count,total_questions,submitted_at
  ) VALUES (
    p_recruiter_id,v_score,v_passed,p_answers,v_attempt_number,p_correct_count,p_total_questions,v_now
  ) RETURNING id INTO v_exam_id;

  UPDATE public.nanz_recruiter_exam_sessions SET submitted_at=v_now WHERE id=p_exam_session_id;

  IF v_passed THEN
    UPDATE public.nanz_recruiter_profiles
    SET status='exam_passed',owner_notified_at=NULL,updated_at=v_now
    WHERE id=p_recruiter_id;
    INSERT INTO public.nanz_recruiter_exam_reviews(recruiter_id,exam_attempt_id,status,created_at)
    VALUES(p_recruiter_id,v_exam_id,'pending',v_now)
    RETURNING id INTO v_review_id;
  END IF;

  RETURN jsonb_build_object('ok',true,'exam_attempt_id',v_exam_id,'review_id',v_review_id,
    'attempt_number',v_attempt_number,'score_percent',v_score,'passed',v_passed,'required_percent',85,
    'correct_count',p_correct_count,'total_questions',p_total_questions);
END;
$$;

REVOKE ALL ON FUNCTION public.nanz_recruiter_save_exam_attempt(uuid,uuid,integer,integer,jsonb) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.nanz_recruiter_save_exam_attempt(uuid,uuid,integer,integer,jsonb) TO service_role;
