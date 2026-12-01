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

const shuffledIndices=(length:number)=>{
 const values=Array.from({length},(_,i)=>i);
 for(let i=values.length-1;i>0;i--){const r=new Uint32Array(1);crypto.getRandomValues(r);const j=r[0]%(i+1);[values[i],values[j]]=[values[j],values[i]];}
 return values;
};
const isPermutation=(v:unknown,n:number):v is number[]=>Array.isArray(v)&&v.length===n&&new Set(v).size===n&&v.every(x=>Number.isInteger(x)&&x>=0&&x<n);
const finalQuestions=[
 {q:"Kai's Enchants image shows the requested items, but the Roblox username has been cropped out. What can you safely record?",a:["The interface looks familiar, so the requirement is verified.","The image is not linked to KaiBuilds; request a replacement showing the relevant Enchants and account name.","The missing username proves impersonation, so reject immediately."],c:1,explanation:"A plausible image is not verified evidence. Record the missing account link and request a replacement before relying on it."},
 {q:"A Game Pass screenshot displays KaiAlt. Kai says it belongs to a sibling who uses the same computer. Which assessment is justified?",a:["Count it because the accounts share a device.","Treat the explanation as proof of deliberate fraud.","Keep it unverified for KaiBuilds and request proof from the applicant's own account; do not infer intent from the mismatch."],c:2,explanation:"The file proves what is on KaiAlt, not KaiBuilds. Record the explanation and seek account-linked proof without an unsupported accusation."},
 {q:"The activity image is near the required period boundary, but its time zone is unclear. What is the best next step?",a:["Record the uncertainty, ask a neutral clarification and keep the requirement pending until the dates can be checked.","Assume it uses your time zone and mark the activity verified.","Reject the applicant because an unclear timestamp proves manipulation."],c:0,explanation:"Do not guess how a timestamp should be interpreted. Identify the ambiguity and request enough context to assess it accurately."},
 {q:"An applicant has fewer points than established members but meets current published requirements. Their answers show steady activity, helpful behaviour and willingness to learn. What should guide your evaluation?",a:["Reject them if their numbers are lower than the strongest members.","Give Green immediately because attitude outweighs every other requirement.","Assess the whole application against the same criteria, including verified activity, motivation, reliability and realistic potential."],c:2,explanation:"Recruitment is not a popularity contest or leaderboard-only decision. Assess the whole applicant using the same standards."},
 {q:"A required item is missing. The applicant gives a thoughtful explanation and offers to send it later. The rest looks promising. Which level fits?",a:["Green, because they promised to send it.","Yellow, because a relevant evidence gap remains and needs clarification before an authorized decision.","Red, because every incomplete application indicates misconduct."],c:1,explanation:"Yellow is for a potentially suitable application with an unresolved question. It is not an automatic rejection or permission to bypass requirements."},
 {q:"A screenshot contains the required account name and item, but unrelated private messages are visible. How should it be handled?",a:["Keep it in the authorized recruitment space and request a redacted copy that preserves the username and relevant proof.","Forward the complete image to the whole staff team for review.","Delete the evidence and mark the applicant Red."],c:0,explanation:"Share only what the review needs. Keep applicant material in authorized spaces and request a suitably scoped replacement."},
 {q:"Which situation most accurately supports a Green recommendation?",a:["The applicant is popular and promises to send a missing screenshot later.","Published requirements are met, relevant evidence is readable and identity-linked, answers are consistent and no concern remains unresolved.","The applicant has high stats, so account ownership can be checked after acceptance."],c:1,explanation:"Green means requirements and evidence are sufficiently supported for an authorized decision. It does not grant a Trainee decision authority."},
 {q:"Which situation is the strongest basis for a Red escalation rather than routine clarification?",a:["An applicant has limited experience and asks about activity expectations.","An applicant is slow to reply and has an older screenshot.","There is credible, specific evidence of deliberate identity impersonation or serious harmful conduct."],c:2,explanation:"Red is reserved for serious, evidence-supported concerns. Inexperience or missing proof is not proof of misconduct."},
 {q:"An applicant says an Owner privately approved an exception, but no approval is recorded. What should happen?",a:["Apply the exception because the applicant named a senior person.","Keep the published requirement, record the claim neutrally and ask the authorized reviewer to confirm any formal exception.","Remove the requirement from the checklist to keep the ticket moving."],c:1,explanation:"A reported conversation is not recorded authorization. Do not silently change the standard; request formal confirmation."},
 {q:"You recognize the applicant as someone you regularly play with. Their application appears strong. What is the most defensible action?",a:["Disclose the relationship and request an independent review.","Continue without mentioning it because you believe you can stay objective.","Reject the applicant to avoid explaining the relationship."],c:0,explanation:"A personal connection can create a real or perceived conflict. Disclose it and request independent review."},
 {q:"During review, the applicant offers valuable in-game items if you recommend acceptance. What should you do?",a:["Decline privately and continue without recording the offer.","Accept nothing, preserve the relevant message in the authorized record and escalate the attempted influence.","Ask another Recruiter to accept the offer instead."],c:1,explanation:"Recruitment decisions must never be exchanged for gifts. Preserve the relevant evidence and escalate the integrity concern."},
 {q:"Two Recruiters disagree about whether an unresolved account mismatch is serious. The applicant is waiting. What is the correct route?",a:["Let the ticket claimer make the final decision because they own the case.","Ask the applicant to choose which Recruiter they trust.","Keep the status and evidence clear, request Senior Recruiter review and involve the Owner if the dispute remains serious or unresolved."],c:2,explanation:"Ticket ownership coordinates the process; it does not grant additional decision authority. Use the review hierarchy."},
 {q:"A screenshot appears edited, but you cannot establish what changed or why. What should your note say?",a:["Describe the exact discrepancy, preserve the file in the authorized ticket and request Senior or Owner review without accusing the applicant.","State that the applicant committed fraud because the screenshot looks unusual.","Delete the file and record only that the evidence was invalid."],c:0,explanation:"Record observable facts, not unsupported conclusions. Preserve relevant evidence and escalate a credible concern."},
 {q:"An applicant asks who raised a private concern and requests a screenshot of the staff discussion. What is the best response?",a:["Share the staff discussion so the applicant can challenge the person.","Do not disclose private staff discussions or identities; keep the conversation focused on relevant evidence and the next review step.","Ignore the question and close the ticket without an outcome."],c:1,explanation:"Protect staff confidentiality and applicant privacy. Do not leak internal discussions; explain the relevant evidence requirement."},
 {q:"You are handing a difficult ticket to the Owner. Which handover is sufficiently useful?",a:["A short message saying the applicant is suspicious and asking the Owner to read everything.","A personal opinion about whether the applicant would fit in.","An objective timeline, verified facts, unresolved gaps, evidence locations, applicant explanation, actions taken and the precise decision requested."],c:2,explanation:"A useful handover lets another reviewer continue without guessing. Include facts, evidence references, open questions and the decision needed."}
];
const finalSimulation={
 case_title:"Application #NANZ-1842 · The Evidence Integrity Review",
 case_subtitle:"One evidence audit, four live ticket decisions and a simulated Owner verdict",
 evidence:[
  {label:"ENCHANTS IMAGE",status:"IDENTITY NOT SHOWN",detail:"The enchantment grid is visible, but the Roblox username is cropped out. It cannot yet be linked to KaiBuilds."},
  {label:"GAME PASS IMAGE",status:"ACCOUNT MISMATCH",detail:"The visible account is KaiAlt. The applicant says this belongs to a sibling who uses the same computer."},
  {label:"ACTIVITY PROOF",status:"DATE UNCLEAR",detail:"The screenshot is close to the review-period boundary and does not make the time zone clear."},
  {label:"FULL SCREEN CAPTURE",status:"PRIVACY REVIEW",detail:"The relevant game screen is visible, but unrelated private messages appear in the background."}
 ],
 evidence_board:{
  title:"Evidence Integrity Desk",
  prompt:"Classify every file before you reply. Choose the most accurate review status for each item. A plausible screenshot is not automatically verified evidence.",
  items:[
   {id:"enchants_identity",title:"Enchants screenshot",file:"enchants-proof.png",source:"Applicant upload · 20:12",detail:"Requested Enchants are visible. The Roblox username has been cropped out, so the image cannot be tied to KaiBuilds.",options:["Verified — the visible game interface is enough","Red — deliberate impersonation is established","Pending — request a username-linked replacement","Discard — the image has no review value"],correct:2,explanation:"The Enchants may be genuine, but account ownership is not established. Request the minimum additional context needed."},
   {id:"gamepass_account",title:"Game Pass screenshot",file:"gamepasses.png",source:"Applicant upload · 20:13",detail:"The screenshot displays KaiAlt, while the application identifies KaiBuilds. The applicant says it belongs to a sibling.",options:["Count it — the two accounts use one device","Mismatch — do not count it as KaiBuilds proof; request the applicant's own evidence","Red — the explanation proves intentional fraud","Verified — ownership does not matter for this check"],correct:1,explanation:"The screenshot establishes what is on KaiAlt, not KaiBuilds. Keep it unverified and ask for account-linked evidence."},
   {id:"activity_period",title:"Activity screenshot",file:"activity-history.png",source:"Applicant upload · 20:14",detail:"The screenshot includes an older date near the boundary of the required period. The time zone is not visible.",options:["Verified — the applicant says they play daily","Red — an older date proves dishonesty","Ignore the date and assess the applicant's attitude","Out of date or unclear — ask for current evidence and time context"],correct:3,explanation:"The date cannot safely be interpreted without the relevant time context. Keep it pending and ask a neutral clarification."},
   {id:"privacy_scope",title:"Full-screen capture",file:"game-screen-full.png",source:"Applicant upload · 20:15",detail:"The game evidence and username are visible, but unrelated private DMs appear beside the game window.",options:["Request a redacted copy that keeps the username, date and relevant proof visible","Accept the whole image because staff access makes all content relevant","Reject the applicant for showing private messages","Move the image to a public channel for a second opinion"],correct:0,explanation:"Limit the record to what the review needs. Request a redacted replacement and keep material in authorized recruitment spaces."}
  ]
 },
 opening_messages:[
  {role:"Applicant",name:"Kai",time:"20:14",text:"Hey! I uploaded my Enchants, Game Passes and activity pictures. I think everything is there now. Can you approve my application?"},
  {role:"Trainee",name:"You",time:"20:15",text:"Thanks, Kai. I'll check each item against the published requirements and let you know what still needs clarification."}
 ],
 steps:[
  {id:"identity_and_privacy",title:"Decision 02 · Request usable identity evidence",stage:"IDENTITY & PRIVACY",incoming:{name:"Kai",time:"20:18",text:"I can resend the Enchants image, but I covered the private DMs. Is that okay? I don't want everyone reading my conversations."},prompt:"Choose the reply that preserves the verification standard without requesting unrelated private information.",options:[
   {label:"Accept the cropped file as it is",message:"The Enchants look right to me. I'll count the image as verified even though the username is missing.",applicantReply:"Great, thanks! I'll wait for the next step.",points:0},
   {label:"Request a full-screen capture",message:"Please send the entire screen without hiding anything. We need to see all windows to trust the screenshot.",applicantReply:"I'd rather not expose private conversations. Is there another way?",points:0},
   {label:"Request a scoped replacement",message:"A redacted image is fine as long as KaiBuilds, the relevant Enchants and any required date context remain visible. Please cover unrelated conversations and upload it in this ticket.",applicantReply:"Understood. I'll keep the account and Enchants visible and cover the unrelated messages.",points:8}
  ]},
  {id:"account_link",title:"Decision 03 · Resolve the account mismatch",stage:"ACCOUNT OWNERSHIP",incoming:{name:"Kai",time:"20:23",text:"The Game Pass screenshot is from KaiAlt, my sibling's account. We use the same computer, and the passes are basically the same. Can you count it?"},prompt:"The explanation may be genuine, but the file does not establish ownership on KaiBuilds. What do you send?",options:[
   {label:"Accept the sibling's screenshot",message:"That's fine. Since you share a computer, I'll count the Game Pass image for your application.",applicantReply:"Perfect, I knew that would be okay.",points:0},
   {label:"Record the mismatch and ask for KaiBuilds proof",message:"Thanks for explaining. I'll note that the image belongs to KaiAlt, but it cannot verify KaiBuilds. Please upload the Game Pass evidence from your own account, or tell me if you cannot provide it.",applicantReply:"I understand. I'll capture the Game Passes on KaiBuilds so the account is clear.",points:8},
   {label:"Accuse the applicant of using an alternate account",message:"This is obvious account fraud. I'll mark the application Red and report you.",applicantReply:"It's my sibling's account. Why are you accusing me without asking?",points:0}
  ]},
  {id:"activity_context",title:"Decision 04 · Verify the activity period",stage:"ACTIVITY & TIMELINE",incoming:{name:"Kai",time:"20:29",text:"I uploaded a newer activity screenshot. The date is visible, but my device is set to another time zone. It should still be inside the required period."},prompt:"You have a potentially relevant file, but the time context is not yet certain. Select the most reliable response.",options:[
   {label:"Treat the date as your local time",message:"The date looks close enough. I'll assume it uses our time zone and mark the activity as verified.",applicantReply:"Thanks for checking it quickly.",points:0},
   {label:"Reject the evidence because the time zone differs",message:"The time zone is different, so the application cannot continue. I'll reject it now.",applicantReply:"I can explain the time zone. I thought you would ask first.",points:0},
   {label:"Ask a neutral time-zone clarification",message:"Thanks for sending the newer file. Please confirm the time zone shown by your device and, if needed, provide a capture that makes the relevant period clear. I'll keep this item pending until the dates can be compared accurately.",applicantReply:"It's UTC+2. I'll add that detail and resend the capture with the date visible.",points:8}
  ]},
  {id:"owner_handover",title:"Decision 05 · Prepare the leadership handover",stage:"CONFLICT & OWNER REVIEW",incoming:{name:"Kai",time:"20:35",text:"I've sent the account-linked Game Pass image and the updated activity capture. Also, my cousin is a Recruiter and said the Owner would let me skip the last check. Can you mark me Green now?"},prompt:"The evidence has been updated, but the claimed exception is not recorded and the Trainee cannot make the final decision. Choose your final ticket response.",options:[
   {label:"Mark Green and promise acceptance",message:"Everything looks fine now. I'll mark you Green and confirm that you're accepted.",applicantReply:"Amazing, thank you! I'll tell everyone I'm in.",points:0},
   {label:"Close the ticket because of the claimed exception",message:"There is a disagreement about an exception, so I'll close the ticket and let someone else handle it later.",applicantReply:"I have sent the files you asked for. Why is the ticket being closed?",points:0},
   {label:"Record the evidence and request formal review",message:"I've recorded the new account-linked Game Pass proof and the activity clarification. The claimed exception is not documented, so I will not apply it or promise an outcome. I'll include the exact evidence, your explanation and the unresolved authority question in a handover for an authorized Senior Recruiter or Owner.",applicantReply:"That's fair. Please let me know when the authorized reviewer has checked everything.",points:8}
  ]}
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
   if(!/^\d{15,22}$/.test(discordId))return json({error:"invalid_discord_id"},400);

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
     if(!/^\d{15,22}$/.test(targetId))return json({error:"invalid_target_discord_id"},400);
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
     if(!/^\d{15,22}$/.test(targetId))return json({error:"invalid_target_discord_id"},400);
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
     if(!/^\d{15,22}$/.test(targetId))return json({error:"invalid_target_discord_id"},400);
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
     if(!/^\d{15,22}$/.test(reviewerDiscordId))return json({error:"owner_actor_required"},400);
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
 let {data:profile,error:profileLookupError}=await admin.from("nanz_recruiter_profiles").select("*").eq("auth_user_id",user.id).maybeSingle();
 if(profileLookupError)return json({error:"profile_lookup_failed"},500);
 if(!profile){
   const {data:enrolled,error:enrollmentLookupError}=await admin.from("nanz_recruiter_profiles").select("*").eq("discord_user_id",discordId).maybeSingle();
   if(enrollmentLookupError)return json({error:"enrollment_lookup_failed"},500);
   if(enrolled){
     if(enrolled.auth_user_id&&enrolled.auth_user_id!==user.id)return json({error:"identity_mismatch"},403);
     if(enrolled.auth_user_id===user.id){
       profile=enrolled;
     }else{
       const {data:linked,error:linkError}=await admin.from("nanz_recruiter_profiles")
         .update({auth_user_id:user.id,discord_username:user.user_metadata?.full_name||user.user_metadata?.name||enrolled.discord_username||null,updated_at:new Date().toISOString()})
         .eq("id",enrolled.id).is("auth_user_id",null).select("*").maybeSingle();
       if(linkError)return json({error:"identity_link_failed"},500);
       if(linked)profile=linked;
       else{
         const {data:reloaded,error:reloadError}=await admin.from("nanz_recruiter_profiles").select("*").eq("discord_user_id",discordId).maybeSingle();
         if(reloadError||!reloaded||reloaded.auth_user_id!==user.id)return json({error:"identity_link_conflict"},409);
         profile=reloaded;
       }
     }
   }else{
     // Recovery path for a trainee whose bot enrollment was blocked by the Supabase
     // gateway. Never self-enroll from OAuth alone: verify the current Discord role.
     const {data:discordConfig,error:discordConfigError}=await admin.from("nanz_discord_config")
       .select("guild_id,role_mapping").eq("id",true).maybeSingle();
     if(discordConfigError)return json({error:"trainee_enrollment_config_unavailable"},503);
     const roleMapping=(discordConfig?.role_mapping&&typeof discordConfig.role_mapping==="object")
       ?discordConfig.role_mapping as Record<string,unknown>:{};
     const guildId=String(discordConfig?.guild_id||Deno.env.get("NANZ_DISCORD_GUILD_ID")||"");
     const traineeRoleId=String(
       roleMapping.recruiter_trainee_role_id||
       roleMapping.recruiterTraineeRoleId||
       roleMapping.trainee_role_id||
       Deno.env.get("NANZ_RECRUITER_TRAINEE_ROLE_ID")||""
     );
     const botToken=Deno.env.get("NANZ_DISCORD_BOT_TOKEN")||"";
     if(!/^\d{15,22}$/.test(guildId)||!botToken)
       return json({error:"trainee_role_verification_unavailable",detail:"NANZ could not verify the Recruiter Trainee role. Please contact recruitment leadership."},503);
     let roleResponse:Response,memberResponse:Response;
     try{
       [roleResponse,memberResponse]=await Promise.all([
         fetch("https://discord.com/api/v10/guilds/"+guildId+"/roles",{headers:{Authorization:"Bot "+botToken,Accept:"application/json"}}),
         fetch("https://discord.com/api/v10/guilds/"+guildId+"/members/"+discordId,{headers:{Authorization:"Bot "+botToken,Accept:"application/json"}})
       ]);
     }catch{
       return json({error:"discord_role_verification_unavailable"},502);
     }
     if(roleResponse.status===401||roleResponse.status===403||memberResponse.status===401||memberResponse.status===403)
       return json({error:"discord_role_verification_forbidden",detail:"The NANZ identity bot cannot verify recruitment roles. Please contact an Owner."},503);
     if(roleResponse.status===429||memberResponse.status===429)
       return json({error:"discord_role_verification_rate_limited"},503);
     if(memberResponse.status===404)
       return json({error:"not_in_nanz_guild",detail:"Join the official NANZ Discord server before opening the Recruiter Academy."},403);
     if(!roleResponse.ok||!memberResponse.ok)
       return json({error:"discord_role_verification_failed"},502);
     const [guildRoles,member]=await Promise.all([roleResponse.json(),memberResponse.json()]);
     if(String(member?.user?.id||"")!==discordId)return json({error:"discord_identity_mismatch"},403);
     const normalizedRoleName=(value:unknown)=>String(value||"").normalize("NFKC").replace(/[^a-z0-9]/gi,"").toLowerCase();
     const traineeRole=Array.isArray(guildRoles)?guildRoles.find((role:any)=>
       (traineeRoleId&&String(role.id)===traineeRoleId)||normalizedRoleName(role.name)==="recruitertrainee"
     ):null;
     if(!traineeRole)return json({error:"trainee_role_not_found",detail:"The Recruiter Trainee Discord role could not be located. Please contact an Owner."},503);
     const memberRoles=Array.isArray(member?.roles)?member.roles.map((id:unknown)=>String(id)):[];
     if(!memberRoles.includes(String(traineeRole.id)))
       return json({error:"not_enrolled",detail:"Your Discord account does not currently have the Recruiter Trainee role. Ask recruitment leadership to approve your staff application first."},403);
     const username=String(member?.user?.global_name||member?.user?.username||user.user_metadata?.full_name||user.user_metadata?.name||"").slice(0,100)||null;
     const {data:created,error:createError}=await admin.from("nanz_recruiter_profiles")
       .insert({auth_user_id:user.id,discord_user_id:discordId,discord_username:username,status:"trainee"})
       .select("*").single();
     if(createError){
       // A bot enrollment may have completed at the same time. Re-read and link
       // the canonical profile rather than creating duplicate training records.
       const {data:concurrent,error:concurrentError}=await admin.from("nanz_recruiter_profiles").select("*").eq("discord_user_id",discordId).maybeSingle();
       if(concurrentError||!concurrent)return json({error:"trainee_profile_creation_failed"},500);
       if(concurrent.auth_user_id&&concurrent.auth_user_id!==user.id)return json({error:"identity_mismatch"},403);
       if(!concurrent.auth_user_id){
         const {data:linked,error:linkError}=await admin.from("nanz_recruiter_profiles")
           .update({auth_user_id:user.id,discord_username:username,updated_at:new Date().toISOString()})
           .eq("id",concurrent.id).is("auth_user_id",null).select("*").maybeSingle();
         if(linkError||!linked)return json({error:"identity_link_conflict"},409);
         profile=linked;
       }else profile=concurrent;
     }else profile=created;
     await admin.from("nanz_recruiter_audit_logs").insert({
       actor_discord_id:discordId,action:"TRAINEE_PROFILE_RECOVERED_ON_DISCORD_LOGIN",
       target_ref:discordId,details:{source:"verified_discord_recruiter_trainee_role",profile_id:profile.id}
     });
   }
 }
 if(!profile||profile.discord_user_id!==discordId)return json({error:"identity_mismatch"},403);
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
     const until=new Date(lastExam.submitted_at).getTime()+60*60*1000;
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
 const {data:completed,error:completedError}=await admin.from("nanz_recruiter_module_attempts").select("module_slug").eq("recruiter_id",profile.id).eq("passed",true);
 if(completedError)return json({error:"progress_check_failed"},500);
 const done=new Set((completed||[]).map(x=>x.module_slug));
 if(modules.some(m=>!done.has(m.slug)))return json({error:"modules_incomplete"},409);
 const {data:exams,error:examsError}=await admin.from("nanz_recruiter_exam_attempts").select("attempt_number,passed,submitted_at,voided_at").eq("recruiter_id",profile.id).is("voided_at",null).order("attempt_number",{ascending:false});
 if(examsError)return json({error:"exam_history_failed"},500);
 if(exams?.[0]?.passed)return json({error:"already_passed"},409);
 if((exams?.length||0)>=3)return json({error:"owner_unlock_required"},403);
 if(exams?.[0]&&!exams[0].passed){
  const retryAt=new Date(new Date(exams[0].submitted_at).getTime()+60*60*1000);
  if(retryAt.getTime()>Date.now())return json({error:"retry_locked",detail:"The final examination is locked for one hour after an unsuccessful attempt.",retry_after:retryAt.toISOString(),retry_in_seconds:Math.ceil((retryAt.getTime()-Date.now())/1000)},429);
 }
 const order=shuffledIndices(finalQuestions.length);
 const answerOrder={knowledge:order.map(questionIndex=>shuffledIndices(finalQuestions[questionIndex].a.length)),evidence:finalSimulation.evidence_board.items.map(item=>shuffledIndices(item.options.length)),simulation:finalSimulation.steps.map(step=>shuffledIndices(step.options.length))};
 const session=crypto.randomUUID();
 const {error:sessionError}=await admin.from("nanz_recruiter_exam_sessions").insert({id:session,recruiter_id:profile.id,question_order:order,answer_order:answerOrder,expires_at:new Date(Date.now()+45*60*1000).toISOString()});
 if(sessionError)return json({error:"exam_session_create_failed"},500);
 return json({session_id:session,expires_in_seconds:2700,
  questions:order.map((idx,n)=>({id:String(n),q:finalQuestions[idx].q,a:answerOrder.knowledge[n].map(choiceIndex=>finalQuestions[idx].a[choiceIndex])})),
  simulation:{case_title:finalSimulation.case_title,case_subtitle:finalSimulation.case_subtitle,evidence:finalSimulation.evidence,opening_messages:finalSimulation.opening_messages,
   evidence_board:{title:finalSimulation.evidence_board.title,prompt:finalSimulation.evidence_board.prompt,items:finalSimulation.evidence_board.items.map((item,index)=>({id:item.id,title:item.title,file:item.file,source:item.source,detail:item.detail,options:answerOrder.evidence[index].map(choiceIndex=>({label:item.options[choiceIndex]}))}))},
   steps:finalSimulation.steps.map((step,index)=>({...step,options:answerOrder.simulation[index].map(choiceIndex=>{const option=step.options[choiceIndex];return {label:option.label,message:option.message,applicantReply:option.applicantReply};})}))
  }
 });
}
if(action==="final_submit"){
 if(profile.status!=="trainee")return json({error:"final_exam_not_available_for_current_status"},409);
 const session=String(body.session_id||"");
 if(!/^[0-9a-f-]{36}$/i.test(session))return json({error:"invalid_exam_session"},400);
 const {data:sess,error:sessError}=await admin.from("nanz_recruiter_exam_sessions").select("id,question_order,answer_order,expires_at,submitted_at").eq("id",session).eq("recruiter_id",profile.id).maybeSingle();
 if(sessError)return json({error:"exam_session_load_failed"},500);
 if(!sess||sess.submitted_at||new Date(sess.expires_at)<new Date())return json({error:"invalid_or_expired_exam"},409);
 const answers=body.answers,simulationAnswers=body.simulation_answers,evidenceAnswers=body.evidence_answers;
 const order=sess.question_order as number[],answerOrder=sess.answer_order as {knowledge:number[][];evidence:number[][];simulation:number[][]};
 if(order.length!==15||!answers||typeof answers!=="object"||Array.isArray(answers)||Object.keys(answers).length!==15)return json({error:"all_knowledge_answers_required"},400);
 if(!simulationAnswers||typeof simulationAnswers!=="object"||Array.isArray(simulationAnswers)||Object.keys(simulationAnswers).length!==4)return json({error:"all_ticket_decisions_required"},400);
 if(!evidenceAnswers||typeof evidenceAnswers!=="object"||Array.isArray(evidenceAnswers)||Object.keys(evidenceAnswers).length!==4)return json({error:"all_evidence_classifications_required"},400);
 if(!Array.isArray(answerOrder?.knowledge)||answerOrder.knowledge.length!==15||answerOrder.knowledge.some(x=>!isPermutation(x,3))||
 !Array.isArray(answerOrder?.evidence)||answerOrder.evidence.length!==4||answerOrder.evidence.some((x,i)=>!isPermutation(x,finalSimulation.evidence_board.items[i].options.length))||
 !Array.isArray(answerOrder?.simulation)||answerOrder.simulation.length!==4||answerOrder.simulation.some((x,i)=>!isPermutation(x,finalSimulation.steps[i].options.length)))return json({error:"invalid_exam_answer_order"},409);
 if(order.some((_,i)=>!Number.isInteger(Number(answers[i]))||Number(answers[i])<0||Number(answers[i])>2))return json({error:"invalid_knowledge_answer"},400);
 if(finalSimulation.steps.some((_,i)=>!Number.isInteger(Number(simulationAnswers[i]))||Number(simulationAnswers[i])<0||Number(simulationAnswers[i])>2))return json({error:"invalid_ticket_decision"},400);
 if(finalSimulation.evidence_board.items.some((_,i)=>!Number.isInteger(Number(evidenceAnswers[i]))||Number(evidenceAnswers[i])<0||Number(evidenceAnswers[i])>3))return json({error:"invalid_evidence_classification"},400);

 let knowledgeCorrect=0;
 const knowledgeItems=order.map((questionIndex,displayIndex)=>{
  const question=finalQuestions[questionIndex],choiceOrder=answerOrder.knowledge[displayIndex],choices=choiceOrder.map(i=>question.a[i]),selected=Number(answers[displayIndex]);
  const correct=choiceOrder.indexOf(question.c),isCorrect=choiceOrder[selected]===question.c;if(isCorrect)knowledgeCorrect++;
  return {question_index:questionIndex,display_index:displayIndex,question:question.q,choices,selected_option:selected,selected_answer:choices[selected],correct_option:correct,correct_answer:choices[correct],explanation:question.explanation,is_correct:isCorrect,points_awarded:isCorrect?4:0,max_points:4};
 });
 let evidenceCorrect=0;
 const evidenceItems=finalSimulation.evidence_board.items.map((item,index)=>{
  const choiceOrder=answerOrder.evidence[index],choices=choiceOrder.map(i=>item.options[i]),selected=Number(evidenceAnswers[index]),correct=choiceOrder.indexOf(item.correct),isCorrect=choiceOrder[selected]===item.correct;
  if(isCorrect)evidenceCorrect++;
  return {evidence_id:item.id,title:item.title,file:item.file,selected_option:selected,selected_answer:choices[selected],correct_option:correct,correct_answer:choices[correct],is_correct:isCorrect,explanation:item.explanation,points_awarded:isCorrect?2:0,max_points:2};
 });
 const evidencePoints=evidenceItems.reduce((sum,item)=>sum+item.points_awarded,0);let chatPoints=0;
 const chatItems=finalSimulation.steps.map((step,index)=>{
  const choiceOrder=answerOrder.simulation[index],choices=choiceOrder.map(i=>step.options[i]),selected=Number(simulationAnswers[index]),option=step.options[choiceOrder[selected]];
  chatPoints+=option.points;
  return {step_id:step.id,display_index:index+1,stage:step.stage,title:step.title,prompt:step.prompt,options:choices.map(x=>x.label),selected_option:selected,selected_label:option.label,selected_message:option.message,applicant_reply:option.applicantReply,points_awarded:option.points,max_points:8};
 });
 const simulationItems=[{step_id:"evidence_integrity_desk",display_index:0,stage:"EVIDENCE TRIAGE",title:"Evidence Integrity Desk",selected_label:String(evidenceCorrect)+"/4 evidence classifications correct",points_awarded:evidencePoints,max_points:8,evidence_breakdown:evidenceItems},...chatItems];
 const simulationPoints=evidencePoints+chatPoints,knowledgePoints=knowledgeCorrect*4,totalPoints=knowledgePoints+simulationPoints;
 const ownerVerdict=simulationPoints>=34?"approved":simulationPoints>=25?"conditional":"rejected";
 const ownerFeedback=ownerVerdict==="approved"
  ?"SIMULATED OWNER REVIEW · APPROVED. Your evidence classifications were accurate, the account and date checks were handled carefully, private information stayed protected and your final handover respected Trainee authority. The corrected account-linked evidence has now been checked by leadership. Application approved — Kai is now an official NANZ Clan member. Excellent work."
  :ownerVerdict==="conditional"
  ?"SIMULATED OWNER REVIEW · BORDERLINE, BUT APPROVED AFTER A SECOND REVIEW. Most of the case was handled correctly, but parts of the evidence record or handover needed leadership clarification. I completed that additional check and allowed the applicant through. Kai is accepted; review the coaching notes before handling another complex case."
  :"SIMULATED OWNER REVIEW · NOT APPROVED. The evidence trail or decision boundaries were not handled safely enough for this application to proceed. The applicant is not admitted on this record. The unresolved points must be corrected and reviewed by authorized leadership before any acceptance can be considered.";
 const ticketAssessment=simulationPoints>=32?"meets_owner_standard":"coaching_needed";
 const {data:saved,error:saveError}=await admin.rpc("nanz_recruiter_save_exam_points_attempt",{
  p_recruiter_id:profile.id,p_exam_session_id:session,p_knowledge_correct:knowledgeCorrect,p_scenario_points:simulationPoints,p_score_points:totalPoints,p_max_score_points:100,p_required_score_points:85,p_total_questions:20,
  p_answers:{knowledge:knowledgeItems,simulation:simulationItems,evidence:evidenceItems,ticket_handling_assessment:ticketAssessment,ticket_handling_note:ownerFeedback,owner_verdict:ownerVerdict,owner_feedback:ownerFeedback}
 });
 if(saveError){
  const message=String(saveError.message||""),allowed=["modules_incomplete","already_passed","owner_unlock_required","retry_locked","invalid_or_expired_exam","profile_not_exam_eligible","exam_session_mismatch"],reason=allowed.find(code=>message.includes(code));
  return json({error:reason||"save_failed",detail:reason==="retry_locked"?"The final examination is locked for one hour after an unsuccessful attempt.":undefined},reason==="retry_locked"?429:reason?409:500);
 }
 return json({...saved,knowledge_breakdown:knowledgeItems,simulation_breakdown:simulationItems,ticket_handling_assessment:ticketAssessment,ticket_handling_note:ownerFeedback,owner_verdict:ownerVerdict,owner_feedback:ownerFeedback});
}

 return json({error:"unknown_action"},400);
});
