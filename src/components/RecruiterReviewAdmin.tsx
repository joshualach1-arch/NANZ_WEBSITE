import { useCallback, useEffect, useMemo, useState } from 'react';
import { Award, CheckCircle2, Clock3, RefreshCw, ShieldCheck, UserPlus, XCircle } from 'lucide-react';

type AuthRequest = (action: string, payload?: Record<string, string>) => Promise<any>;

type ReviewItem = {
  id: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  created_at: string;
  reviewed_at: string | null;
  reviewer_username: string | null;
  reviewer_role: string | null;
  decision_note: string | null;
  profile: {
    discord_user_id: string;
    discord_username: string | null;
    status: string;
  };
  exam: {
    score_percent: number;
    score_points?: number;
    max_score_points?: number;
    required_score_points?: number;
    knowledge_points?: number;
    simulation_points?: number;
    passed: boolean;
    attempt_number: number;
    correct_count: number;
    total_questions: number;
    submitted_at: string;
    answers?: {
      knowledge?: { question_index:number; display_index:number; question?:string; choices?:string[]; selected_option:number; selected_answer?:string; correct_option?:number; correct_answer?:string; is_correct?:boolean; points_awarded?:number; max_points?:number }[];
      simulation?: { step_id:string; display_index:number; stage?:string; prompt?:string; incoming?:string; options?:string[]; selected_option:number; selected_label?:string; selected_message?:string; applicant_reply?:string; points_awarded?:number; max_points?:number }[];
      ticket_handling_assessment?: 'meets_owner_standard'|'coaching_needed';
      ticket_handling_note?: string;
    };
  };
};

const dateLabel = (value: string) => new Date(value).toLocaleString(undefined, {
  dateStyle: 'medium',
  timeStyle: 'short',
});

