ALTER TABLE public.nanz_recruiter_exam_attempts
  ADD COLUMN IF NOT EXISTS score_points integer,
  ADD COLUMN IF NOT EXISTS max_score_points integer,
  ADD COLUMN IF NOT EXISTS required_score_points integer,
  ADD COLUMN IF NOT EXISTS knowledge_points integer,
  ADD COLUMN IF NOT EXISTS simulation_points integer;

CREATE OR REPLACE FUNCTION public.nanz_recruiter_save_exam_points_attempt(
  p_recruiter_id uuid,
  p_exam_session_id uuid,
  p_knowledge_correct integer,
  p_scenario_points integer,
  p_score_points integer,
  p_max_score_points integer,
  p_required_score_points integer,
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
  v_active_attempt_count integer;
  v_score_percent numeric(5,2);
  v_passed boolean;
  v_exam_id uuid;
  v_review_id uuid;
  v_now timestamptz := now();
  v_completed_count integer;
  v_active_module_count integer;
BEGIN
  IF p_total_questions <> 20
     OR p_max_score_points <> 100
     OR p_required_score_points <> 85
     OR p_knowledge_correct < 0 OR p_knowledge_correct > 15
     OR p_scenario_points < 0 OR p_scenario_points > 40
     OR p_score_points < 0 OR p_score_points > 100
     OR p_score_points <> (p_knowledge_correct * 4 + p_scenario_points)
     OR jsonb_typeof(coalesce(p_answers, '{}'::jsonb)) <> 'object' THEN
    RAISE EXCEPTION 'invalid_exam_points_payload';
  END IF;

  SELECT * INTO v_profile
  FROM public.nanz_recruiter_profiles
  WHERE id = p_recruiter_id
  FOR UPDATE;

  IF NOT FOUND OR v_profile.status <> 'trainee' THEN
    RAISE EXCEPTION 'profile_not_exam_eligible';
  END IF;

  SELECT * INTO v_session
  FROM public.nanz_recruiter_exam_sessions
  WHERE id = p_exam_session_id AND recruiter_id = p_recruiter_id
  FOR UPDATE;

  IF NOT FOUND OR v_session.submitted_at IS NOT NULL OR v_session.expires_at <= v_now THEN
    RAISE EXCEPTION 'invalid_or_expired_exam';
  END IF;

  IF cardinality(v_session.question_order) <> 15 THEN
    RAISE EXCEPTION 'exam_session_mismatch';
  END IF;

  SELECT count(*)::integer INTO v_active_module_count
  FROM public.nanz_recruiter_modules
  WHERE is_active = true;

  SELECT count(DISTINCT a.module_slug)::integer INTO v_completed_count
  FROM public.nanz_recruiter_module_attempts a
  JOIN public.nanz_recruiter_modules m ON m.slug = a.module_slug
  WHERE a.recruiter_id = p_recruiter_id
    AND a.passed = true
    AND m.is_active = true;

  IF v_completed_count < v_active_module_count THEN
    RAISE EXCEPTION 'modules_incomplete';
  END IF;

  SELECT count(*)::integer INTO v_active_attempt_count
  FROM public.nanz_recruiter_exam_attempts
  WHERE recruiter_id = p_recruiter_id
    AND voided_at IS NULL;

  IF v_active_attempt_count >= 3 THEN
    RAISE EXCEPTION 'owner_unlock_required';
  END IF;

  SELECT * INTO v_latest
  FROM public.nanz_recruiter_exam_attempts
  WHERE recruiter_id = p_recruiter_id
    AND voided_at IS NULL
  ORDER BY attempt_number DESC
  LIMIT 1;

  IF FOUND AND v_latest.passed THEN
    RAISE EXCEPTION 'already_passed';
  END IF;

  IF FOUND AND NOT v_latest.passed
     AND v_latest.submitted_at > v_now - interval '10 minutes' THEN
    RAISE EXCEPTION 'retry_locked';
  END IF;

  SELECT coalesce(max(attempt_number), 0) + 1
  INTO v_attempt_number
  FROM public.nanz_recruiter_exam_attempts
  WHERE recruiter_id = p_recruiter_id;

  v_score_percent := round((p_score_points::numeric / p_max_score_points::numeric) * 100, 2);
  v_passed := p_score_points >= p_required_score_points;

  INSERT INTO public.nanz_recruiter_exam_attempts (
    recruiter_id, score_percent, passed, answers, attempt_number,
    correct_count, total_questions, submitted_at,
    score_points, max_score_points, required_score_points,
    knowledge_points, simulation_points
  ) VALUES (
    p_recruiter_id, v_score_percent, v_passed, p_answers, v_attempt_number,
    p_knowledge_correct, p_total_questions, v_now,
    p_score_points, p_max_score_points, p_required_score_points,
    p_knowledge_correct * 4, p_scenario_points
  )
  RETURNING id INTO v_exam_id;

  UPDATE public.nanz_recruiter_exam_sessions
  SET submitted_at = v_now
  WHERE id = p_exam_session_id;

  IF v_passed THEN
    UPDATE public.nanz_recruiter_profiles
    SET status = 'exam_passed',
        owner_notified_at = NULL,
        updated_at = v_now
    WHERE id = p_recruiter_id;

    INSERT INTO public.nanz_recruiter_exam_reviews (
      recruiter_id, exam_attempt_id, status, created_at
    ) VALUES (
      p_recruiter_id, v_exam_id, 'pending', v_now
    )
    RETURNING id INTO v_review_id;
  END IF;

  RETURN jsonb_build_object(
    'ok', true,
    'exam_attempt_id', v_exam_id,
    'review_id', v_review_id,
    'attempt_number', v_attempt_number,
    'score_points', p_score_points,
    'max_score_points', p_max_score_points,
    'required_score_points', p_required_score_points,
    'knowledge_points', p_knowledge_correct * 4,
    'simulation_points', p_scenario_points,
    'knowledge_correct', p_knowledge_correct,
    'knowledge_total', 15,
    'simulation_decisions', 5,
    'passed', v_passed
  );
END;
$$;

REVOKE ALL ON FUNCTION public.nanz_recruiter_save_exam_points_attempt(uuid,uuid,integer,integer,integer,integer,integer,integer,jsonb)
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.nanz_recruiter_save_exam_points_attempt(uuid,uuid,integer,integer,integer,integer,integer,integer,jsonb)
  TO service_role;
