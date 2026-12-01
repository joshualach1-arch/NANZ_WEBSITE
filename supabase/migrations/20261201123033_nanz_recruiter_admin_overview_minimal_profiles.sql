CREATE OR REPLACE FUNCTION public.nanz_admin_recruiter_academy_overview()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profiles jsonb;
  v_modules jsonb;
  v_module_attempts jsonb;
  v_exam_attempts jsonb;
  v_reviews jsonb;
  v_stats jsonb;
BEGIN
  SELECT coalesce(jsonb_agg(jsonb_build_object(
    'id',p.id,
    'discord_user_id',p.discord_user_id,
    'discord_username',p.discord_username,
    'status',p.status,
    'created_at',p.created_at,
    'updated_at',p.updated_at,
    'owner_approved_at',p.owner_approved_at,
    'owner_approved_by',p.owner_approved_by,
    'promotion_discord_synced_at',p.promotion_discord_synced_at,
    'promotion_discord_sync_error',p.promotion_discord_sync_error
  ) ORDER BY p.updated_at DESC),'[]'::jsonb)
  INTO v_profiles
  FROM public.nanz_recruiter_profiles p
  WHERE p.status IN ('trainee','exam_passed','promotion_pending','recruiter','senior_recruiter','suspended');

  SELECT coalesce(jsonb_agg(to_jsonb(m) ORDER BY m.sort_order),'[]'::jsonb)
  INTO v_modules
  FROM public.nanz_recruiter_modules m
  WHERE m.is_active = true;

  SELECT coalesce(jsonb_agg(to_jsonb(a) ORDER BY a.attempted_at DESC),'[]'::jsonb)
  INTO v_module_attempts
  FROM public.nanz_recruiter_module_attempts a
  JOIN public.nanz_recruiter_profiles p ON p.id=a.recruiter_id
  WHERE p.status IN ('trainee','exam_passed','promotion_pending','recruiter','senior_recruiter','suspended');

  SELECT coalesce(jsonb_agg(to_jsonb(e) ORDER BY e.submitted_at DESC),'[]'::jsonb)
  INTO v_exam_attempts
  FROM public.nanz_recruiter_exam_attempts e
  JOIN public.nanz_recruiter_profiles p ON p.id=e.recruiter_id
  WHERE p.status IN ('trainee','exam_passed','promotion_pending','recruiter','senior_recruiter','suspended');

  SELECT coalesce(jsonb_agg(to_jsonb(r) ORDER BY r.created_at DESC),'[]'::jsonb)
  INTO v_reviews
  FROM public.nanz_recruiter_exam_reviews r
  JOIN public.nanz_recruiter_profiles p ON p.id=r.recruiter_id
  WHERE p.status IN ('trainee','exam_passed','promotion_pending','recruiter','senior_recruiter','suspended');

  WITH active_module_count AS (
    SELECT count(*)::integer AS total_modules
    FROM public.nanz_recruiter_modules
    WHERE is_active=true
  ),
  profile_progress AS (
    SELECT
      p.id,
      p.status,
      count(DISTINCT a.module_slug) FILTER (WHERE a.passed=true AND m.is_active=true)::integer AS completed_modules,
      count(a.id)::integer AS total_module_attempts,
      (SELECT total_modules FROM active_module_count) AS total_modules
    FROM public.nanz_recruiter_profiles p
    LEFT JOIN public.nanz_recruiter_module_attempts a ON a.recruiter_id=p.id
    LEFT JOIN public.nanz_recruiter_modules m ON m.slug=a.module_slug
    WHERE p.status IN ('trainee','exam_passed','promotion_pending','recruiter','senior_recruiter','suspended')
    GROUP BY p.id,p.status
  )
  SELECT jsonb_build_object(
    'total_trainees',count(*) FILTER (WHERE status IN ('trainee','exam_passed','promotion_pending'))::integer,
    'training_in_progress',count(*) FILTER (WHERE status='trainee' AND total_module_attempts>0 AND completed_modules<total_modules)::integer,
    'not_started',count(*) FILTER (WHERE status='trainee' AND total_module_attempts=0)::integer,
    'modules_completed',count(*) FILTER (WHERE completed_modules=total_modules AND total_modules>0)::integer,
    'awaiting_approval',count(*) FILTER (WHERE status='exam_passed')::integer,
    'promotion_pending',count(*) FILTER (WHERE status='promotion_pending')::integer,
    'active_recruiters',count(*) FILTER (WHERE status IN ('recruiter','senior_recruiter'))::integer,
    'suspended',count(*) FILTER (WHERE status='suspended')::integer
  )
  INTO v_stats
  FROM profile_progress;

  RETURN jsonb_build_object(
    'stats',v_stats,
    'profiles',v_profiles,
    'modules',v_modules,
    'module_attempts',v_module_attempts,
    'exam_attempts',v_exam_attempts,
    'reviews',v_reviews,
    'generated_at',now()
  );
END;
$$;

REVOKE ALL ON FUNCTION public.nanz_admin_recruiter_academy_overview() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.nanz_admin_recruiter_academy_overview() TO service_role;