export function RecruiterReviewAdmin({
  passkey,
  accessRole,
  authRequest,
}: {
  passkey: string;
  accessRole: 'owner' | 'senior_recruiter';
  authRequest: AuthRequest;
}) {
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [busyReview, setBusyReview] = useState<string | null>(null);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<{ ok: string | null; err: string | null }>({ ok: null, err: null });

  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newDiscordId, setNewDiscordId] = useState('');
  const [creating, setCreating] = useState(false);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    try {
      const data = await authRequest('review_queue', { token: passkey });
      setItems(Array.isArray(data?.items) ? data.items : []);
      setStatus({ ok: null, err: null });
    } catch (error) {
      setStatus({ ok: null, err: error instanceof Error ? error.message : 'Review queue could not be loaded.' });
    } finally {
      setLoading(false);
    }
  }, [authRequest, passkey]);

  useEffect(() => { void loadQueue(); }, [loadQueue]);

  const pending = useMemo(() => items.filter((item) => item.status === 'pending'), [items]);
  const history = useMemo(() => items.filter((item) => item.status !== 'pending'), [items]);

  const decide = async (item: ReviewItem, decision: 'approved' | 'rejected') => {
    setBusyReview(item.id);
    setStatus({ ok: null, err: null });
    try {
      const data = await authRequest('review_decide', {
        token: passkey,
        review_id: item.id,
        decision,
        note: notes[item.id] ?? '',
      });
      setStatus({
        ok: decision === 'approved'
          ? 'Exam approved. Discord role synchronization is now pending.'
          : 'Promotion declined. The exam record has been preserved.',
        err: null,
      });
      await loadQueue();
    } catch (error) {
      setStatus({ ok: null, err: error instanceof Error ? error.message : 'The review decision could not be saved.' });
    } finally {
      setBusyReview(null);
    }
  };

  const createReviewer = async () => {
    setCreating(true);
    setStatus({ ok: null, err: null });
    try {
      await authRequest('create_reviewer', {
        token: passkey,
        username: newUsername.trim(),
        password: newPassword,
        discord_user_id: newDiscordId.trim(),
      });
      setNewUsername('');
      setNewPassword('');
      setNewDiscordId('');
      setStatus({ ok: 'Senior Recruiter account created. Share the temporary credentials securely.', err: null });
    } catch (error) {
      setStatus({ ok: null, err: error instanceof Error ? error.message : 'Senior Recruiter account could not be created.' });
    } finally {
      setCreating(false);
    }
  };

  const ReviewCard = ({ item, isPending }: { item: ReviewItem; isPending: boolean }) => {
    const knowledgeAnswers = item.exam.answers?.knowledge ?? [];
    const simulationAnswers = item.exam.answers?.simulation ?? [];
    const answerLetter = (value: number) => String.fromCharCode(65 + value);
    const incorrectKnowledgeCount = knowledgeAnswers.filter((answer) => answer.is_correct === false).length;
    return (
      <article className="sa-academy-review-card" key={item.id}>
        <div className="sa-academy-review-top">
          <div>
            <b>{item.profile.discord_username || 'NANZ Trainee'}</b>
            <small>Discord ID · {item.profile.discord_user_id}</small>
          </div>
          <span className={'sa-academy-review-state ' + (item.status === 'approved' ? 'approved' : item.status === 'rejected' ? 'rejected' : item.status === 'cancelled' ? 'cancelled' : 'pending')}>
            {item.status === 'pending' ? 'AWAITING REVIEW' : item.status.toUpperCase()}
          </span>
        </div>
        {item.exam.score_points !== undefined && item.exam.score_points !== null ? (
          <>
            <div className="sa-academy-review-metrics sa-academy-review-points">
              <div><strong>{item.exam.score_points} / {item.exam.max_score_points ?? 100}</strong><small>TOTAL POINTS</small></div>
              <div><strong>{item.exam.knowledge_points ?? 0} / 60</strong><small>KNOWLEDGE</small></div>
              <div><strong>{item.exam.simulation_points ?? 0} / 40</strong><small>TICKET SIMULATION</small></div>
            </div>
            <div className="sa-academy-review-meta">
              <span>Pass mark · {item.exam.required_score_points ?? 85} / 100 points</span>
              <span>Attempt #{item.exam.attempt_number}</span>
            </div>
          </>
        ) : (
          <>
            <div className="sa-academy-review-metrics sa-academy-review-points sa-academy-review-legacy">
              <div><strong>{Number(item.exam.score_percent).toFixed(1)}%</strong><small>LEGACY PERCENTAGE SCORE</small></div>
              <div><strong>{item.exam.correct_count} / {item.exam.total_questions}</strong><small>CORRECT ANSWERS</small></div>
              <div><strong>#{item.exam.attempt_number}</strong><small>ATTEMPT</small></div>
            </div>
            <div className="sa-academy-review-meta">
              <span>Legacy percentage-based examination</span>
              <span>Submitted {dateLabel(item.exam.submitted_at)}</span>
            </div>
          </>
        )}
        <div className="sa-academy-review-meta">
          <span><Clock3 size={13}/> Submitted {dateLabel(item.exam.submitted_at)}</span>
          <span>Review opened {dateLabel(item.created_at)}</span>
        </div>
        {(knowledgeAnswers.length > 0 || simulationAnswers.length > 0) && (
          <details className="sa-academy-answer-details">
            <summary>View saved answer record ({knowledgeAnswers.length} knowledge · {simulationAnswers.length} ticket decisions · {incorrectKnowledgeCount} wrong answers)</summary>
            {knowledgeAnswers.length > 0 && <div className="sa-academy-answer-record">
              <b className="sa-academy-answer-section">KNOWLEDGE ASSESSMENT</b>
              {knowledgeAnswers.map((answer) => (
                <div key={'k-'+answer.display_index}>
                  <b>Q{answer.question_index + 1}</b>
                  <span>{answer.question || 'Question record'}</span>
                  <small className={answer.is_correct===undefined?'':answer.is_correct?'is-correct':'is-incorrect'}>{answer.is_correct===undefined?'Selected: ':'Selected · '+(answer.is_correct?'CORRECT':'INCORRECT')+' · '}{answer.selected_answer || ('Option ' + answerLetter(answer.selected_option))} · {answer.points_awarded ?? 0} / {answer.max_points ?? 4} pts</small>{answer.is_correct===false&&<small className="sa-academy-correct-answer">Correct answer: {answer.correct_answer || (answer.correct_option!==undefined?'Option '+answerLetter(answer.correct_option):'Not available in this legacy attempt')}</small>}
                </div>
              ))}
            </div>}
            {item.exam.answers?.ticket_handling_assessment && <div className={'sa-academy-owner-assessment '+(item.exam.answers.ticket_handling_assessment==='meets_owner_standard'?'approved':'coaching')}><b>SIMULATED OWNER ASSESSMENT · {item.exam.answers.ticket_handling_assessment==='meets_owner_standard'?'HANDOVER APPROVED':'COACHING REQUIRED'}</b><small>{item.exam.answers.ticket_handling_note}</small></div>}
            {simulationAnswers.length > 0 && <div className="sa-academy-simulation-record">
              <b className="sa-academy-answer-section">LIVE TICKET SIMULATION</b>
              {simulationAnswers.map((answer) => (
                <div key={answer.step_id}>
                  <span className="sa-academy-sim-stage">{answer.stage || answer.step_id}</span>
                  <b>{answer.prompt || 'Decision'}</b>
                  <small>Selected: {answer.selected_label || answer.selected_message || ('Option ' + answerLetter(answer.selected_option))} · {answer.points_awarded ?? 0} / {answer.max_points ?? 8} pts</small>
                  {answer.applicant_reply && <p>Applicant reply: {answer.applicant_reply}</p>}
                </div>
              ))}
            </div>}
          </details>
        )}
        {isPending ? (
          <div className="sa-academy-review-actions">
            <label>
              Review note (optional)
              <textarea
                value={notes[item.id] ?? ''}
                onChange={(event) => setNotes((current) => ({ ...current, [item.id]: event.target.value }))}
                maxLength={2000}
                placeholder="Reasoning, conditions or notes for the audit record…"
              />
            </label>
            <div>
              <button type="button" className="btn-pill active" disabled={busyReview === item.id} onClick={() => void decide(item, 'approved')}>
                <CheckCircle2 size={14}/> {busyReview === item.id ? 'Saving…' : 'Approve promotion'}
              </button>
              <button type="button" className="btn-pill" disabled={busyReview === item.id} onClick={() => void decide(item, 'rejected')}>
                <XCircle size={14}/> Reject
              </button>
            </div>
          </div>
        ) : (
          <div className="sa-academy-review-meta sa-academy-review-decision">
            <span>Reviewed by {item.reviewer_username || 'staff'} · {item.reviewer_role || 'reviewer'}</span>
            {item.reviewed_at && <span>{dateLabel(item.reviewed_at)}</span>}
            {item.decision_note && <p>{item.decision_note}</p>}
            {item.status === 'approved' && (
              <span className="sa-academy-sync-state">
                {item.profile.status === 'recruiter' ? 'Discord role synchronized' : 'Discord role synchronization pending'}
              </span>
            )}
          </div>
        )}
      </article>
    );
  };

  return (
    <section className="sa-section sa-academy-admin">
      <div className="sa-section-head">
        <ShieldCheck size={16}/>
        <b>Recruiter Academy · Final Exam Reviews</b>
        <small>{accessRole === 'owner' ? 'Owner access' : 'Senior Recruiter access'}</small>
        <button type="button" className="btn-pill" onClick={() => void loadQueue()} disabled={loading}>
          <RefreshCw size={13}/> {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </div>
      {(status.ok || status.err) && <div className={status.err ? 'sa-status err' : 'sa-status ok'}>{status.err ?? status.ok}</div>}

      <div className="sa-academy-queue-heading">
        <div><b>Pending approvals</b><small>Only exams with a server-confirmed score of at least 85% appear here.</small></div>
        <strong>{pending.length}</strong>
      </div>
      {pending.length === 0 && !loading && <div className="sa-academy-empty">No final exams are waiting for approval.</div>}
      {pending.map((item) => <ReviewCard key={item.id} item={item} isPending/>)}

      {history.length > 0 && (
        <details className="sa-academy-history">
          <summary>Review history ({history.length})</summary>
          {history.map((item) => <ReviewCard key={item.id} item={item} isPending={false}/>)}
        </details>
      )}

      {accessRole === 'owner' && (
        <div className="sa-academy-create-reviewer">
          <div className="sa-section-head"><UserPlus size={16}/><b>Create Senior Recruiter access</b><small>Owner only</small></div>
          <p>Each Senior Recruiter account is bound to the Discord user ID entered here. The reviewer must sign in with that Discord account and change the temporary password on first login.</p>
          <div className="sa-form-row">
            <input value={newUsername} onChange={(event) => setNewUsername(event.target.value)} placeholder="Senior Recruiter username" autoComplete="off"/>
            <input value={newDiscordId} onChange={(event) => setNewDiscordId(event.target.value)} placeholder="Discord user ID"/>
            <input value={newPassword} onChange={(event) => setNewPassword(event.target.value)} placeholder="Temporary password" type="password" autoComplete="new-password"/>
            <button type="button" className="btn-pill active" disabled={creating || !newUsername.trim() || !newDiscordId.trim() || newPassword.length < 14} onClick={() => void createReviewer()}>
              {creating ? 'Creating…' : 'Create Senior Recruiter'}
            </button>
          </div>
          <small className="sa-note">Password: at least 14 characters with uppercase, lowercase, a number and a symbol. Keep it private and share it directly with the reviewer.</small>
        </div>
      )}
      <div className="sa-academy-policy-note">
        <Award size={15}/>
        <span>Owner and Senior Recruiter may approve or reject final exam promotions. Only the Owner can create Senior Recruiter accounts and manage the wider staff dashboard.</span>
      </div>
    </section>
  );
}
