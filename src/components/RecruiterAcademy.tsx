import {useEffect,useMemo,useState} from 'react';
import {supabase} from '../lib/supabase';
import {BookOpen,ShieldCheck,LogIn,LogOut,GraduationCap,CheckCircle2,LockKeyhole,ArrowUpRight,ChevronRight,Clock3,Target,Play, Sparkles} from 'lucide-react';

const MODULE_ORDER=['fundamentals','evaluation','ticket-management','advanced-decisions'];
const quiz:any={
fundamentals:[['A friend misses a mandatory requirement. What do you do?',['Make an exception','Apply the same standard and document the gap','Accept them anyway'],1],['Where should applicant evidence be discussed?',['Public chat','Authorized recruitment channels','Personal social media'],1],['What is the purpose of recruitment?',['Fill every slot','Fairly select reliable members using evidence','Choose friends'],1]],
evaluation:[['Evidence is unclear. What next?',['Guess','Request clear evidence and record what is missing','Accept the claim'],1],['A statement conflicts with a screenshot. What next?',['Ignore it','Ask for clarification and document it','Accuse them publicly'],1],['How should requirements be applied?',['Consistently','Differently for popular members','Only when convenient'],0]],
'ticket-management':[['What does claiming a ticket mean?',['You own the final decision','You coordinate review; other staff retain oversight','Other staff lose access'],1],['What may a Trainee do?',['Accept or reject','Review evidence and submit a written recommendation','Change staff roles'],1],['What belongs in a decision log?',['Only a reaction','Decision, actor, timestamp and reason','Nothing'],1]],
'advanced-decisions':[['When should Owner Review be used?',['For routine cases','For serious exceptions, conflicts or integrity concerns','To avoid documentation'],1],['Who may make final ticket decisions?',['Recruiter, Senior Recruiter or Owner','Any Trainee','Any verified member'],0],['Does passing the final exam automatically promote you?',['Yes','No, explicit Owner approval is required','Only if requested'],1]]
};

