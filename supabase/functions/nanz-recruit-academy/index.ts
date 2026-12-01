import { createClient } from "npm:@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"https://nanz-clan.com","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info","Access-Control-Allow-Methods":"POST, OPTIONS","Vary":"Origin"};
const modules=[
 {slug:"fundamentals",title:"Recruitment Fundamentals",pass:80,questions:[
  {q:"A close friend applies to NANZ but has not provided one mandatory requirement. What is the fairest next step?",a:["Make an exception because you know them","Apply the same requirement, record the missing evidence and request it through the normal process","Accept them anyway and update the application later"],c:1},
  {q:"The applicant says a Senior Recruiter promised that they could skip a required step. The ticket contains no approved exception. What should you do?",a:["Accept the promise as approval","Document the missing requirement and ask an authorized reviewer to confirm the exception","Tell the applicant the Senior Recruiter is lying"],c:1},
  {q:"Which sentence is an objective fact that belongs in a recruitment note?",a:["The required activity screenshot is not attached to the application","The applicant is probably lazy","The applicant clearly does not care about NANZ"],c:0},
  {q:"An applicant sends a screenshot that shows the required activity, but private direct messages are visible in the background. What is the best next step?",a:["Post the full screenshot in a public channel for transparency","Keep it in the authorized recruitment space, limit access and request a redacted copy if the private details are not needed","Forward it to friends to ask what they think"],c:1},
  {q:"Which recommendation gives an authorized reviewer the clearest basis for the next step?",a:["Looks good to me. Accept them.","The activity screenshot is present and readable. The timezone detail is still unclear, so I recommend requesting clarification before a decision.","They are popular and seem trustworthy, so I think they will fit in."],c:1}
 ]},
 {slug:"evaluation",title:"Applicant Evaluation",pass:80,questions:[
  {q:"An applicant writes: “I mainly joined because my friends are here. I am also interested in helping newer players and joining clan activities.” What is the fairest way to assess their motivation?",a:["Mark them Red because mentioning friends proves they are not committed","Ask a relevant follow-up about how they plan to contribute, then assess the answer against the same criteria used for everyone","Mark them Green immediately because they mentioned helping others"],c:1},
  {q:"The applicant claims to be active every day, but the activity screenshot only shows one short session from three weeks ago. What should you do?",a:["Treat the claim as verified because the applicant confirmed it","Mark the applicant Red immediately","Record the mismatch and request recent, relevant evidence before assigning a final assessment"],c:2},
  {q:"An applicant has limited clan experience but gives thoughtful answers, communicates respectfully, helps other players and is willing to learn. Which factor should guide your assessment of their potential?",a:["Only their current stats and previous clan rank","Their demonstrated attitude, consistency, willingness to learn and realistic ability to contribute","Whether they are already friends with established members"],c:1},
  {q:"An applicant submits a cropped screenshot with no visible username, date or account context. The information might be relevant, but it cannot be independently checked. What is the best next step?",a:["Accept it as verified because it looks plausible","Request a clearer, appropriately scoped screenshot or another approved verification method, and record the evidence as pending","Reject the applicant for dishonesty"],c:1},
  {q:"The review is complete: the applicant meets the published requirements, motivation and activity are supported by clear evidence, and no relevant gaps remain. Which review level fits best?",a:["GREEN — requirements are supported and the application is ready for an authorized reviewer","YELLOW — required information is still missing or unclear","RED — there is a serious, evidence-supported concern that needs escalation"],c:0}
 ]},
 {slug:"ticket-management",title:"Ticket Management",pass:80,questions:[
  {q:"A Trainee claims a new recruitment ticket. What does taking ownership mean?",a:["They now have the authority to accept or reject the applicant","They coordinate the review, keep the ticket moving and maintain a clear status while authorized staff retain decision authority","Other Recruiters must stop reviewing the application"],c:1},
  {q:"Read the ticket conversation. What is the correct next step for the Trainee?",a:["Tell the applicant they are accepted because the ticket has been claimed","Keep the ticket organized, confirm the missing review step and ask the assigned authorized reviewer for direction","Close the ticket so another staff member can start again"],c:1},
  {q:"Which action is within a Recruiter Trainee’s responsibilities?",a:["Make the final accept/reject decision to save time","Review the information, ask neutral clarification questions and submit a documented recommendation","Change the applicant’s roles or bypass a required review"],c:1},
  {q:"An applicant becomes frustrated because the review is taking longer than expected. Which reply is the most professional?",a:["You need to stop messaging. We will decide whenever we want.","You are basically accepted, just wait a little longer.","Thanks for your patience. Your ticket is still under review. I will update the record when the next review step is complete; I cannot promise an outcome before the authorized decision."],c:2},
  {q:"A different Recruiter needs to take over your ticket at the end of your shift. Which handover note is complete and useful?",a:["“Please take over.”","“Looks fine, I think.”","“Ticket owner: Alex · Status: awaiting recent activity evidence · Reviewed: application and current screenshot · Recommendation: keep pending until evidence arrives · Next action: follow up with applicant · Updated: 20:12.”"],c:2}
 ]},
 {slug:"advanced-decisions",title:"Advanced Decisions & Escalation",pass:80,questions:[
  {q:"An applicant is a close friend of the Trainee reviewing their application. The friendship could affect the review. What should the Trainee do?",a:["Continue privately and try to remain objective","Disclose the relationship to the assigned Senior Recruiter or Owner and request an independent review","Reject the applicant immediately to avoid any risk"],c:1},
  {q:"A screenshot appears to have been edited, and key details do not match the application. What is the safest next step?",a:["Accuse the applicant publicly so others can investigate","Ignore the mismatch if the applicant is otherwise popular","Preserve the relevant evidence, document the specific concern and escalate it to a Senior Recruiter or Owner"],c:2},
  {q:"A Senior Recruiter verbally tells a Trainee to ignore a mandatory requirement, but there is no recorded approval or documented exception. What should happen?",a:["Treat the verbal message as final approval","Record the requirement and ask an authorized Senior Recruiter or Owner to confirm the exception through the proper process","Quietly remove the requirement from the checklist"],c:1},
  {q:"An applicant becomes angry and sends repeated messages after a serious integrity concern is escalated. What is the most appropriate response?",a:["Argue with the applicant and explain the internal suspicion","Promise that the concern will be dismissed if they stop messaging","Send a calm, limited status update, keep the discussion in the ticket and let the authorized reviewer handle the concern"],c:2},
  {q:"Which handover gives the Owner enough information to review a serious case?",a:["“This applicant seems suspicious. Please check.”","A factual timeline, the exact concern, relevant evidence location, actions already taken, applicant response and the decision or guidance needed","A screenshot sent by direct message with no explanation"],c:1}
 ]}
];
const finalQuestions=[
 {q:"A Trainee has completed their review and believes an applicant should be accepted. What is required?",a:["The Trainee accepts","A Recruiter/Senior Recruiter/Owner makes and records the official decision","The applicant self-approves"],c:1},
 {q:"You discover a screenshot may have been edited. What is the safest next step?",a:["Reject without explanation","Ask for verifiable replacement evidence and escalate if integrity remains in doubt","Ignore it"],c:1},
 {q:"A close friend does not meet a mandatory requirement. What do you do?",a:["Make an exception secretly","Apply the same standard and document the decision","Ask them to hide it"],c:1},
 {q:"A ticket is claimed by a Trainee. Can a Recruiter still review and decide?",a:["No, claim locks all staff out","Yes, the claim records ownership but does not remove staff oversight","Only after the Trainee approves"],c:1},
 {q:"Which data belongs in a decision log?",a:["Personal opinions","Actor, target, action, timestamp and necessary reason/context","Unrelated private messages"],c:1},
 {q:"A case is urgent but evidence is incomplete. What is best?",a:["Accept immediately","Mark urgency, request missing evidence and notify the appropriate senior reviewer","Delete the evidence"],c:1},
 {q:"The Owner has been asked for review. What should the requester provide?",a:["Only a ping","Reason, concise facts/evidence, recommendation and urgency","A demand for a specific result"],c:1},
 {q:"A member is accepted to the recruiter team. What is their starting role?",a:["Senior Recruiter","Recruiter Trainee","Owner"],c:1},
 {q:"What is the final exam pass mark?",a:["70%","80%","85%"],c:2},
 {q:"Does passing the final exam automatically promote a Trainee?",a:["Yes","No, Owner or Senior Recruiter approval is still required","Only if they ask"],c:1},
 {q:"A staff DM fails. What is correct?",a:["Record failure and provide a safe channel fallback","Claim delivery succeeded","Remove the application"],c:0},
 {q:"An applicant asks for another person's application details. What do you do?",a:["Share the details","Decline; keep applications confidential","Send a screenshot"],c:1},
 {q:"A recruiter makes a decision without checking the evidence. What is the best response?",a:["Ignore it","Request a documented review and correct the process","Delete the audit log"],c:1},
 {q:"A Trainee wants to change their own Discord role. What is allowed?",a:["Self-assign Recruiter","No; role changes are controlled by authorized staff/bot workflow","Ask another Trainee to do it"],c:1},
 {q:"A routine case has clear evidence and no conflict. What should happen?",a:["Follow the standard ticket workflow","Always escalate to Owner","Leave it unclaimed forever"],c:0}
];
function json(x:unknown,s=200){return new Response(JSON.stringify(x),{status:s,headers:{...cors,"Content-Type":"application/json"}})}
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{headers:cors}); if(req.method!=="POST")return json({error:"method_not_allowed"},405);
 const body=await req.json().catch(()=>({})); const action=String(body.action||"");
 const url=Deno.env.get("SUPABASE_URL")!, key=Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!; const admin=createClient(url,key);
 // Dedicated bot-to-site channel. The shared secret is stored only in the bot .env and Supabase secrets.
 if(action.startsWith("bot_")){
   const expected=Deno.env.get("NANZ_RECRUIT_BOT_SECRET")||"";
   const presented=req.headers.get("x-nanz-bot-secret")||"";
   if(expected.length<32||presented!==expected)return json({error:"bot_unauthorized"},401);
   const discordId=String(body.discord_user_id||"");
   if(!/^\\d{15,22}$/.test(discordId))return json({error:"invalid_discord_id"},400);

   if(action==="bot_enroll"){
     const {data:existing}=await admin.from("nanz_recruiter_profiles").select("id,status").eq("discord_user_id",discordId).maybeSingle();
     if(existing)return json({ok:true,profile:existing,already_enrolled:true});
     const {data,error}=await admin.from("nanz_recruiter_profiles").insert({discord_user_id:discordId,discord_username:String(body.discord_username||"").slice(0,100),status:"trainee"}).select("id,status").single();
     if(error)return json({error:"enrollment_failed"},500);
     return json({ok:true,profile:data});
   }

   if(action==="bot_pending_approvals"){
     const {data,error}=await admin.from("nanz_recruiter_profiles")
       .select("discord_user_id,discord_username,updated_at")
       .eq("status","exam_passed").is("owner_notified_at",null).limit(50);
     if(error)return json({error:"approval_queue_failed"},500);
     return json({items:data||[]});
   }

   if(action==="bot_mark_notified"){
     const {error}=await admin.from("nanz_recruiter_profiles").update({owner_notified_at:new Date().toISOString()})
       .eq("discord_user_id",discordId).eq("status","exam_passed").is("owner_notified_at",null);
     if(error)return json({error:"notification_mark_failed"},500);
     return json({ok:true});
   }

   if(action==="bot_pending_promotions"){
     const {data:profiles,error}=await admin.from("nanz_recruiter_profiles")
       .select("id,discord_user_id,discord_username,owner_approved_at,owner_approved_by,promotion_discord_sync_error")
       .eq("status","promotion_pending").order("owner_approved_at",{ascending:true}).limit(50);
     if(error)return json({error:"promotion_queue_failed"},500);
     const items=[];
     for(const profile of profiles||[]){
       const {data:review}=await admin.from("nanz_recruiter_exam_reviews")
         .select("id,reviewer_username,reviewer_role,reviewer_discord_id,reviewed_at")
         .eq("recruiter_id",profile.id).eq("status","approved").order("reviewed_at",{ascending:false}).limit(1).maybeSingle();
       if(review)items.push({...profile,review});
     }
     return json({items});
   }

   if(action==="bot_promotion_result"||action==="bot_promote"){
     const targetId=String(body.target_discord_user_id||discordId);
     if(!/^\\d{15,22}$/.test(targetId))return json({error:"invalid_target_discord_id"},400);
     const {data:profile}=await admin.from("nanz_recruiter_profiles").select("id,status")
       .eq("discord_user_id",targetId).maybeSingle();
     if(!profile)return json({error:"profile_not_found"},404);
     if(profile.status==="recruiter")return json({ok:true,already_promoted:true});
     if(profile.status!=="promotion_pending")return json({error:"promotion_not_approved"},409);
     const {data:review}=await admin.from("nanz_recruiter_exam_reviews").select("id,reviewer_role,reviewer_username")
       .eq("recruiter_id",profile.id).eq("status","approved").order("reviewed_at",{ascending:false}).limit(1).maybeSingle();
     if(!review)return json({error:"approved_review_not_found"},409);
     const succeeded=action==="bot_promote" ? true : body.success===true;
     const syncError=succeeded?null:String(body.error||"Discord role synchronization failed").slice(0,500);
     const changes=succeeded
       ? {status:"recruiter",promotion_discord_synced_at:new Date().toISOString(),promotion_discord_sync_error:null,updated_at:new Date().toISOString()}
       : {promotion_discord_sync_error:syncError,updated_at:new Date().toISOString()};
     const {data:updated,error}=await admin.from("nanz_recruiter_profiles").update(changes)
       .eq("id",profile.id).eq("status","promotion_pending").select("id,status,promotion_discord_synced_at,promotion_discord_sync_error").maybeSingle();
     if(error||!updated)return json({error:"promotion_status_update_failed"},500);
     await admin.from("nanz_recruiter_audit_logs").insert({
       actor_discord_id:discordId,
       action:succeeded?"DISCORD_RECRUITER_ROLE_SYNCED":"DISCORD_RECRUITER_ROLE_SYNC_FAILED",
       target_ref:targetId,
       details:{review_id:review.id,reviewer_role:review.reviewer_role,reviewer_username:review.reviewer_username,error:syncError}
     });
     return json({ok:true,profile:updated});
   }

   if(action==="bot_reset_exam"){
     const {data:profile}=await admin.from("nanz_recruiter_profiles")
       .select("id,status").eq("discord_user_id",discordId).maybeSingle();
     if(!profile)return json({error:"profile_not_found"},404);
     if(!["trainee","exam_passed"].includes(profile.status))return json({error:"profile_not_resettable"},409);
     const reviewerDiscordId=String(body.approved_by||"");
     if(!/^\\d{15,22}$/.test(reviewerDiscordId))return json({error:"owner_actor_required"},400);
     const reason=String(body.reason||"Owner-authorized exam reset").slice(0,1000);
     const now=new Date().toISOString();
     const {error:attemptError}=await admin.from("nanz_recruiter_exam_attempts").update({
       voided_at:now,voided_by:reviewerDiscordId,voided_reason:reason
     }).eq("recruiter_id",profile.id).is("voided_at",null);
     if(attemptError)return json({error:"exam_attempt_archive_failed"},500);
     const {error:reviewError}=await admin.from("nanz_recruiter_exam_reviews").update({
       status:"cancelled",
       reviewer_username:"Owner reset via NANZ bot",
       reviewer_role:"owner",
       reviewer_discord_id:reviewerDiscordId,
       decision_note:reason,
       reviewed_at:now
     }).eq("recruiter_id",profile.id).eq("status","pending");
     if(reviewError)return json({error:"pending_review_cancel_failed"},500);
     const {error:sessionError}=await admin.from("nanz_recruiter_exam_sessions").update({
       expires_at:now
     }).eq("recruiter_id",profile.id).is("submitted_at",null);
     if(sessionError)return json({error:"exam_sessions_expire_failed"},500);
     const {error:profileError}=await admin.from("nanz_recruiter_profiles").update({
       status:"trainee",owner_approved_at:null,owner_approved_by:null,owner_notified_at:null,
       promotion_discord_synced_at:null,promotion_discord_sync_error:null,updated_at:now
     }).eq("id",profile.id);
     if(profileError)return json({error:"profile_reset_failed"},500);
     const {error:auditError}=await admin.from("nanz_recruiter_audit_logs").insert({
       actor_discord_id:reviewerDiscordId,
       action:"OWNER_RESET_EXAM_ATTEMPTS",
       target_ref:discordId,
       details:{reason,attempts_archived:true}
     });
     if(auditError)return json({error:"audit_log_failed"},500);
     return json({ok:true,attempts_archived:true,profile_status:"trainee"});
   }
   return json({error:"unknown_bot_action"},400);
 }
 const auth=req.headers.get("Authorization")||""; const token=auth.replace(/^Bearer\s+/i,""); if(!token)return json({error:"authentication_required"},401);
 const anon=createClient(url,Deno.env.get("SUPABASE_ANON_KEY")||key);
 const {data:{user},error:uerr}=await anon.auth.getUser(token); if(uerr||!user)return json({error:"invalid_session"},401);
 // Discord OAuth identity only: do not accept a Discord ID supplied by the browser.
 const discordIdentity=user.identities?.find((identity)=>identity.provider==="discord"); const discordId=String(discordIdentity?.identity_data?.sub||discordIdentity?.identity_data?.provider_id||discordIdentity?.identity_data?.id||discordIdentity?.id||""); if(!/^\d{15,22}$/.test(discordId))return json({error:"discord_identity_missing",detail:"Sign in through Discord OAuth."},403);
 let {data:profile}=await admin.from("nanz_recruiter_profiles").select("*").eq("auth_user_id",user.id).maybeSingle();
 if(!profile){
   const {data:enrolled}=await admin.from("nanz_recruiter_profiles").select("*").eq("discord_user_id",discordId).is("auth_user_id",null).maybeSingle();
   if(!enrolled)return json({error:"not_enrolled",detail:"Your Discord account has not been accepted into NANZ Recruitment yet."},403);
   const {data:linked,error}=await admin.from("nanz_recruiter_profiles").update({auth_user_id:user.id,discord_username:user.user_metadata?.full_name||user.user_metadata?.name||null,updated_at:new Date().toISOString()}).eq("id",enrolled.id).select("*").single();
   if(error)return json({error:"identity_link_failed"},500); profile=linked;
 }
 if(profile.discord_user_id!==discordId)return json({error:"identity_mismatch"},403);
 if(action==="bootstrap"){
   const {data:mods,error:modsErr}=await admin.from("nanz_recruiter_modules").select("slug,title,description,sort_order,pass_percent").eq("is_active",true).order("sort_order");
   if(modsErr)return json({error:"modules_load_failed"},500);
   const {data:attempts,error:attemptErr}=await admin.from("nanz_recruiter_module_attempts")
     .select("module_slug,score_percent,passed,correct_count,total_questions,attempted_at").eq("recruiter_id",profile.id).order("attempted_at",{ascending:false});
   if(attemptErr)return json({error:"module_history_load_failed"},500);
   const {data:exams,error:examErr}=await admin.from("nanz_recruiter_exam_attempts")
     .select("id,score_percent,passed,attempt_number,correct_count,total_questions,submitted_at,voided_at,voided_by,voided_reason")
     .eq("recruiter_id",profile.id).order("attempt_number");
   if(examErr)return json({error:"exam_history_load_failed"},500);
   const {data:reviews}=await admin.from("nanz_recruiter_exam_reviews")
     .select("id,status,created_at,reviewed_at,reviewer_username,reviewer_role,decision_note")
     .eq("recruiter_id",profile.id).order("created_at",{ascending:false}).limit(10);
   const retryAfter={};
   const seen=new Set();
   for(const attempt of attempts||[]){
     if(seen.has(attempt.module_slug))continue;
     seen.add(attempt.module_slug);
     if(!attempt.passed){
       const until=new Date(attempt.attempted_at).getTime()+10*60*1000;
       if(until>Date.now())retryAfter[attempt.module_slug]=new Date(until).toISOString();
     }
   }
   let finalRetryAfter=null;
   const activeExams=(exams||[]).filter(attempt=>!attempt.voided_at);
   const lastExam=activeExams[activeExams.length-1];
   if(lastExam&&!lastExam.passed){
     const until=new Date(lastExam.submitted_at).getTime()+10*60*1000;
     if(until>Date.now())finalRetryAfter=new Date(until).toISOString();
   }
   return json({profile:{status:profile.status,discord_username:profile.discord_username},modules:mods,attempts:attempts||[],exams:exams||[],reviews:reviews||[],retry_after:retryAfter,final_retry_after:finalRetryAfter,final_pass_percent:85,max_exam_attempts:3});
 }
 if(action==="module_submit"){
   if(profile.status!=="trainee")return json({error:"training_not_available_for_current_status"},409);
   const slug=String(body.module_slug||"");
   const mod=modules.find(m=>m.slug===slug);
   if(!mod)return json({error:"invalid_module"},400);
   const answers=body.answers;
   if(!answers||typeof answers!=="object"||Array.isArray(answers))return json({error:"answers_required"},400);
   const answerKeys=Object.keys(answers);
   if(answerKeys.length!==mod.questions.length||mod.questions.some((_,i)=>!Number.isInteger(Number(answers[i]))||Number(answers[i])<0||Number(answers[i])>2))
     return json({error:"all_answers_required"},400);

   const moduleOrder=modules.map(m=>m.slug);
   const index=moduleOrder.indexOf(slug);
   if(index>0){
     const {data:prior,error:priorError}=await admin.from("nanz_recruiter_module_attempts")
       .select("module_slug,passed,attempted_at").eq("recruiter_id",profile.id).eq("passed",true);
     if(priorError)return json({error:"progress_check_failed"},500);
     const completed=new Set((prior||[]).map(row=>row.module_slug));
     if(moduleOrder.slice(0,index).some(required=>!completed.has(required)))return json({error:"previous_modules_incomplete"},409);
   }

   const {data:lastAttempt,error:lastError}=await admin.from("nanz_recruiter_module_attempts")
     .select("passed,attempted_at").eq("recruiter_id",profile.id).eq("module_slug",slug)
     .order("attempted_at",{ascending:false}).limit(1).maybeSingle();
   if(lastError)return json({error:"attempt_history_failed"},500);
   if(lastAttempt&&!lastAttempt.passed){
     const retryAt=new Date(new Date(lastAttempt.attempted_at).getTime()+10*60*1000);
     if(retryAt.getTime()>Date.now())return json({error:"retry_locked",retry_after:retryAt.toISOString(),retry_in_seconds:Math.ceil((retryAt.getTime()-Date.now())/1000)},429);
   }

   const selected={};
   let correct=0;
   mod.questions.forEach((question,i)=>{
     const answer=Number(answers[i]);
     selected[String(i)]=answer;
     if(answer===question.c)correct++;
   });
   const pct=Math.round(correct/mod.questions.length*10000)/100;
   const passed=pct>=mod.pass;
   const {error:saveError}=await admin.from("nanz_recruiter_module_attempts").insert({
     recruiter_id:profile.id,module_slug:slug,score_percent:pct,passed,
     correct_count:correct,total_questions:mod.questions.length,
     answers:{items:mod.questions.map((question,i)=>({question_index:i,question:question.q,choices:question.a,selected_option:selected[String(i)],selected_answer:question.a[selected[String(i)]]}))}
   });
   if(saveError)return json({error:"save_failed"},500);
   return json({score_percent:pct,passed,required_percent:mod.pass,correct,total:mod.questions.length,answers_saved:true});
 }
 if(action==="final_questions"){
   if(profile.status!=="trainee")return json({error:"final_exam_not_available_for_current_status"},409);
   const {data:completed,error:completedError}=await admin.from("nanz_recruiter_module_attempts")
     .select("module_slug").eq("recruiter_id",profile.id).eq("passed",true);
   if(completedError)return json({error:"progress_check_failed"},500);
   const done=new Set((completed||[]).map(x=>x.module_slug));
   if(modules.some(m=>!done.has(m.slug)))return json({error:"modules_incomplete"},409);
   const {data:exams,error:examsError}=await admin.from("nanz_recruiter_exam_attempts")
     .select("attempt_number,passed,submitted_at,voided_at").eq("recruiter_id",profile.id)
     .is("voided_at",null).order("attempt_number",{ascending:false}).limit(1);
   if(examsError)return json({error:"exam_history_failed"},500);
   if(exams?.[0]?.passed)return json({error:"already_passed"},409);
   if((exams?.[0]?.attempt_number||0)>=3)return json({error:"owner_unlock_required"},403);
   if(exams?.[0]&&!exams[0].passed){
     const retryAt=new Date(new Date(exams[0].submitted_at).getTime()+10*60*1000);
     if(retryAt.getTime()>Date.now())return json({error:"retry_locked",retry_after:retryAt.toISOString(),retry_in_seconds:Math.ceil((retryAt.getTime()-Date.now())/1000)},429);
   }
   const order=finalQuestions.map((_,i)=>i).sort(()=>Math.random()-.5);
   const session=crypto.randomUUID();
   const {error:sessionError}=await admin.from("nanz_recruiter_exam_sessions").insert({
     id:session,recruiter_id:profile.id,question_order:order,
     expires_at:new Date(Date.now()+45*60*1000).toISOString()
   });
   if(sessionError)return json({error:"exam_session_create_failed"},500);
   return json({session_id:session,expires_in_seconds:2700,questions:order.map((idx,n)=>({id:String(n),q:finalQuestions[idx].q,a:finalQuestions[idx].a}))});
 }
 if(action==="final_submit"){
   if(profile.status!=="trainee")return json({error:"final_exam_not_available_for_current_status"},409);
   const session=String(body.session_id||"");
   if(!/^[0-9a-f-]{36}$/i.test(session))return json({error:"invalid_exam_session"},400);
   const {data:sess,error:sessError}=await admin.from("nanz_recruiter_exam_sessions")
     .select("id,question_order,expires_at,submitted_at")
     .eq("id",session).eq("recruiter_id",profile.id).maybeSingle();
   if(sessError)return json({error:"exam_session_load_failed"},500);
   if(!sess||sess.submitted_at||new Date(sess.expires_at)<new Date())return json({error:"invalid_or_expired_exam"},409);
   const answers=body.answers;
   const order=sess.question_order as number[];
   if(!answers||typeof answers!=="object"||Array.isArray(answers)||Object.keys(answers).length!==order.length)
     return json({error:"all_answers_required"},400);
   let correct=0;
   if(order.some((_,displayIndex)=>!Number.isInteger(Number(answers[displayIndex]))||Number(answers[displayIndex])<0||Number(answers[displayIndex])>2))
     return json({error:"invalid_answer_value"},400);
   const items=order.map((questionIndex,displayIndex)=>{
     const selected=Number(answers[displayIndex]);
     const question=finalQuestions[questionIndex];
     const isCorrect=selected===question.c;
     if(isCorrect)correct++;
     return {question_index:questionIndex,display_index:selected===undefined?displayIndex:displayIndex,question:question.q,choices:question.a,selected_option:selected,selected_answer:question.a[selected]};
   });
   const {data:saved,error:saveError}=await admin.rpc("nanz_recruiter_save_exam_attempt",{
     p_recruiter_id:profile.id,
     p_exam_session_id:session,
     p_correct_count:correct,
     p_total_questions:order.length,
     p_answers:{items}
   });
   if(saveError){
     const message=String(saveError.message||"");
     const allowed=["modules_incomplete","already_passed","owner_unlock_required","retry_locked","invalid_or_expired_exam","profile_not_exam_eligible"];
     const reason=allowed.find(code=>message.includes(code));
     return json({error:reason||"save_failed"},reason==="retry_locked"?429:reason?409:500);
   }
   return json(saved);
 }
 return json({error:"unknown_action"},400);
});
