import { useCallback, useEffect, useMemo, useState } from 'react';
import { Activity, Award, BookOpen, CheckCircle2, ChevronDown, Clock3, RefreshCw, Search, ShieldCheck, Users, type LucideIcon } from 'lucide-react';

type AuthRequest = (action: string, payload?: Record<string, string>) => Promise<any>;

type ModuleAttempt = {
  id: string;
  score_percent: number;
  passed: boolean;
  correct_count: number | null;
  total_questions: number | null;
  attempted_at: string;
  answers?: { items?: { question_index:number; question?:string; selected_answer?:string; selected_option:number }[] };
};

type ExamAnswerRecord = {
  knowledge?: {
    question_index: number;
    display_index: number;
    question?: string;
    selected_answer?: string;
    selected_option: number;
    points_awarded?: number;
    max_points?: number;
  }[];
  simulation?: {
    step_id: string;
    display_index: number;
    stage?: string;
    prompt?: string;
    selected_label?: string;
    selected_message?: string;
    applicant_reply?: string;
    points_awarded?: number;
    max_points?: number;
  }[];
  ticket_handling_assessment?: 'meets_owner_standard' | 'coaching_needed';
  ticket_handling_note?: string;
};

type ExamAttempt = {
  id: string;
  score_percent: number;
  passed: boolean;
  attempt_number: number;
  correct_count: number | null;
  total_questions: number | null;
  submitted_at: string;
  voided_at: string | null;
  voided_reason?: string | null;
  score_points?: number | null;
  max_score_points?: number | null;
  required_score_points?: number | null;
  knowledge_points?: number | null;
  simulation_points?: number | null;
  answers?: ExamAnswerRecord;
};

type ModuleProgress = {
  slug: string;
  title: string;
  sort_order: number;
  pass_percent: number;
  status: 'passed' | 'retry_or_incomplete' | 'not_started';
  passed: boolean;
  best_score_percent: number;
  latest_attempt: ModuleAttempt | null;
  attempts: ModuleAttempt[];
};

type AcademyRow = {
  profile: {
    id: string;
    discord_user_id: string;
    discord_username: string | null;
    status: string;
    created_at: string;
    updated_at: string;
    owner_approved_at: string | null;
    owner_approved_by: string | null;
    promotion_discord_synced_at: string | null;
    promotion_discord_sync_error: string | null;
  };
  completed_modules: number;
  total_modules: number;
  training_percent: number;
  module_progress: ModuleProgress[];
  module_attempts: ModuleAttempt[];
  exam_attempts: ExamAttempt[];
  latest_exam: ExamAttempt | null;
  latest_exam_review: {
    id: string;
    recruiter_id: string;
    exam_attempt_id: string;
    status: string;
    reviewer_username: string | null;
    reviewer_role: string | null;
    reviewer_discord_id: string | null;
    decision_note: string | null;
    created_at: string;
    reviewed_at: string | null;
  } | null;
  awaiting_approval: boolean;
};

type OverviewResponse = {
  stats: {
    total_trainees: number;
    training_in_progress: number;
    not_started: number;
    modules_completed: number;
    awaiting_approval: number;
    promotion_pending: number;
    active_recruiters: number;
    suspended: number;
  };
  modules: { slug: string; title: string; sort_order: number; pass_percent: number }[];
  items: AcademyRow[];
  generated_at: string;
};

const formatDate = (value?: string | null) => value
  ? new Date(value).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })
  : '—';

const statusLabel = (status: string) => (({
  trainee: 'In training',
  exam_passed: 'Awaiting approval',
  promotion_pending: 'Promotion pending',
  recruiter: 'Recruiter',
  senior_recruiter: 'Senior Recruiter',
  suspended: 'Suspended',
} as Record<string, string>)[status] || status.replace(/_/g, ' '));

const statusClass = (status: string) => (({
  trainee: 'training',
  exam_passed: 'awaiting',
  promotion_pending: 'pending',
  recruiter: 'recruiter',
  senior_recruiter: 'senior',
  suspended: 'suspended',
} as Record<string, string>)[status] || 'neutral');

function MetricCard({ icon: Icon, label, value, detail }: {
  icon: LucideIcon;
  label: string;
  value: number;
  detail: string;
}) {
  return (
    <article className="na-admin-metric-card">
      <div className="na-admin-metric-icon"><Icon size={17}/></div>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </article>
  );
}