function initials(value:string){return (value||'N').trim().slice(0,2).toUpperCase()}
export default function RecruiterAcademy(){
 const [session,S]=useState<any>(null),[data,D]=useState<any>(null),[error,E]=useState(''),[busy,B]=useState(false),[module,M]=useState<any>(null),[answers,A]=useState<Record<number,number>>({}),[result,R]=useState<any>(null),[exam,X]=useState<any>(null),[examAnswers,EA]=useState<Record<number,number>>({});
 useEffect(()=>{supabase.auth.getSession().then(({data})=>S(data.session));const {data:sub}=supabase.auth.onAuthStateChange((_e,s)=>S(s));return()=>sub.subscription.unsubscribe()},[]);
 const call=async(body:any)=>{const {data,error}=await supabase.functions.invoke('nanz-recruit-academy',{body});if(error)throw error;return data};
 const refresh=async()=>{if(!session)return;try{D(await call({action:'bootstrap'}));E('')}catch(e:any){E(e.message||'Academy could not load.')}};
 useEffect(()=>{if(session)void refresh();else D(null)},[session]);
 const passed=(slug:string)=>!!data?.attempts?.some((a:any)=>a.module_slug===slug&&a.passed);
 const completed=MODULE_ORDER.filter(passed).length;
 const signIn=()=>supabase.auth.signInWithOAuth({provider:'discord',options:{redirectTo:location.origin+'/training'}});
 const submitModule=async()=>{B(true);try{R(await call({action:'module_submit',module_slug:module.slug,answers}));await refresh()}catch(e:any){E(e.message)}finally{B(false)}};
 const startExam=async()=>{B(true);try{X(await call({action:'final_questions'}));EA({});R(null)}catch(e:any){E(e.message)}finally{B(false)}};
 const submitExam=async()=>{B(true);try{R(await call({action:'final_submit',session_id:exam.session_id,answers:examAnswers}));await refresh()}catch(e:any){E(e.message)}finally{B(false)}};
 const identity=useMemo(()=>{
  const meta=session?.user?.user_metadata||{},profile=data?.profile||{};
  const robloxName=profile.roblox_username||profile.roblox_name||profile.roblox_display_name;
  const robloxAvatar=profile.roblox_avatar_url||profile.roblox_avatar;
  const discordName=profile.discord_username||meta.full_name||meta.name||meta.username||session?.user?.email?.split('@')[0]||'Discord member';
  const discordAvatar=meta.avatar_url||meta.picture||meta.avatar||'';
  return robloxName?{name:robloxName,sub:'Roblox account',avatar:robloxAvatar||'',fallback:initials(robloxName),kind:'roblox'}:{name:discordName,sub:'Discord account',avatar:discordAvatar,fallback:initials(discordName),kind:'discord'};
 },[session,data]);
 const examPassed=!!data?.exams?.some((e:any)=>e.passed);
 const status=(data?.profile?.status||'TRAINEE').toUpperCase();
 const modules=data?.modules||[];
 const activeIndex=MODULE_ORDER.findIndex(slug=>!passed(slug));
 const activeModule=activeIndex>=0?modules.find((m:any)=>m.slug===MODULE_ORDER[activeIndex]):null;
 return <main className="nanz-academy">
  <header className="na-header"><a href="/" className="na-brand"><img src="/image.png" alt="NANZ"/> <span>NANZ <b>ACADEMY</b></span></a><a href="/" className="na-back">Back to NANZ <ArrowUpRight size={15}/></a></header>
  <section className="na-hero"><div className="na-kicker"><ShieldCheck size={14}/> OFFICIAL NANZ RECRUITMENT</div><h1>Learn to lead.<br/><span>Recruit with confidence.</span></h1><p>Build the judgement, standards and confidence to represent NANZ. Your path to the recruitment team starts here.</p><div className="na-hero-meta"><span><ShieldCheck size={15}/> Official staff academy</span><span><Target size={15}/> 4 training modules</span><span><GraduationCap size={15}/> 85% final exam</span></div></section>
  {!session?<section className="na-login glass-card"><div className="na-login-icon"><LogIn/></div><div><div className="na-kicker">MEMBER ACCESS</div><h2>Continue your recruiter journey</h2><p>Sign in securely with the Discord account that was accepted into NANZ Recruitment. No separate password is needed.</p><button className="na-primary" onClick={signIn}><LogIn size={17}/> Continue with Discord</button></div></section>:<>
   <section className="na-profile glass-card">
    <div className="na-profile-main"><div className="na-avatar">{identity.avatar?<img src={identity.avatar} alt={identity.name}/>:<span>{identity.fallback}</span>}<i/></div><div className="na-profile-copy"><div className="na-kicker">YOUR RECRUITER JOURNEY</div><h2>{identity.name}</h2><div className="na-identity-line"><span className={identity.kind==='roblox'?'na-identity-roblox':'na-identity-discord'}>{identity.kind==='roblox'?'ROBLOX':'DISCORD'}</span><span>{identity.sub}</span><span className="na-dot">·</span><span className="na-status-pill"><i/>{status}</span></div></div></div>
    <button className="na-signout" onClick={()=>supabase.auth.signOut()}><LogOut size={15}/> Sign out</button>
    <div className="na-progress-area"><div className="na-progress-heading"><span>ACADEMY PROGRESS</span><b>{completed}/4 modules</b></div><div className="na-bar"><span style={{width:(completed*25)+'%'}}/></div><div className="na-progress-foot"><span>{completed===4?'All modules completed':'Keep going — every module moves you forward'}</span><b>{completed*25}%</b></div></div>
    <div className="na-profile-stats"><div><BookOpen/><span><b>{completed}/4</b><small>Modules passed</small></span></div><div><GraduationCap/><span><b>{examPassed?'Passed':'Locked'}</b><small>Final certification</small></span></div><div><ShieldCheck/><span><b>{status}</b><small>Recruitment status</small></span></div></div>
   </section>
   <section className="na-learning">
    <div className="na-learning-heading"><div><div className="na-kicker"><Sparkles size={13}/> THE TRAINING PROGRAM</div><h2>Your next step.</h2><p>One module at a time. Master every stage to unlock your final certification.</p></div><div className="na-learning-counter"><b>{completed}<span>/4</span></b><small>MODULES COMPLETE</small></div></div>
    {activeModule?<article className="na-featured glass-card">
      <div className="na-featured-glow"/>
      <div className="na-featured-content">
       <div className="na-featured-top"><span className="na-featured-label"><i/> CURRENT MODULE</span><span className="na-featured-number">0{activeIndex+1} <span>/ 04</span></span></div>
       <div className="na-featured-eyebrow">CORE TRAINING · MODULE 0{activeIndex+1}</div>
       <h3>{activeModule.title}</h3><p>{activeModule.description}</p>
       <div className="na-featured-meta"><span><Clock3 size={15}/> TRAINING + KNOWLEDGE CHECK</span><span><Target size={15}/>{activeModule.pass_percent}% REQUIRED TO PASS</span></div>
       <button className="na-featured-button" onClick={()=>{M(activeModule);A({});R(null)}}><span><Play size={17} fill="currentColor"/> Begin this module</span><ChevronRight size={20}/></button>
      </div>
      <div className="na-featured-art" aria-hidden="true"><div className="na-art-orbit na-orbit-one"/><div className="na-art-orbit na-orbit-two"/><div className="na-art-core"><BookOpen size={58}/></div><span className="na-art-index">0{activeIndex+1}</span></div>
     </article>:<article className="na-featured na-featured-complete glass-card"><div className="na-featured-content"><div className="na-featured-label"><CheckCircle2 size={14}/> ALL CORE MODULES COMPLETED</div><h3>You've completed the learning path.</h3><p>Your final recruiter examination is the last step toward Owner review.</p><button className="na-featured-button" disabled={examPassed||busy} onClick={startExam}><span><GraduationCap size={18}/> {examPassed?'Final exam passed':'Start final examination'}</span><ChevronRight size={20}/></button></div><div className="na-featured-art"><div className="na-art-core"><GraduationCap size={58}/></div></div></article>}
    <div className="na-journey">
     <div className="na-journey-top"><span>YOUR LEARNING JOURNEY</span><span>{completed} OF 4 CLEARED</span></div>
     <div className="na-journey-track">{modules.map((m:any,i:number)=>{const done=passed(m.slug),current=i===activeIndex;return <button key={m.slug} className={'na-journey-step '+(done?'is-done':'')+(current?' is-current':'')} onClick={()=>{M(m);A({});R(null)}}><span className="na-step-node">{done?<CheckCircle2 size={17}/>:<b>0{i+1}</b>}</span><span className="na-step-copy"><b>{m.title}</b><small>{done?'COMPLETED':current?'UP NEXT':'CORE MODULE'}</small></span><ChevronRight className="na-step-arrow" size={16}/></button>})}</div>
    </div>
   </section>
   <section className={'na-final glass-card '+(examPassed?'is-done':'')}><div className="na-final-icon"><GraduationCap/></div><div className="na-final-copy"><div className="na-kicker">FINAL CERTIFICATION</div><h2>Final Recruiter Examination</h2><p>Complete all four modules, then demonstrate your knowledge in the final exam. You need at least <b>85%</b> to qualify for Owner review. Passing does not automatically promote you.</p><div className="na-final-meta"><span><LockKeyhole size={14}/> {completed===4?'Exam unlocked':'Complete all 4 modules to unlock'}</span><span><Target size={14}/> 85% pass score</span></div></div><div className="na-final-action">{examPassed?<span className="na-certified"><CheckCircle2/> EXAM PASSED</span>:<button className="na-primary" disabled={busy||!data||completed!==4} onClick={startExam}>Start final exam <ArrowUpRight size={16}/></button>}</div></section>
   {module&&<section className="na-quiz glass-card"><div className="na-quiz-head"><div><div className="na-kicker">MODULE KNOWLEDGE CHECK</div><h2>{module.title}</h2></div><button className="na-close" onClick={()=>M(null)}>Close</button></div><p>{module.description}</p>{quiz[module.slug].map((q:any,i:number)=><div className="na-question" key={i}><b>{i+1}. {q[0]}</b>{q[1].map((a:string,j:number)=><label key={j} className={answers[i]===j?'selected':''}><input type="radio" name={'m'+i} checked={answers[i]===j} onChange={()=>A(v=>({...v,[i]:j}))}/><span>{a}</span></label>)}</div>)}<button className="na-primary" disabled={busy||Object.keys(answers).length!==3} onClick={submitModule}>{busy?'Submitting…':'Submit module quiz'}</button>{result&&<p className="na-result">{result.passed?'Module passed':'Not passed yet'} · {result.score_percent}%</p>}</section>}
   {exam&&<section className="na-quiz glass-card"><div className="na-quiz-head"><div><div className="na-kicker">FINAL CERTIFICATION</div><h2>Final Recruiter Examination</h2></div><button className="na-close" onClick={()=>X(null)}>Close</button></div>{exam.questions.map((q:any,i:number)=><div className="na-question" key={i}><b>{i+1}. {q.q}</b>{q.a.map((a:string,j:number)=><label key={j} className={examAnswers[i]===j?'selected':''}><input type="radio" name={'e'+i} checked={examAnswers[i]===j} onChange={()=>EA(v=>({...v,[i]:j}))}/><span>{a}</span></label>)}</div>)}<button className="na-primary" disabled={busy||Object.keys(examAnswers).length!==exam.questions.length} onClick={submitExam}>{busy?'Submitting…':'Submit final examination'}</button>{result&&<p className="na-result">{result.passed?'Passed — awaiting Owner approval':'Not passed'} · {result.score_percent}%</p>}</section>}
  </>}
  {error&&<p className="na-error">{error}</p>}<footer><span>NANZ</span> RECRUITMENT ACADEMY <i/> OFFICIAL STAFF TRAINING</footer>
 </main>
}