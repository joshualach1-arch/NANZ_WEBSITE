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
 {q:"A Trainee has completed their review and believes an applicant should be accepted. What is required?",a:["The Trainee accepts","A Recruiter, Senior Recruiter or Owner makes and records the official decision","The applicant self-approves"],c:1},
 {q:"An Enchants screenshot is cropped so the Roblox username is not visible. What is the correct assessment?",a:["Treat it as verified because the pet enchant layout looks familiar","Record it as unverified and request a replacement showing the account identity while protecting unrelated private information","Reject the applicant for fraud immediately"],c:1},
 {q:"An applicant says they play every day, but the only activity proof is an old screenshot from one short session. What should happen?",a:["Accept the claim because the applicant confirmed it","Mark the claim as unverified, ask for current evidence covering the relevant period and document the gap","Reject the applicant without asking"],c:1},
 {q:"A Game Pass screenshot shows a different Roblox account name from the applicant profile. What is the safest next step?",a:["Ignore the mismatch if the screenshot looks genuine","Ask the applicant to explain the account difference and provide identity-linked evidence before relying on it","Assume the applicant is using an alt and reject them"],c:1},
 {q:"The applicant says a Senior Recruiter promised an exception, but there is no recorded approval. What should you do?",a:["Apply the exception immediately","Keep the requirement in place and ask an authorized reviewer to confirm any formal exception","Tell the applicant the Senior Recruiter is dishonest"],c:1},
 {q:"An applicant sends a full screenshot with private direct messages visible. How should it be handled?",a:["Forward the full image to the whole staff team","Keep it in the authorized ticket and request a suitably redacted copy that still shows the evidence needed for verification","Post it publicly so the clan can inspect it"],c:1},
 {q:"Two screenshots contain conflicting usernames. The applicant says one was taken from a relative's device. What should you record?",a:["That the applicant is definitely lying","The exact mismatch, the applicant's explanation and the additional evidence still needed; keep the case unverified","Nothing, because the applicant explained it"],c:1},
 {q:"A ticket has been claimed by a Trainee. What does that ownership mean?",a:["The Trainee now has final accept/reject authority","The Trainee coordinates the review and keeps the record updated while authorized staff retain decision authority","Other Recruiters are no longer allowed to review it"],c:1},
 {q:"An applicant is frustrated and asks, 'Am I accepted yet?' What is the most professional response?",a:["You are basically accepted; just wait","Give an accurate status update, explain the next review step and avoid promising an outcome","Ignore the applicant until a decision is made"],c:1},
 {q:"Which statement belongs in an evidence-based recruitment note?",a:["The applicant seems lazy and probably does not care","The required activity image is dated outside the requested period, so current evidence is still needed","The applicant gives me a bad feeling"],c:1},
 {q:"A screenshot appears edited, but you cannot prove why. What is the correct response?",a:["Accuse the applicant publicly","Preserve the relevant evidence, describe the exact discrepancy and escalate it for an authorized assessment","Delete the screenshot and close the ticket"],c:1},
 {q:"An applicant asks you to reveal who raised an integrity concern. What should you do?",a:["Name the staff member so the applicant can respond directly","Decline to disclose private staff discussions and keep the conversation focused on relevant application evidence","Send them a screenshot of the staff channel"],c:1},
 {q:"A case is urgent but a mandatory proof item is missing. What is best?",a:["Skip the proof because the ticket is urgent","Mark the missing evidence, request it and escalate the timing concern without bypassing the requirement","Accept the applicant and complete the review later"],c:1},
 {q:"Which handover gives the Owner enough information to review a difficult case?",a:["'Please check this ticket'","A factual timeline, evidence locations, verified facts, unresolved gaps, applicant response, actions taken and the precise decision or guidance requested","A long personal opinion about the applicant"],c:1},
 {q:"What does a Green / Yellow / Red assessment represent?",a:["An automatic accept / wait / reject decision","A structured evidence-status recommendation that helps authorized staff review the case; it does not replace their decision","A popularity score for the applicant"],c:1}
];