export function RecruiterAcademyOverview({
  passkey,
  authRequest,
}: {
  passkey: string;
  authRequest: AuthRequest;
}) {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const result = await authRequest('academy_overview', { token: passkey });
      if (!result?.ok || !Array.isArray(result.items)) {
        throw new Error(result?.error || 'Academy overview response is invalid.');
      }
      setData(result as OverviewResponse);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Academy overview could not be loaded.');
    } finally {
      setLoading(false);
    }
  }, [authRequest, passkey]);

  useEffect(() => { void refresh(); }, [refresh]);

  const filteredItems = useMemo(() => {
    const rows = data?.items ?? [];
    const query = search.trim().toLowerCase();
    return rows.filter((item) => {
      const matchesSearch = !query
        || (item.profile.discord_username || '').toLowerCase().includes(query)
        || item.profile.discord_user_id.includes(query);
      const matchesFilter = filter === 'all'
        || (filter === 'training' && item.profile.status === 'trainee')
        || (filter === 'awaiting' && item.profile.status === 'exam_passed')
        || (filter === 'promotion' && item.profile.status === 'promotion_pending')
        || (filter === 'recruiter' && ['recruiter', 'senior_recruiter'].includes(item.profile.status))
        || (filter === 'suspended' && item.profile.status === 'suspended');
      return matchesSearch && matchesFilter;
    });
  }, [data, search, filter]);

  return (
    <section className="sa-section na-academy-overview">
      <div className="sa-section-head">
        <Users size={16}/>
        <b>Recruiter Administration</b>
        <small>Live Supabase overview</small>
        <button type="button" className="btn-pill" onClick={() => void refresh()} disabled={loading}>
          <RefreshCw size={13} className={loading ? 'na-admin-spin' : ''}/>
          {loading ? 'Loading…' : 'Refresh'}
        </button>
      </div>

      {error && <div className="sa-status err">{error}</div>}

      {data && (
        <>
          <div className="na-admin-overview-meta">
            <span>Last updated {formatDate(data.generated_at)}</span>
            <span>{data.items.length} profiles loaded</span>
          </div>

          <div className="na-admin-metrics-grid">
            <MetricCard icon={Users} label="TOTAL TRAINEES" value={data.stats.total_trainees} detail="Trainee, exam passed or promotion pending"/>
            <MetricCard icon={Activity} label="IN TRAINING" value={data.stats.training_in_progress} detail="At least one module passed"/>
            <MetricCard icon={BookOpen} label="NOT STARTED" value={data.stats.not_started} detail="No module has been passed"/>
            <MetricCard icon={CheckCircle2} label="4 / 4 MODULES" value={data.stats.modules_completed} detail="Final exam can be taken"/>
            <MetricCard icon={Clock3} label="AWAITING APPROVAL" value={data.stats.awaiting_approval} detail="Final exam review required"/>
            <MetricCard icon={Award} label="RECRUITERS" value={data.stats.active_recruiters} detail="Recruiter and Senior Recruiter"/>
          </div>

          <div className="na-admin-table-toolbar">
            <div className="na-admin-search">
              <Search size={15}/>
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search Discord username or ID…"/>
            </div>
            <div className="na-admin-filter">
              {[
                ['all', 'All'],
                ['training', 'In training'],
                ['awaiting', 'Awaiting approval'],
                ['promotion', 'Promotion pending'],
                ['recruiter', 'Recruiters'],
                ['suspended', 'Suspended'],
              ].map(([value, label]) => (
                <button key={value} type="button" className={filter === value ? 'active' : ''} onClick={() => setFilter(value)}>{label}</button>
              ))}
            </div>
          </div>

          <div className="na-admin-trainee-list">
            <div className="na-admin-list-heading">
              <span>TRAINEE</span><span>MODULES</span><span>FINAL EXAM</span><span>STATUS</span><span></span>
            </div>
            {filteredItems.length === 0 && <div className="sa-academy-empty">No profiles match this search or filter.</div>}
            {filteredItems.map((item) => {
              const isOpen = expandedId === item.profile.id;
              const exam = item.latest_exam;
              return (
                <div className={'na-admin-trainee-item '+(isOpen ? 'expanded' : '')} key={item.profile.id}>
                  <button type="button" className="na-admin-trainee-row" onClick={() => setExpandedId(isOpen ? null : item.profile.id)}>
                    <span className="na-admin-person">
                      <b>{item.profile.discord_username || 'Unknown Discord user'}</b>
                      <small>{item.profile.discord_user_id}</small>
                    </span>
                    <span className="na-admin-module-summary">
                      <b>{item.completed_modules}/{item.total_modules}</b>
                      <small>{item.training_percent}% complete</small>
                      <i><em style={{ width: item.training_percent + '%' }}/></i>
                    </span>
                    <span className="na-admin-exam-summary">
                      {exam
                        ? exam.score_points !== null && exam.score_points !== undefined
                          ? <><b>{exam.score_points} / {exam.max_score_points ?? 100} pts</b><small>Attempt #{exam.attempt_number}</small></>
                          : <><b>{Number(exam.score_percent).toFixed(1)}%</b><small>Legacy exam · Attempt #{exam.attempt_number}</small></>
                        : <><b>—</b><small>No final exam</small></>}
                    </span>
                    <span><em className={'na-admin-status-pill '+statusClass(item.profile.status)}>{statusLabel(item.profile.status)}</em></span>
                    <span className="na-admin-expand"><ChevronDown size={16}/></span>
                  </button>
                  {isOpen && (
                    <div className="na-admin-trainee-detail">
                      <div className="na-admin-detail-top">
                        <div><span>PROFILE CREATED</span><b>{formatDate(item.profile.created_at)}</b></div>
                        <div><span>LAST UPDATED</span><b>{formatDate(item.profile.updated_at)}</b></div>
                        <div><span>DISCORD SYNCHRONIZATION</span><b>{item.profile.promotion_discord_synced_at ? formatDate(item.profile.promotion_discord_synced_at) : item.profile.promotion_discord_sync_error ? 'Error: '+item.profile.promotion_discord_sync_error : 'Not completed / not required'}</b></div>
                      </div>

                      <div className="na-admin-detail-section">
                        <div className="na-admin-detail-title"><BookOpen size={15}/><b>Training Modules</b></div>
                        <div className="na-admin-module-detail-grid">
                          {item.module_progress.map((module) => (
                            <article key={module.slug} className={'na-admin-module-detail '+(module.passed ? 'passed' : '')}>
                              <div><span>MODULE {String(module.sort_order).padStart(2,'0')}</span><em>{module.passed ? 'PASSED' : module.status === 'not_started' ? 'NOT STARTED' : 'INCOMPLETE'}</em></div>
                              <b>{module.title}</b>
                              <strong>{module.latest_attempt ? Number(module.latest_attempt.score_percent).toFixed(0)+'%' : '—'}</strong>
                              <small>Best score {module.best_score_percent ? module.best_score_percent.toFixed(0)+'%' : '—'} · {module.attempts.length} attempts · Required {module.pass_percent}%</small>
                              {module.latest_attempt && <small>Last attempt {formatDate(module.latest_attempt.attempted_at)} · {module.latest_attempt.passed ? 'Passed' : 'Failed'}</small>}
                              {module.attempts.length > 0 && <details className="na-admin-module-history">
                                <summary>View attempt history ({module.attempts.length})</summary>
                                {module.attempts.map((attempt) => (
                                  <div className="na-admin-module-attempt-detail" key={attempt.id}>
                                    <div className="na-admin-module-attempt-row">
                                      <span>{formatDate(attempt.attempted_at)}</span>
                                      <b>{Number(attempt.score_percent).toFixed(0)}%</b>
                                      <em className={attempt.passed ? 'passed' : 'failed'}>{attempt.passed ? 'PASSED' : 'FAILED'}</em>
                                      <small>{attempt.correct_count ?? '—'}/{attempt.total_questions ?? '—'} correct</small>
                                    </div>
                                    {attempt.answers?.items && <details className="na-admin-module-answer-details">
                                      <summary>View selected answers</summary>
                                      {attempt.answers.items.map((answer) => (
                                        <div key={answer.question_index}>
                                          <b>Q{answer.question_index+1}</b>
                                          <span>{answer.question || 'Question'}</span>
                                          <small>{answer.selected_answer || ('Option '+String.fromCharCode(65+answer.selected_option))}</small>
                                        </div>
                                      ))}
                                    </details>}
                                  </div>
                                ))}
                              </details>}
                            </article>
                          ))}
                        </div>
                      </div>

                      <div className="na-admin-detail-section">
                        <div className="na-admin-detail-title"><Award size={15}/><b>Final Examination History</b><small>{item.exam_attempts.length} recorded attempts</small></div>
                        {item.exam_attempts.length === 0 && <div className="sa-academy-empty">No final examination submitted yet.</div>}
                        {item.exam_attempts.map((attempt) => (
                          <article className={'na-admin-exam-attempt '+(attempt.voided_at ? 'voided' : '')} key={attempt.id}>
                            <div className="na-admin-exam-head">
                              <b>Attempt #{attempt.attempt_number} {attempt.voided_at ? '· ARCHIVED' : ''}</b>
                              <strong>{attempt.score_points !== null && attempt.score_points !== undefined ? attempt.score_points+' / '+(attempt.max_score_points ?? 100)+' pts' : Number(attempt.score_percent).toFixed(1)+'% · legacy'}</strong>
                              <em className={'na-admin-status-pill '+(attempt.voided_at ? 'neutral' : attempt.passed ? 'recruiter' : 'suspended')}>{attempt.voided_at ? 'VOIDED' : attempt.passed ? 'PASSED' : 'FAILED'}</em>
                              <small>{formatDate(attempt.submitted_at)}</small>
                            </div>
                            {attempt.score_points !== null && attempt.score_points !== undefined ? <div className="na-admin-exam-breakdown">
                              <span>Knowledge {attempt.knowledge_points ?? 0}/60</span>
                              <span>Ticket simulation {attempt.simulation_points ?? 0}/40</span>
                              <span>Pass mark {attempt.required_score_points ?? 85}/100</span>
                            </div> : <div className="na-admin-exam-breakdown legacy"><span>Legacy percentage exam · {attempt.correct_count ?? '—'}/{attempt.total_questions ?? '—'} correct</span></div>}
                            {attempt.voided_reason && <small className="na-admin-void-reason">Owner reset: {attempt.voided_reason}</small>}
                            <details>
                              <summary>View answer and ticket decisions · {(attempt.answers?.knowledge||[]).filter(answer=>answer.is_correct===false).length} wrong answers</summary>
                              {(attempt.answers?.knowledge || []).map((answer) => (
                                <div className="na-admin-answer-row" key={'k'+answer.display_index}>
                                  <b>Knowledge Q{answer.display_index+1}</b><span>{answer.question}<small className={answer.is_correct===undefined?'':answer.is_correct?'is-correct':'is-incorrect'}>{answer.is_correct===undefined?'Selected: ':'Selected · '+(answer.is_correct?'CORRECT':'INCORRECT')+' · '}{answer.selected_answer}</small>{answer.is_correct===false&&<small className="na-admin-correct-answer">Correct answer: {answer.correct_answer||'Not available in this legacy attempt'}</small>}</span><strong>{answer.points_awarded ?? 0}/{answer.max_points ?? 4} pts</strong>
                                </div>
                              ))}
                              {(attempt.answers?.simulation || []).map((answer) => (
                                <div className="na-admin-answer-row simulation" key={answer.step_id}>
                                  <b>{answer.stage || answer.step_id}</b><span>{answer.prompt}</span><small>{answer.selected_label || answer.selected_message} · Applicant: {answer.applicant_reply}</small><strong>{answer.points_awarded ?? 0}/{answer.max_points ?? 8} pts</strong>
                                </div>
                              ))}
                              {attempt.answers?.ticket_handling_note && <div className="na-admin-owner-note"><b>Simulated Owner assessment</b><p>{attempt.answers.ticket_handling_assessment==='meets_owner_standard'?'Handover approved':'Coaching required'} · {attempt.answers.ticket_handling_note}</p></div>}
                            </details>
                            {item.latest_exam_review?.exam_attempt_id === attempt.id && item.latest_exam_review && (
                              <div className="na-admin-review-decision">
                                <b>Leadership review: {item.latest_exam_review.status.toUpperCase()}</b>
                                <span>{item.latest_exam_review.reviewer_username || 'No reviewer'} · {item.latest_exam_review.reviewer_role || '—'} · {formatDate(item.latest_exam_review.reviewed_at || item.latest_exam_review.created_at)}</span>
                                {item.latest_exam_review.decision_note && <p>{item.latest_exam_review.decision_note}</p>}
                              </div>
                            )}
                          </article>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {!data && loading && <div className="sa-academy-empty">Loading live Recruiter Academy data…</div>}
    </section>
  );
}
