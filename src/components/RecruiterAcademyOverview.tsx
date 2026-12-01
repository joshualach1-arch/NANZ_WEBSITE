import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, Award, ArrowUpRight, BadgeCheck, BookOpen, CalendarDays, CheckCircle2,
  ChevronRight, CircleCheck, CircleX, Clock3, ClipboardCheck, Eye, FileCheck2,
  GraduationCap, History, RefreshCw, Search, ShieldCheck, Sparkles, Trophy,
  UserRound, Users, X, Zap
} from 'lucide-react';

type AuthRequest = (action: string, payload?: Record<string, string>) => Promise<any>;
type ReviewRecord = {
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
};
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
    question_index:number; display_index:number; question?:string; choices?:string[];
    selected_answer?:string; selected_option:number; correct_option?:number;
    correct_answer?:string; is_correct?:boolean; points_awarded?:number; max_points?:number;
  }[];
  simulation?: {
    step_id:string; display_index:number; stage?:string; prompt?:string; incoming?:string;
    options?:string[]; selected_option:number; selected_label?:string; selected_message?:string;
    applicant_reply?:string; points_awarded?:number; max_points?:number;
  }[];
  ticket_handling_assessment?: 'meets_owner_standard'|'coaching_needed';
  ticket_handling_note?: string;
};
type ExamAttempt = {
  id:string; score_percent:number; passed:boolean; attempt_number:number;
  correct_count:number|null; total_questions:number|null; submitted_at:string;
  voided_at:string|null; voided_reason?:string|null; score_points?:number|null;
  max_score_points?:number|null; required_score_points?:number|null;
  knowledge_points?:number|null; simulation_points?:number|null;
  answers?:ExamAnswerRecord; review?:ReviewRecord|null;
};
type ModuleProgress = {
  slug:string; title:string; sort_order:number; pass_percent:number;
  status:'passed'|'retry_or_incomplete'|'not_started'; passed:boolean;
  best_score_percent:number; latest_attempt:ModuleAttempt|null; attempts:ModuleAttempt[];
};
type AcademyRow = {
  profile:{
    id:string; discord_user_id:string; discord_username:string|null;
    discord_display_name?:string|null; avatar_url?:string|null; status:string;
    created_at:string; updated_at:string; owner_approved_at:string|null;
    owner_approved_by:string|null; promotion_discord_synced_at:string|null;
    promotion_discord_sync_error:string|null;
  };
  completed_modules:number; total_modules:number; training_percent:number;
  module_progress:ModuleProgress[]; module_attempts:ModuleAttempt[];
  exam_attempts:ExamAttempt[]; exam_reviews:ReviewRecord[];
  latest_exam:ExamAttempt|null; latest_exam_review:ReviewRecord|null;
  awaiting_approval:boolean;
};
type OverviewResponse = {
  stats:{total_trainees:number;training_in_progress:number;not_started:number;
    modules_completed:number;awaiting_approval:number;promotion_pending:number;
    active_recruiters:number;suspended:number};
  modules:{slug:string;title:string;sort_order:number;pass_percent:number}[];
  items:AcademyRow[]; generated_at:string;
};
type ModalTab = 'overview'|'training'|'exams'|'history';
type MetricProps = {icon:typeof Users;label:string;value:string|number;detail:string;tone?:string};

const formatDate=(value?:string|null)=>value
  ? new Date(value).toLocaleString(undefined,{dateStyle:'medium',timeStyle:'short'})
  : '—';
const shortDate=(value?:string|null)=>value
  ? new Date(value).toLocaleDateString(undefined,{day:'2-digit',month:'short',year:'numeric'})
  : '—';
const displayName=(profile:AcademyRow['profile'])=>profile.discord_display_name||profile.discord_username||'Unknown Discord user';
const statusLabel=(status:string)=>(({
  trainee:'In training',exam_passed:'Awaiting approval',promotion_pending:'Promotion pending',
  recruiter:'Recruiter',senior_recruiter:'Senior Recruiter',suspended:'Suspended'
} as Record<string,string>)[status]||status.replace(/_/g,' '));
const statusTone=(status:string)=>(({
  trainee:'training',exam_passed:'awaiting',promotion_pending:'pending',
  recruiter:'recruiter',senior_recruiter:'senior',suspended:'suspended'
} as Record<string,string>)[status]||'neutral');
const academyRole=(status:string)=>{
  if(status==='trainee'||status==='exam_passed')return 'Recruiter Trainee';
  if(status==='promotion_pending')return 'Recruiter · promotion sync pending';
  if(status==='senior_recruiter')return 'Senior Recruiter';
  if(status==='recruiter')return 'Recruiter';
  if(status==='suspended')return 'Suspended';
  return 'Academy applicant';
};
const scoreLabel=(attempt:ExamAttempt|null|undefined)=>{
  if(!attempt)return '—';
  return attempt.score_points!==null&&attempt.score_points!==undefined
    ? attempt.score_points+' / '+(attempt.max_score_points??100)
    : Number(attempt.score_percent).toFixed(0)+'%';
};
const avatarInitials=(value:string)=>value.trim().split(/\s+/).slice(0,2).map(part=>part[0]||'').join('').toUpperCase()||'N';