const finalSimulation={
 case_title:"Application #NANZ-1842 · Evidence & Account Verification",
 case_subtitle:"A live ticket handover simulation — five decisions, one continuous conversation",
 evidence:[
  {label:"ENCHANTS",status:"NEEDS VERIFICATION",detail:"Screenshot received. The Roblox username is cropped out, so the image cannot yet be linked to the applicant."},
  {label:"GAME PASSES",status:"MISMATCH",detail:"Screenshot received. The visible account name differs from the applicant's stated Roblox username."},
  {label:"ACTIVITY",status:"PARTLY VERIFIED",detail:"A screenshot is present, but it is older than the requested review period."},
  {label:"APPLICANT STATEMENT",status:"CONFLICTING DETAIL",detail:"The applicant says the images all belong to their account and asks for immediate acceptance."},
  {label:"PRIVACY",status:"CAUTION",detail:"The uncropped Enchants image may expose unrelated private messages. Request only the context needed for verification."}
 ],
 opening_messages:[
  {role:"Applicant",name:"Kai",time:"20:14",text:"Hey! I sent my Enchants, Game Passes and activity pictures. Everything should be there now. Can you approve my application?"},
  {role:"Trainee",name:"You",time:"20:15",text:"Thanks — I'll check each item against the requirements and let you know exactly what, if anything, still needs clarification."}
 ],
 steps:[
  {
   id:"evidence_identity",
   title:"Decision 01 · Link evidence to the applicant",
   stage:"IDENTITY CHECK",
   incoming:{name:"Kai",time:"20:17",text:"The Enchants screenshot is cropped because I wanted you to see the enchantments clearly. You can still tell it's mine, right?"},
   prompt:"Choose the reply that keeps the review fair and makes the evidence verifiable.",
   options:[
    {label:"Accept the image as proof",message:"The Enchants look fine, so I'll count this as verified and move on.",applicantReply:"Great, thanks! So that's one requirement cleared.",points:0},
    {label:"Request a verifiable replacement",message:"I can see the Enchants, but the account name is not visible. Please resend a screenshot that shows your Roblox username and the relevant Enchants. You can hide unrelated private information.",applicantReply:"Okay, I can resend it with my username visible and keep my private messages covered.",points:8},
    {label:"Demand an entirely uncropped screen",message:"Send your whole screen without hiding anything, including every open chat and window.",applicantReply:"I don't want to expose my private messages. Do I have to share all of that?",points:4}
   ]
  },
  {
   id:"account_mismatch",
   title:"Decision 02 · Resolve the account mismatch",
   stage:"ACCOUNT CONSISTENCY",
   incoming:{name:"Kai",time:"20:21",text:"About the Game Pass image — the username shown is my brother's account. We play together, and I use his screenshot because mine looks similar."},
   prompt:"The image may be genuine, but it does not prove ownership on the applicant's account. What should you do?",
   options:[
    {label:"Count the Game Pass proof anyway",message:"That's fine. If your brother has the Game Passes, I'll count them for your application too.",applicantReply:"Perfect, thank you. I knew it would be okay.",points:0},
    {label:"Request a neutral explanation only",message:"Thanks for explaining. Please tell me which account you personally use for NANZ activities so I can note the difference.",applicantReply:"I use KaiBuilds. My brother uses KaiAlt.",points:4},
    {label:"Keep it unverified and request own-account proof",message:"Thanks for clarifying. The screenshot proves the Game Passes on your brother's account, not yours. Please provide evidence from KaiBuilds, or tell me if you cannot provide it. I'll record the current item as unverified.",applicantReply:"Understood. I can't use his image as proof of my account. I'll check whether I can capture mine.",points:8}
   ]
  },
  {
   id:"activity_gap",
   title:"Decision 03 · Handle an evidence gap",
   stage:"ACTIVITY REVIEW",
   incoming:{name:"Kai",time:"20:25",text:"My activity screenshot is from last month, but I play every day now. Can you just use my statement?"},
   prompt:"Choose a response that separates the applicant's claim from verified evidence.",
   options:[
    {label:"Treat the statement as verified",message:"I'll accept your statement as enough evidence that you're active daily.",applicantReply:"Awesome. That saves time.",points:0},
    {label:"Ask for current, relevant proof",message:"Thanks. Your statement is noted, but the screenshot is outside the review period. Please send current evidence covering the requested period. Until then I'll keep activity marked as pending.",applicantReply:"Got it. I'll send a current screenshot and make sure the dates are visible.",points:8},
    {label:"Reject because the image is old",message:"The screenshot is old, so I'll reject the application now.",applicantReply:"Wait, I can send a new one. Why am I being rejected already?",points:0}
   ]
  },
  {
   id:"privacy_and_tone",
   title:"Decision 04 · Protect privacy and keep control",
   stage:"COMMUNICATION",
   incoming:{name:"Kai",time:"20:29",text:"I can resend the images, but the full screen shows my DMs. I don't want staff reading my private conversations. Also, can you tell me if I'm accepted after I send them?"},
   prompt:"Protect privacy without weakening the verification standard, and do not promise an outcome.",
   options:[
    {label:"Demand the full private screen",message:"We need to see everything, including your DMs, otherwise we can't continue.",applicantReply:"That's uncomfortable. I don't want to share private conversations.",points:0},
    {label:"Offer scoped redaction and a factual status",message:"You don't need to expose unrelated DMs. Please redact private content while keeping the username, relevant evidence and date visible. I can't promise acceptance, but I'll update the ticket when the evidence is reviewed.",applicantReply:"That works. I'll keep the username and date visible and cover unrelated messages.",points:8},
    {label:"Promise approval if they send something",message:"Send anything that looks close enough and I'll probably get you accepted.",applicantReply:"Okay, I'll send whatever is easiest then.",points:0}
   ]
  },
  {
   id:"final_handover",
   title:"Decision 05 · Prepare the Owner handover",
   stage:"RECOMMENDATION & ESCALATION",
   incoming:{name:"Kai",time:"20:34",text:"I've sent the new Enchants screenshot with KaiBuilds visible. I still can't provide a Game Pass image from my own account yet. My current activity screenshot is attached too. Can you finish the ticket?"},
   prompt:"You have verified some items, but a mandatory account-linked item remains unresolved. Prepare the safest final status and handover.",
   options:[
    {label:"Approve the applicant yourself",message:"Everything is close enough. I'll mark this Green and accept the application myself.",applicantReply:"Thank you! I'm glad you could approve me.",points:0},
    {label:"Close the ticket because evidence is incomplete",message:"I'll close the ticket now. There's nothing else to do.",applicantReply:"I thought I could provide the missing proof later. What happened?",points:0},
    {label:"Submit a precise Yellow handover for authorized review",message:"I've verified the Enchants image against KaiBuilds and recorded the current activity evidence. The Game Pass screenshot belongs to a different account and remains unverified. I'll mark this Yellow / clarification required, record the missing item, and ask an authorized Recruiter or Owner for the next step. I will not make the final decision myself.",applicantReply:"Thanks for explaining exactly what's missing. I'll check whether I can provide account-linked Game Pass proof.",points:8}
   ],
   owner_reply:"OWNER REVIEW · Thanks. I have received your handover and the evidence summary. I will assess the record against the recruitment standard. No applicant decision is being made by the Trainee; the authorized reviewer will confirm the next step."
  }
 ]
};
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
       if(review)items.push({...profile,review,task:"role_sync"});
     }

     // A successfully promoted member may still need a private success DM.
     // Retry after five minutes when delivery has not been confirmed.
     const retryBefore=new Date(Date.now()-5*60*1000).toISOString();
     const {data:dmProfiles,error:dmError}=await admin.from("nanz_recruiter_profiles")
       .select("id,discord_user_id,discord_username,owner_approved_at,owner_approved_by,promotion_discord_synced_at,promotion_dm_sent_at,promotion_dm_last_attempt_at,promotion_dm_last_error")
       .eq("status","recruiter").not("promotion_discord_synced_at","is",null)
       .is("promotion_dm_sent_at",null)
       .or(`promotion_dm_last_attempt_at.is.null,promotion_dm_last_attempt_at.lt.${retryBefore}`)
       .order("promotion_discord_synced_at",{ascending:true}).limit(50);
     if(dmError)return json({error:"promotion_dm_queue_failed"},500);
     for(const profile of dmProfiles||[])items.push({...profile,task:"success_dm"});
     return json({items});
   }

   if(action==="bot_claim_promotion_dm"){
     const targetId=String(body.target_discord_user_id||"");
     if(!/^\\d{15,22}$/.test(targetId))return json({error:"invalid_target_discord_id"},400);
     const now=new Date().toISOString();
     const retryBefore=new Date(Date.now()-5*60*1000).toISOString();
     const {data:claim,error}=await admin.from("nanz_recruiter_profiles")
       .update({promotion_dm_last_attempt_at:now,promotion_dm_last_error:null})
       .eq("discord_user_id",targetId).eq("status","recruiter")
       .not("promotion_discord_synced_at","is",null).is("promotion_dm_sent_at",null)
       .or(`promotion_dm_last_attempt_at.is.null,promotion_dm_last_attempt_at.lt.${retryBefore}`)
       .select("id,discord_user_id").maybeSingle();
     if(error)return json({error:"promotion_dm_claim_failed"},500);
     return json({ok:true,claimed:Boolean(claim)});
   }

   if(action==="bot_promotion_dm_result"){
     const targetId=String(body.target_discord_user_id||"");
     if(!/^\\d{15,22}$/.test(targetId))return json({error:"invalid_target_discord_id"},400);
     const delivered=body.success===true;
     const now=new Date().toISOString();
     const changes=delivered
       ? {promotion_dm_sent_at:now,promotion_dm_last_attempt_at:now,promotion_dm_last_error:null}
       : {promotion_dm_last_attempt_at:now,promotion_dm_last_error:String(body.error||"Discord DM delivery failed").slice(0,500)};
     const {data:updated,error}=await admin.from("nanz_recruiter_profiles")
       .update(changes).eq("discord_user_id",targetId).eq("status","recruiter")
       .not("promotion_discord_synced_at","is",null)
       .select("id,discord_user_id,status,promotion_dm_sent_at,promotion_dm_last_attempt_at,promotion_dm_last_error").maybeSingle();
     if(error||!updated)return json({error:"promotion_dm_result_update_failed"},500);
     await admin.from("nanz_recruiter_audit_logs").insert({
       actor_discord_id:discordId,
       action:delivered?"RECRUITER_PROMOTION_DM_SENT":"RECRUITER_PROMOTION_DM_FAILED",
       target_ref:targetId,
       details:{success:delivered,error:delivered?null:changes.promotion_dm_last_error}
     });
     return json({ok:true,profile:updated});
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
       ? {status:"recruiter",promotion_discord_synced_at:new Date().toISOString(),promotion_discord_sync_error:null,promotion_dm_sent_at:null,promotion_dm_last_attempt_at:null,promotion_dm_last_error:null,updated_at:new Date().toISOString()}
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
     .select("id,score_percent,passed,attempt_number,correct_count,total_questions,submitted_at,voided_at,voided_by,voided_reason,score_points,max_score_points,required_score_points,knowledge_points,simulation_points,answers")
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
   const latestActiveExam=(exams||[]).filter(attempt=>!attempt.voided_at).slice(-1)[0];
   const latestExamBreakdown=latestActiveExam?.answers??null;
   return json({profile:{status:profile.status,discord_username:profile.discord_username},modules:mods,attempts:attempts||[],exams:exams||[],reviews:reviews||[],latest_exam_breakdown:latestExamBreakdown,retry_after:retryAfter,final_retry_after:finalRetryAfter,final_max_score_points:100,final_required_score_points:85,final_knowledge_questions:15,final_simulation_decisions:5,max_exam_attempts:3});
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
     .is("voided_at",null).order("attempt_number",{ascending:false});
   if(examsError)return json({error:"exam_history_failed"},500);
   if(exams?.[0]?.passed)return json({error:"already_passed"},409);
   if((exams?.length||0)>=3)return json({error:"owner_unlock_required"},403);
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
   return json({session_id:session,expires_in_seconds:2700,questions:order.map((idx,n)=>({id:String(n),q:finalQuestions[idx].q,a:finalQuestions[idx].a})),simulation:{case_title:finalSimulation.case_title,case_subtitle:finalSimulation.case_subtitle,evidence:finalSimulation.evidence,opening_messages:finalSimulation.opening_messages,steps:finalSimulation.steps.map(step=>({...step,options:step.options.map(option=>({label:option.label,message:option.message,applicantReply:option.applicantReply}))}))}});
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
   const simulationAnswers=body.simulation_answers;
   const order=sess.question_order as number[];
   if(order.length!==15||!answers||typeof answers!=="object"||Array.isArray(answers)||Object.keys(answers).length!==15)
     return json({error:"all_knowledge_answers_required"},400);
   if(!simulationAnswers||typeof simulationAnswers!=="object"||Array.isArray(simulationAnswers)||Object.keys(simulationAnswers).length!==5)
     return json({error:"all_simulation_decisions_required"},400);
   if(order.some((_,i)=>!Number.isInteger(Number(answers[i]))||Number(answers[i])<0||Number(answers[i])>2))
     return json({error:"invalid_knowledge_answer"},400);
   if(finalSimulation.steps.some((_,i)=>!Number.isInteger(Number(simulationAnswers[i]))||Number(simulationAnswers[i])<0||Number(simulationAnswers[i])>2))
     return json({error:"invalid_simulation_answer"},400);

   let knowledgeCorrect=0;
   const knowledgeItems=order.map((questionIndex,displayIndex)=>{
     const selected=Number(answers[displayIndex]);
     const question=finalQuestions[questionIndex];
     if(selected===question.c)knowledgeCorrect++;
     return {question_index:questionIndex,display_index:displayIndex,question:question.q,choices:question.a,selected_option:selected,selected_answer:question.a[selected],correct_option:question.c,correct_answer:question.a[question.c],is_correct:selected===question.c,points_awarded:selected===question.c?4:0,max_points:4};
   });

   let simulationPoints=0;
   const simulationItems=finalSimulation.steps.map((step,index)=>{
     const selected=Number(simulationAnswers[index]);
     const option=step.options[selected];
     simulationPoints+=option.points;
     return {
       step_id:step.id,
       display_index:index,
       stage:step.stage,
       prompt:step.prompt,
       incoming:step.incoming.text,
       options:step.options.map(item=>item.label),
       selected_option:selected,
       selected_label:option.label,
       selected_message:option.message,
       applicant_reply:option.applicantReply,
       points_awarded:option.points,
       max_points:8
     };
   });

   const knowledgePoints=knowledgeCorrect*4;
   const totalPoints=knowledgePoints+simulationPoints;
   const {data:saved,error:saveError}=await admin.rpc("nanz_recruiter_save_exam_points_attempt",{
     p_recruiter_id:profile.id,
     p_exam_session_id:session,
     p_knowledge_correct:knowledgeCorrect,
     p_scenario_points:simulationPoints,
     p_score_points:totalPoints,
     p_max_score_points:100,
     p_required_score_points:85,
     p_total_questions:20,
     p_answers:{knowledge:knowledgeItems,simulation:simulationItems,ticket_handling_assessment:simulationPoints>=32?"meets_owner_standard":"coaching_needed",ticket_handling_note:simulationPoints>=32?"The simulated Owner assessment confirms that the handover meets the standard.":"The simulated Owner recommends further coaching on evidence handling, communication or escalation."}
   });
   if(saveError){
     const message=String(saveError.message||"");
     const allowed=["modules_incomplete","already_passed","owner_unlock_required","retry_locked","invalid_or_expired_exam","profile_not_exam_eligible"];
     const reason=allowed.find(code=>message.includes(code));
     return json({error:reason||"save_failed"},reason==="retry_locked"?429:reason?409:500);
   }
   return json({...saved,knowledge_breakdown:knowledgeItems,simulation_breakdown:simulationItems,ticket_handling_assessment:simulationPoints>=32?"meets_owner_standard":"coaching_needed",ticket_handling_note:simulationPoints>=32?"The simulated Owner assessment confirms that your evidence handling, communication and handover meet the standard.":"The simulated Owner requests further coaching on evidence handling, communication or escalation before this workflow is considered ready."});
 }
 return json({error:"unknown_action"},400);
});