function Avatar({url,name,size='md'}:{url?:string|null;name:string;size?:'sm'|'md'|'lg'|'xl'}) {
  return <span className={'na-avatar na-avatar-'+size}>
    <span>{avatarInitials(name)}</span>
    {url&&<img src={url} alt={name+' Discord avatar'} loading="lazy" onError={event=>{event.currentTarget.style.display='none';}}/>}
  </span>;
}
function MetricCard({icon:Icon,label,value,detail,tone='blue'}:MetricProps) {
  return <article className={'na-admin-v2-metric '+tone}>
    <span className="na-admin-v2-metric-icon"><Icon size={17}/></span>
    <span className="na-admin-v2-metric-label">{label}</span>
    <strong>{value}</strong>
    <small>{detail}</small>
  </article>;
}
function ProgressBar({value,tone='blue'}:{value:number;tone?:string}) {
  const safe=Math.max(0,Math.min(100,value));
  return <span className={'na-admin-v2-progress '+tone}><i style={{width:safe+'%'}}/></span>;
}

export function RecruiterAcademyOverview({passkey,authRequest,accessRole}:{
  passkey:string;authRequest:AuthRequest;accessRole:'owner'|'senior_recruiter';
}) {
  const [data,setData]=useState<OverviewResponse|null>(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState('');
  const [search,setSearch]=useState('');
  const [filter,setFilter]=useState('all');
  const [selectedId,setSelectedId]=useState<string|null>(null);
  const [activeTab,setActiveTab]=useState<ModalTab>('overview');
  const [selectedExamId,setSelectedExamId]=useState<string|null>(null);
  const [reviewNote,setReviewNote]=useState('');
  const [busyDecision,setBusyDecision]=useState(false);
  const [decisionConfirm,setDecisionConfirm]=useState<'approved'|'rejected'|null>(null);
  const [decisionMessage,setDecisionMessage]=useState('');

  const refresh=useCallback(async()=>{
    setLoading(true);setError('');
    try{
      const result=await authRequest('academy_overview',{token:passkey});
      if(!result?.ok||!Array.isArray(result.items))throw new Error(result?.error||'Academy overview response is invalid.');
      setData(result as OverviewResponse);
    }catch(reason){
      setError(reason instanceof Error?reason.message:'Academy overview could not be loaded.');
    }finally{setLoading(false);}
  },[authRequest,passkey]);
  useEffect(()=>{void refresh()},[refresh]);

  const selectedItem=data?.items.find(item=>item.profile.id===selectedId)||null;
  const selectedExam=selectedItem?.exam_attempts.find(attempt=>attempt.id===selectedExamId)||null;
  const pendingReviews=useMemo(()=>(
    (data?.items||[]).flatMap(item=>item.exam_attempts
      .filter(attempt=>attempt.review?.status==='pending')
      .map(attempt=>({item,attempt,review:attempt.review as ReviewRecord})))
      .sort((a,b)=>new Date(b.review.created_at).getTime()-new Date(a.review.created_at).getTime())
  ),[data]);
  const filteredItems=useMemo(()=>{
    const query=search.trim().toLowerCase();
    return (data?.items||[]).filter(item=>{
      const profile=item.profile;
      const matchesSearch=!query
        ||(profile.discord_username||'').toLowerCase().includes(query)
        ||(profile.discord_display_name||'').toLowerCase().includes(query)
        ||profile.discord_user_id.includes(query);
      const matchesFilter=filter==='all'
        ||(filter==='training'&&profile.status==='trainee')
        ||(filter==='awaiting'&&profile.status==='exam_passed')
        ||(filter==='promotion'&&profile.status==='promotion_pending')
        ||(filter==='recruiter'&&['recruiter','senior_recruiter'].includes(profile.status))
        ||(filter==='suspended'&&profile.status==='suspended');
      return matchesSearch&&matchesFilter;
    });
  },[data,search,filter]);

  const openProfile=(item:AcademyRow,tab:ModalTab='overview',examId?:string|null)=>{
    setSelectedId(item.profile.id);
    setActiveTab(tab);
    setSelectedExamId(examId||item.latest_exam?.id||item.exam_attempts[0]?.id||null);
    setReviewNote('');
    setDecisionConfirm(null);
    setDecisionMessage('');
  };
  const closeProfile=()=>{setSelectedId(null);setSelectedExamId(null);setDecisionConfirm(null);setDecisionMessage('')};

  useEffect(()=>{
    if(!selectedId)return;
    const previous=document.body.style.overflow;
    document.body.style.overflow='hidden';
    const onKey=(event:KeyboardEvent)=>{if(event.key==='Escape')closeProfile()};
    window.addEventListener('keydown',onKey);
    return()=>{
      document.body.style.overflow=previous;
      window.removeEventListener('keydown',onKey);
    };
  },[selectedId]);

  const decideReview=async(review:ReviewRecord,decision:'approved'|'rejected')=>{
    setBusyDecision(true);setDecisionMessage('');
    try{
      await authRequest('review_decide',{
        token:passkey,review_id:review.id,decision,note:reviewNote.trim()
      });
      setDecisionMessage(decision==='approved'
        ? 'Approval recorded. Discord role synchronization is now pending.'
        : 'Exam review rejected. The decision has been recorded.');
      setDecisionConfirm(null);
      setReviewNote('');
      await refresh();
    }catch(reason){
      setDecisionMessage(reason instanceof Error?reason.message:'The review decision could not be saved.');
    }finally{setBusyDecision(false)}
  };

  const examAttempts=selectedItem?.exam_attempts||[];
  const failedAttempts=examAttempts.filter(attempt=>!attempt.passed&&!attempt.voided_at);
  const passedAttempts=examAttempts.filter(attempt=>attempt.passed&&!attempt.voided_at);
  const firstPassedAttempt=passedAttempts.length
    ? [...passedAttempts].sort((a,b)=>a.attempt_number-b.attempt_number)[0]
    : null;
  const totalModuleAttempts=selectedItem?.module_attempts.length||0;
  const selectedReview=selectedExam?.review||null;

  return <section className="na-admin-v2">
    <div className="na-admin-v2-section-head">
      <div>
        <span className="na-admin-v2-eyebrow"><Sparkles size={13}/> RECRUITMENT CONTROL CENTER</span>
        <h2>Recruiter operations <span>overview</span></h2>
        <p>One place to monitor training, review final examinations and certify the next NANZ recruiters.</p>
      </div>
      <div className="na-admin-v2-head-actions">
        <span className="na-admin-v2-live"><i/> LIVE SUPABASE DATA</span>
        <button type="button" className="na-admin-v2-refresh" onClick={()=>void refresh()} disabled={loading}>
          <RefreshCw size={14} className={loading?'na-admin-spin':''}/>{loading?'Syncing':'Refresh data'}
        </button>
      </div>
    </div>

    {error&&<div className="na-admin-v2-error"><CircleX size={15}/>{error}</div>}
    {data&&<>
      <div className="na-admin-v2-meta"><span>Updated {formatDate(data.generated_at)}</span><span>{data.items.length} candidate {data.items.length===1?'profile':'profiles'} in the Academy</span></div>

      <div className="na-admin-v2-metrics">
        <MetricCard icon={Users} label="CANDIDATES" value={data.stats.total_trainees} detail="Active trainee and promotion pipeline" tone="blue"/>
        <MetricCard icon={Activity} label="IN TRAINING" value={data.stats.training_in_progress} detail="Currently completing modules" tone="violet"/>
        <MetricCard icon={BookOpen} label="NOT STARTED" value={data.stats.not_started} detail="No module attempt yet" tone="slate"/>
        <MetricCard icon={GraduationCap} label="LEARNING COMPLETE" value={data.stats.modules_completed} detail="All four modules passed" tone="cyan"/>
        <MetricCard icon={Clock3} label="AWAITING REVIEW" value={data.stats.awaiting_approval} detail="Final exam needs leadership decision" tone="amber"/>
        <MetricCard icon={Trophy} label="ACTIVE RECRUITERS" value={data.stats.active_recruiters} detail="Recruiter and Senior Recruiter" tone="green"/>
      </div>

      {pendingReviews.length>0&&<section className="na-admin-v2-review-spotlight">
        <div className="na-admin-v2-spotlight-head">
          <div><span className="na-admin-v2-eyebrow amber"><ShieldCheck size={13}/> LEADERSHIP ACTION REQUIRED</span><h3>Final exam review queue <b>{pendingReviews.length}</b></h3></div>
          <span>Open a candidate dossier to inspect the full submission</span>
        </div>
        <div className="na-admin-v2-review-grid">
          {pendingReviews.map(({item,attempt,review})=><article className="na-admin-v2-review-card" key={review.id}>
            <div className="na-admin-v2-review-person">
              <Avatar url={item.profile.avatar_url} name={displayName(item.profile)} size="md"/>
              <div><b>{displayName(item.profile)}</b><small>@{item.profile.discord_username||'discord-user'} · Attempt #{attempt.attempt_number}</small></div>
              <span className="na-admin-v2-review-tag">PENDING</span>
            </div>
            <div className="na-admin-v2-review-score"><strong>{scoreLabel(attempt)}</strong><span>Final examination</span></div>
            <div className="na-admin-v2-review-meta"><span><CalendarDays size={12}/>{formatDate(attempt.submitted_at)}</span><span>{attempt.knowledge_points??'—'}/60 knowledge · {attempt.simulation_points??'—'}/40 simulation</span></div>
            <button type="button" onClick={()=>openProfile(item,'exams',attempt.id)}>Review candidate <ArrowUpRight size={14}/></button>
          </article>)}
        </div>
      </section>}

      <div className="na-admin-v2-directory-head">
        <div><span className="na-admin-v2-eyebrow"><Users size={13}/> CANDIDATE DIRECTORY</span><h3>Recruitment pipeline <span>{filteredItems.length}</span></h3></div>
        <span className="na-admin-v2-directory-note">Select a candidate to open their profile dossier</span>
      </div>
      <div className="na-admin-v2-toolbar">
        <label className="na-admin-v2-search"><Search size={16}/><input value={search} onChange={event=>setSearch(event.target.value)} placeholder="Search name, Discord username or ID..."/>{search&&<button type="button" onClick={()=>setSearch('')} aria-label="Clear search"><X size={14}/></button>}</label>
        <div className="na-admin-v2-filters">
          {[['all','All candidates'],['training','In training'],['awaiting','Awaiting review'],['promotion','Promotion pending'],['recruiter','Recruiters'],['suspended','Suspended']].map(([value,label])=>
            <button type="button" key={value} className={filter===value?'active':''} onClick={()=>setFilter(value)}>{label}</button>)}
        </div>
      </div>

      <div className="na-admin-v2-table">
        <div className="na-admin-v2-table-head"><span>CANDIDATE</span><span>CURRENT ROLE</span><span>TRAINING PROGRESS</span><span>FINAL EXAM</span><span>PIPELINE STATUS</span><span/></div>
        {filteredItems.length===0&&<div className="na-admin-v2-empty"><Search size={20}/><b>No candidates found</b><span>Try a different search or filter.</span></div>}
        {filteredItems.map(item=>{
          const profile=item.profile;const exam=item.latest_exam;
          return <button type="button" className="na-admin-v2-candidate-row" key={profile.id} onClick={()=>openProfile(item,'overview')}>
            <span className="na-admin-v2-candidate">
              <Avatar url={profile.avatar_url} name={displayName(profile)} size="md"/>
              <span className="na-admin-v2-candidate-copy"><b>{displayName(profile)}</b><small>@{profile.discord_username||'unknown'} · {profile.discord_user_id}</small></span>
            </span>
            <span className="na-admin-v2-role-cell"><b>{academyRole(profile.status)}</b><small>Academy assignment</small></span>
            <span className="na-admin-v2-training-cell"><span><b>{item.completed_modules}/{item.total_modules} modules</b><strong>{item.training_percent}%</strong></span><ProgressBar value={item.training_percent}/></span>
            <span className="na-admin-v2-exam-cell"><b>{scoreLabel(exam)}</b><small>{exam?'Attempt #'+exam.attempt_number+' · '+shortDate(exam.submitted_at):'Not submitted'}</small></span>
            <span><em className={'na-admin-v2-status '+statusTone(profile.status)}>{statusLabel(profile.status)}</em></span>
            <span className="na-admin-v2-row-action"><ArrowUpRight size={16}/></span>
          </button>;
        })}
      </div>
      <div className="na-admin-v2-footnote"><ShieldCheck size={14}/> Role labels reflect the Academy assignment. Discord role synchronization is shown separately and is only marked complete when confirmed by the bot.</div>
    </>}

    {selectedItem&&<div className="na-admin-modal-backdrop" onMouseDown={event=>{if(event.target===event.currentTarget)closeProfile()}}>
      <section className="na-admin-dossier" role="dialog" aria-modal="true" aria-labelledby="na-admin-dossier-title">
        <header className="na-admin-dossier-topbar">
          <div><span className="na-admin-v2-eyebrow"><ShieldCheck size={13}/> NANZ RECRUITMENT · CANDIDATE DOSSIER</span><small>PRIVATE STAFF RECORD</small></div>
          <button type="button" onClick={closeProfile} aria-label="Close candidate profile"><X size={19}/></button>
        </header>
        <div className="na-admin-dossier-hero">
          <Avatar url={selectedItem.profile.avatar_url} name={displayName(selectedItem.profile)} size="xl"/>
          <div className="na-admin-dossier-identity">
            <div className="na-admin-dossier-identity-label"><span className="na-admin-v2-status-dot"/> VERIFIED DISCORD PROFILE</div>
            <h2 id="na-admin-dossier-title">{displayName(selectedItem.profile)}</h2>
            <p>@{selectedItem.profile.discord_username||'unknown'} <span>·</span> Discord ID {selectedItem.profile.discord_user_id}</p>
            <div className="na-admin-dossier-badges">
              <span className={'na-admin-v2-status '+statusTone(selectedItem.profile.status)}>{statusLabel(selectedItem.profile.status)}</span>
              <span className="na-admin-dossier-role"><BadgeCheck size={13}/>{academyRole(selectedItem.profile.status)}</span>
              {selectedItem.profile.promotion_discord_synced_at&&<span className="na-admin-dossier-sync"><CheckCircle2 size={13}/> Discord synced</span>}
            </div>
          </div>
          <div className="na-admin-dossier-role-box"><small>CURRENT ACADEMY ROLE</small><b>{academyRole(selectedItem.profile.status)}</b><span>{selectedItem.profile.promotion_discord_synced_at?'Promotion role synchronization confirmed':'Discord role sync not yet confirmed'}</span></div>
        </div>

        <div className="na-admin-dossier-kpis">
          <article><span>TRAINING COMPLETION</span><strong>{selectedItem.training_percent}%</strong><small>{selectedItem.completed_modules} of {selectedItem.total_modules} modules passed</small><ProgressBar value={selectedItem.training_percent}/></article>
          <article><span>FINAL EXAM SCORE</span><strong>{scoreLabel(selectedItem.latest_exam)}</strong><small>{selectedItem.latest_exam?'Attempt #'+selectedItem.latest_exam.attempt_number:'No final submission'}</small></article>
          <article><span>EXAM ATTEMPTS</span><strong>{selectedItem.exam_attempts.length}</strong><small>{failedAttempts.length} failed · {passedAttempts.length} passed</small></article>
          <article><span>MODULE ATTEMPTS</span><strong>{totalModuleAttempts}</strong><small>Across all training modules</small></article>
        </div>

        <nav className="na-admin-dossier-tabs" aria-label="Candidate dossier sections">
          {([
            ['overview','Overview',Eye],['training','Training modules',BookOpen],
            ['exams','Final examinations',FileCheck2],['history','Review history',History]
          ] as const).map(([key,label,Icon])=><button type="button" key={key} className={activeTab===key?'active':''} onClick={()=>setActiveTab(key)}><Icon size={14}/>{label}{key==='exams'&&selectedItem.exam_attempts.some(a=>a.review?.status==='pending')&&<i/>}</button>)}
        </nav>

        <div className="na-admin-dossier-content">
          {activeTab==='overview'&&<div className="na-admin-dossier-view">
            <div className="na-admin-dossier-section-heading"><div><span>PROGRESSION SNAPSHOT</span><h3>Academy performance</h3></div><span className="na-admin-dossier-section-meta">Joined {shortDate(selectedItem.profile.created_at)}</span></div>
            <div className="na-admin-overview-grid">
              <article className="na-admin-progress-card">
                <div className="na-admin-progress-card-head"><span><GraduationCap size={16}/> Learning path</span><b>{selectedItem.training_percent}%</b></div>
                <ProgressBar value={selectedItem.training_percent}/>
                <div className="na-admin-progress-card-foot"><span>{selectedItem.completed_modules} modules completed</span><span>{selectedItem.total_modules-selectedItem.completed_modules} remaining</span></div>
                <div className="na-admin-mini-module-list">
                  {selectedItem.module_progress.map(module=><div key={module.slug}><span className={module.passed?'passed':''}>{module.passed?<CheckCircle2 size={13}/>:<BookOpen size={13}/>}</span><b>{module.title}</b><strong>{module.latest_attempt?Number(module.latest_attempt.score_percent).toFixed(0)+'%':'—'}</strong></div>)}
                </div>
              </article>
              <article className="na-admin-progress-card na-admin-exam-snapshot">
                <div className="na-admin-progress-card-head"><span><Award size={16}/> Final Recruiter Examination</span><em className={selectedItem.latest_exam?.passed?'passed':'pending'}>{selectedItem.latest_exam?selectedItem.latest_exam.passed?'PASSED':'IN REVIEW':'NOT STARTED'}</em></div>
                {selectedItem.latest_exam?<><strong className="na-admin-snapshot-score">{scoreLabel(selectedItem.latest_exam)}</strong><div className="na-admin-snapshot-breakdown"><span>Knowledge <b>{selectedItem.latest_exam.knowledge_points??'—'}/60</b></span><span>Ticket simulation <b>{selectedItem.latest_exam.simulation_points??'—'}/40</b></span></div><small>Submitted {formatDate(selectedItem.latest_exam.submitted_at)}</small></>:<p>No final examination has been submitted.</p>}
                <button type="button" onClick={()=>setActiveTab('exams')}>Open examination record <ChevronRight size={14}/></button>
              </article>
            </div>
            <div className="na-admin-dossier-section-heading"><div><span>MODULE BREAKDOWN</span><h3>Training modules</h3></div><button type="button" onClick={()=>setActiveTab('training')}>View all modules <ArrowUpRight size={13}/></button></div>
            <div className="na-admin-v2-module-grid">
              {selectedItem.module_progress.map(module=><ModuleCard key={module.slug} module={module} compact/>)}
            </div>
            <div className="na-admin-dossier-section-heading"><div><span>RECRUITMENT RECORD</span><h3>Latest activity</h3></div><span className="na-admin-dossier-section-meta">Last updated {formatDate(selectedItem.profile.updated_at)}</span></div>
            <div className="na-admin-activity-strip">
              <div><span className="na-admin-activity-icon"><CalendarDays size={15}/></span><span><b>Academy profile created</b><small>{formatDate(selectedItem.profile.created_at)}</small></span></div>
              <div><span className="na-admin-activity-icon"><Activity size={15}/></span><span><b>Last profile update</b><small>{formatDate(selectedItem.profile.updated_at)}</small></span></div>
              <div><span className="na-admin-activity-icon"><ShieldCheck size={15}/></span><span><b>Discord promotion sync</b><small>{selectedItem.profile.promotion_discord_synced_at?formatDate(selectedItem.profile.promotion_discord_synced_at):selectedItem.profile.promotion_discord_sync_error||'Not yet completed'}</small></span></div>
            </div>
          </div>}

          {activeTab==='training'&&<div className="na-admin-dossier-view">
            <div className="na-admin-dossier-section-heading"><div><span>LEARNING PATH</span><h3>Module results & attempt history</h3></div><span className="na-admin-dossier-section-meta">{selectedItem.completed_modules}/{selectedItem.total_modules} completed</span></div>
            <div className="na-admin-v2-module-grid full">
              {selectedItem.module_progress.map(module=><ModuleCard key={module.slug} module={module}/>)}
            </div>
          </div>}

          {activeTab==='exams'&&<div className="na-admin-dossier-view">
            <div className="na-admin-dossier-section-heading"><div><span>ASSESSMENT RECORD</span><h3>Final Recruiter Examinations</h3></div><span className="na-admin-dossier-section-meta">{selectedItem.exam_attempts.length} recorded attempts</span></div>
            {selectedItem.exam_attempts.length===0?<EmptyState icon={FileCheck2} title="No final exam yet" detail="The candidate has not submitted a final examination."/>:
              <div className="na-admin-v2-exam-list">
                {selectedItem.exam_attempts.map(attempt=><article key={attempt.id} className={'na-admin-v2-exam-card '+(attempt.voided_at?'voided':'')}>
                  <div className="na-admin-v2-exam-card-main">
                    <div className="na-admin-v2-exam-index"><span>ATTEMPT</span><b>{String(attempt.attempt_number).padStart(2,'0')}</b></div>
                    <div className="na-admin-v2-exam-card-copy"><div><b>Final Recruiter Examination</b><em className={attempt.voided_at?'voided':attempt.passed?'passed':'failed'}>{attempt.voided_at?'Archived':attempt.passed?'Passed':'Failed'}</em></div><small><CalendarDays size={12}/>{formatDate(attempt.submitted_at)}</small></div>
                    <div className="na-admin-v2-exam-card-score"><strong>{scoreLabel(attempt)}</strong><small>{attempt.score_points!==null&&attempt.score_points!==undefined?'100 point assessment':'Legacy percentage assessment'}</small></div>
                    {attempt.review&&<span className={'na-admin-v2-review-state '+attempt.review.status}>{attempt.review.status==='pending'?'Awaiting review':attempt.review.status}</span>}
                    <button type="button" className={selectedExamId===attempt.id?'selected':''} onClick={()=>setSelectedExamId(selectedExamId===attempt.id?null:attempt.id)}>{selectedExamId===attempt.id?'Hide answers':'Inspect answers'} <ChevronRight size={14}/></button>
                  </div>
                  <div className="na-admin-v2-exam-breakdown">
                    {attempt.score_points!==null&&attempt.score_points!==undefined
                      ? <><span>Knowledge <b>{attempt.knowledge_points??0}/60</b></span><span>Ticket simulation <b>{attempt.simulation_points??0}/40</b></span><span>Required <b>{attempt.required_score_points??85}/100</b></span></>
                      : <><span>Correct answers <b>{attempt.correct_count??'—'}/{attempt.total_questions??'—'}</b></span><span>Legacy percentage score</span></>}
                    {attempt.voided_reason&&<span>Archived: {attempt.voided_reason}</span>}
                  </div>
                  {selectedExamId===attempt.id&&<ExamAnswerReview attempt={attempt}/>}
                  {attempt.review&&<ReviewStatePanel review={attempt.review}/>}
                  {attempt.review?.status==='pending'&&<div className="na-admin-v2-decision-box">
                    <label>Leadership review note <textarea value={reviewNote} onChange={event=>setReviewNote(event.target.value)} maxLength={2000} placeholder="Record your reasoning, conditions or any follow-up for the audit log..."/></label>
                    {decisionConfirm? <div className="na-admin-v2-decision-confirm"><span>{decisionConfirm==='approved'?'Confirm approval? The trainee will move to promotion sync.':'Confirm rejection? The attempt remains in the audit history.'}</span><button type="button" onClick={()=>setDecisionConfirm(null)}>Cancel</button><button type="button" className={decisionConfirm==='approved'?'approve':'reject'} disabled={busyDecision} onClick={()=>void decideReview(attempt.review as ReviewRecord,decisionConfirm)}>{busyDecision?'Saving...':decisionConfirm==='approved'?'Confirm approval':'Confirm rejection'}</button></div>:
                    <div className="na-admin-v2-decision-actions"><button type="button" className="approve" onClick={()=>setDecisionConfirm('approved')}><CircleCheck size={15}/>Approve promotion</button><button type="button" className="reject" onClick={()=>setDecisionConfirm('rejected')}><CircleX size={15}/>Reject application</button></div>}
                    {decisionMessage&&<div className="na-admin-v2-decision-message"><CheckCircle2 size={14}/>{decisionMessage}</div>}
                    <small>Only an explicit leadership decision changes the candidate's recruitment status. Discord synchronization is handled separately after approval.</small>
                  </div>}
                </article>)}
              </div>}
          </div>}

          {activeTab==='history'&&<div className="na-admin-dossier-view">
            <div className="na-admin-dossier-section-heading"><div><span>FULL AUDIT TRAIL</span><h3>Review & attempt history</h3></div><span className="na-admin-dossier-section-meta">Chronological record</span></div>
            <div className="na-admin-history-summary">
              <article><span>EXAM ATTEMPTS</span><b>{examAttempts.length}</b><small>Total submissions</small></article>
              <article><span>FAILED ATTEMPTS</span><b className="failed">{failedAttempts.length}</b><small>Below the passing standard</small></article>
              <article><span>SUCCESSFUL ATTEMPT</span><b className="passed">{firstPassedAttempt?'#'+firstPassedAttempt.attempt_number:'—'}</b><small>{firstPassedAttempt?'Passed '+shortDate(firstPassedAttempt.submitted_at):'Not passed yet'}</small></article>
              <article><span>MODULE ATTEMPTS</span><b>{totalModuleAttempts}</b><small>{selectedItem.completed_modules} modules completed</small></article>
            </div>
            {firstPassedAttempt&&<div className="na-admin-v2-success-banner"><span><Trophy size={18}/></span><div><b>Certification standard achieved</b><small>{displayName(selectedItem.profile)} passed the final examination on attempt #{firstPassedAttempt.attempt_number}, after {failedAttempts.length} failed attempt(s).</small></div></div>}
            <div className="na-admin-v2-timeline">
              {[...examAttempts].sort((a,b)=>new Date(b.submitted_at).getTime()-new Date(a.submitted_at).getTime()).map(attempt=><article key={attempt.id} className="na-admin-v2-timeline-event">
                <span className={'na-admin-v2-timeline-mark '+(attempt.voided_at?'neutral':attempt.passed?'passed':'failed')}>{attempt.voided_at?<History size={13}/>:attempt.passed?<CheckCircle2 size={13}/>:<X size={13}/>}</span>
                <div className="na-admin-v2-timeline-body"><div><b>Final examination · Attempt #{attempt.attempt_number}</b><em className={attempt.voided_at?'voided':attempt.passed?'passed':'failed'}>{attempt.voided_at?'Archived':attempt.passed?'Passed':'Failed'}</em></div><p>{formatDate(attempt.submitted_at)} · Score {scoreLabel(attempt)}</p>
                  {attempt.review&&<small>Leadership review: {attempt.review.status.toUpperCase()} · {attempt.review.reviewer_username||'No reviewer'}{attempt.review.reviewed_at?' · '+formatDate(attempt.review.reviewed_at):''}{attempt.review.decision_note?' · '+attempt.review.decision_note:''}</small>}
                </div>
              </article>)}
              {examAttempts.length===0&&<EmptyState icon={History} title="No review history" detail="Exam attempts and their review decisions will appear here."/>}
              {selectedItem.exam_reviews.filter(review=>!examAttempts.some(attempt=>attempt.review?.id===review.id)).map(review=><article key={review.id} className="na-admin-v2-timeline-event"><span className="na-admin-v2-timeline-mark neutral"><ClipboardCheck size={13}/></span><div className="na-admin-v2-timeline-body"><div><b>Leadership review record</b><em>{review.status.toUpperCase()}</em></div><p>{formatDate(review.created_at)} · {review.reviewer_username||'Staff review'}</p>{review.decision_note&&<small>{review.decision_note}</small>}</div></article>)}
            </div>
            <div className="na-admin-history-module-note"><History size={14}/><span>Module quiz attempts are listed inside each module in the Training Modules tab, including the score, date and pass/fail outcome.</span><button type="button" onClick={()=>setActiveTab('training')}>View module history <ChevronRight size={13}/></button></div>
          </div>}
        </div>
        <footer className="na-admin-dossier-footer">
          <span>PROFILE CREATED {formatDate(selectedItem.profile.created_at)}</span>
          <span>LAST UPDATED {formatDate(selectedItem.profile.updated_at)}</span>
          <span>PRIVATE NANZ STAFF RECORD</span>
        </footer>
      </section>
    </div>}
  </section>;
}

function ModuleCard({module,compact=false}:{module:ModuleProgress;compact?:boolean}) {
  const latest=module.latest_attempt;
  const chronologicalAttempts=[...module.attempts].sort((a,b)=>new Date(a.attempted_at).getTime()-new Date(b.attempted_at).getTime());
  const firstPassedIndex=chronologicalAttempts.findIndex(attempt=>attempt.passed);
  const firstPassed=firstPassedIndex>=0?chronologicalAttempts[firstPassedIndex]:null;
  const failed=module.attempts.filter(attempt=>!attempt.passed).length;
  return <article className={'na-admin-v2-module-card '+(module.passed?'passed':'')+(compact?' compact':'')}>
    <div className="na-admin-v2-module-head"><span className="na-admin-v2-module-number">MODULE {String(module.sort_order).padStart(2,'0')}</span><em className={module.passed?'passed':module.status==='not_started'?'not-started':'incomplete'}>{module.passed?'PASSED':module.status==='not_started'?'NOT STARTED':'IN PROGRESS'}</em></div>
    <h4>{module.title}</h4>
    <div className="na-admin-v2-module-score"><strong>{latest?Number(latest.score_percent).toFixed(0)+'%':'—'}</strong><span>{latest?'Latest result':'No attempt yet'}</span><b>{module.best_score_percent?Number(module.best_score_percent).toFixed(0)+'% best':'— best'}</b></div>
    <ProgressBar value={latest?Number(latest.score_percent):0} tone={module.passed?'green':'blue'}/>
    <div className="na-admin-v2-module-stats"><span>Required <b>{module.pass_percent}%</b></span><span>{module.attempts.length} attempts</span><span>{failed} failed</span></div>
    {firstPassed&&<div className="na-admin-v2-module-success"><CheckCircle2 size={12}/>Passed on attempt #{firstPassedIndex+1} · {shortDate(firstPassed.attempted_at)}</div>}
    {!firstPassed&&module.attempts.length>0&&<div className="na-admin-v2-module-fail-note"><Clock3 size={12}/>No passing attempt recorded yet</div>}
    {!compact&&module.attempts.length>0&&<div className="na-admin-v2-module-attempts">
      <div className="na-admin-v2-attempts-heading"><b>ATTEMPT HISTORY</b><span>{module.attempts.length} recorded</span></div>
      {[...module.attempts].sort((a,b)=>new Date(b.attempted_at).getTime()-new Date(a.attempted_at).getTime()).map((attempt,index)=><div className="na-admin-v2-module-attempt" key={attempt.id}>
        <span className={'na-admin-v2-attempt-mark '+(attempt.passed?'passed':'failed')}>{attempt.passed?<CheckCircle2 size={12}/>:<CircleX size={12}/>}</span>
        <span><b>Attempt #{module.attempts.length-index}</b><small>{formatDate(attempt.attempted_at)} · {attempt.correct_count??'—'}/{attempt.total_questions??'—'} correct</small></span>
        <strong>{Number(attempt.score_percent).toFixed(0)}%</strong><em className={attempt.passed?'passed':'failed'}>{attempt.passed?'PASSED':'FAILED'}</em>
      </div>)}
    </div>}
  </article>;
}

function ExamAnswerReview({attempt}:{attempt:ExamAttempt}) {
  const knowledge=attempt.answers?.knowledge||[];
  const simulation=attempt.answers?.simulation||[];
  const wrong=knowledge.filter(answer=>answer.is_correct===false).length;
  const option=(value:number)=>String.fromCharCode(65+value);
  return <div className="na-admin-v2-answer-review">
    <div className="na-admin-v2-answer-header"><div><span>EXAM SUBMISSION DETAIL</span><b>{knowledge.length+simulation.length} assessed tasks</b></div><em>{wrong} incorrect knowledge answers</em></div>
    {knowledge.length>0&&<section><div className="na-admin-v2-answer-section-title"><BookOpen size={14}/>KNOWLEDGE ASSESSMENT <span>{attempt.knowledge_points??knowledge.reduce((sum,item)=>sum+(item.points_awarded||0),0)}/60 pts</span></div>
      <div className="na-admin-v2-answer-grid">{knowledge.map(answer=><article key={answer.display_index} className={'na-admin-v2-answer-card '+(answer.is_correct===false?'wrong':answer.is_correct===true?'correct':'')}>
        <div><b>QUESTION {String(answer.display_index+1).padStart(2,'0')}</b><em>{answer.points_awarded??0}/{answer.max_points??4} pts</em></div>
        <p>{answer.question||'Knowledge question'}</p>
        <div className="na-admin-v2-answer-choice"><small>SELECTED ANSWER</small><b>{answer.selected_answer||'Option '+option(answer.selected_option)}</b><span className={answer.is_correct===false?'wrong':answer.is_correct===true?'correct':''}>{answer.is_correct===undefined?'Correctness not stored':answer.is_correct?'Correct answer':'Incorrect answer'}</span></div>
        {answer.is_correct===false&&<div className="na-admin-v2-answer-correct"><small>EXPECTED ANSWER</small><b>{answer.correct_answer||'Not stored in this legacy attempt'}</b></div>}
      </article>)}</div>
    </section>}
    {simulation.length>0&&<section><div className="na-admin-v2-answer-section-title"><ClipboardCheck size={14}/>LIVE TICKET SIMULATION <span>{attempt.simulation_points??simulation.reduce((sum,item)=>sum+(item.points_awarded||0),0)}/40 pts</span></div>
      <div className="na-admin-v2-simulation-list">{simulation.map((answer,index)=><article key={answer.step_id}>
        <div className="na-admin-v2-sim-index">{String(index+1).padStart(2,'0')}</div>
        <div className="na-admin-v2-sim-copy"><span>{answer.stage||answer.step_id}</span><b>{answer.prompt||'Scenario decision'}</b><small>Selected: {answer.selected_label||answer.selected_message||'—'}</small>{answer.applicant_reply&&<p>Applicant response: {answer.applicant_reply}</p>}</div>
        <strong>{answer.points_awarded??0}/{answer.max_points??8}</strong>
      </article>)}</div>
    </section>}
    {attempt.answers?.ticket_handling_assessment&&<div className={'na-admin-v2-owner-assessment '+(attempt.answers.ticket_handling_assessment==='meets_owner_standard'?'approved':'coaching')}><ShieldCheck size={17}/><div><b>SIMULATED OWNER ASSESSMENT · {attempt.answers.ticket_handling_assessment==='meets_owner_standard'?'HANDOVER APPROVED':'COACHING REQUIRED'}</b><small>{attempt.answers.ticket_handling_note}</small></div></div>}
    {knowledge.length===0&&simulation.length===0&&<EmptyState icon={FileCheck2} title="No task-level answer snapshot" detail="This is a legacy attempt. Only the recorded score and pass/fail outcome are available."/>}
  </div>;
}
function ReviewStatePanel({review}:{review:ReviewRecord}) {
  return <div className={'na-admin-v2-review-state-panel '+review.status}>
    <span>{review.status==='pending'?<Clock3 size={14}/>:review.status==='approved'?<CheckCircle2 size={14}/>:<CircleX size={14}/>}</span>
    <div><b>LEADERSHIP REVIEW · {review.status.toUpperCase()}</b><small>{review.status==='pending'?'Awaiting Owner or Senior Recruiter decision':('Reviewed by '+(review.reviewer_username||'staff')+' · '+(review.reviewer_role||'reviewer'))}</small>
      {review.reviewed_at&&<small>{formatDate(review.reviewed_at)}</small>}
      {review.decision_note&&<p>{review.decision_note}</p>}
    </div>
  </div>;
}
function EmptyState({icon:Icon,title,detail}:{icon:typeof Users;title:string;detail:string}) {
  return <div className="na-admin-v2-empty-state"><span><Icon size={19}/></span><b>{title}</b><small>{detail}</small></div>;
}
