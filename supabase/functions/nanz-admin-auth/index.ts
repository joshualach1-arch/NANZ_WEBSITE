import { createClient } from "npm:@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization, Apikey, X-Client-Info"};
const json=(v:unknown,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{...cors,"Content-Type":"application/json"}});
const enc=new TextEncoder();
const hash=async(v:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(v)))).map(x=>x.toString(16).padStart(2,"0")).join("");
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32))).map(x=>x.toString(16).padStart(2,"0")).join("");
const tempPassword=()=>{const chars="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%_-";return Array.from(crypto.getRandomValues(new Uint8Array(32))).map(x=>chars[x%chars.length]).join("")};
const validUser=(v:string)=>/^[a-zA-Z0-9._-]{3,32}$/.test(v);
const validPass=(v:string)=>v.length>=14&&v.length<=128&&/[a-z]/.test(v)&&/[A-Z]/.test(v)&&/[0-9]/.test(v)&&/[^A-Za-z0-9]/.test(v);
const requestDiscordId=async(req:Request,db:ReturnType<typeof createClient>):Promise<string|null>=>{
 const bearer=(req.headers.get("Authorization")||"").replace(/^Bearer\s+/i,"");
 if(!bearer)return null;
 const {data,error}=await db.auth.getUser(bearer);
 if(error||!data?.user)return null;
 const identity=data.user.identities?.find((item)=>item.provider==="discord");
 const id=String(identity?.identity_data?.sub||identity?.identity_data?.provider_id||identity?.identity_data?.id||identity?.id||"");
 return /^\d{15,22}$/.test(id)?id:null;
};
const readRecruiterRoleConfig=async(db:ReturnType<typeof createClient>)=>{
 const {data,error}=await db.from("nanz_discord_config").select("guild_id,role_mapping").eq("id",true).maybeSingle();
 if(error)throw new Error("discord_role_config_read_failed");
 const mapping=(data?.role_mapping&&typeof data.role_mapping==="object")?data.role_mapping as Record<string,unknown>:{};
 const ownerRoleId=String(mapping.owner_role_id||mapping.ownerRoleId||mapping.owner_role||mapping.owner||mapping.Owner||"");
 const seniorRoleId=String(mapping.senior_recruiter_role_id||mapping.seniorRecruiterRoleId||mapping.senior_recruiter_role||mapping.senior_recruiter||mapping["Senior Recruiter"]||"");
 const guildId=String(data?.guild_id||"");
 return {guildId,ownerRoleId,seniorRoleId};
};

const verifyDiscordGuildRole=async(discordId:string,db:ReturnType<typeof createClient>)=>{
 const config=await readRecruiterRoleConfig(db);
 if(!/^\\d{15,22}$/.test(config.guildId)||(!/^\\d{15,22}$/.test(config.ownerRoleId)&&!/^\\d{15,22}$/.test(config.seniorRoleId))){
   return {ok:false as const,error:"discord_role_configuration_missing",status:503};
 }
 const botToken=Deno.env.get("NANZ_DISCORD_BOT_TOKEN")??"";
 if(!botToken)return {ok:false as const,error:"discord_bot_not_configured",status:503};
 let memberResponse:Response;
 try{
   memberResponse=await fetch(`https://discord.com/api/v10/guilds/${config.guildId}/members/${discordId}`,{
     headers:{Authorization:`Bot ${botToken}`,Accept:"application/json"}
   });
 }catch{
   return {ok:false as const,error:"discord_api_unavailable",status:502};
 }
 if(memberResponse.status===404)return {ok:false as const,error:"not_in_nanz_guild",status:403};
 if(memberResponse.status===401||memberResponse.status===403)return {ok:false as const,error:"discord_bot_member_lookup_forbidden",status:503};
 if(memberResponse.status===429)return {ok:false as const,error:"discord_api_rate_limited",status:503};
 if(!memberResponse.ok)return {ok:false as const,error:"discord_membership_check_failed",status:502};
 const member=await memberResponse.json().catch(()=>null);
 if(String(member?.user?.id||"")!==discordId)return {ok:false as const,error:"discord_identity_mismatch",status:403};
 const roles=Array.isArray(member?.roles)?member.roles.map((id:unknown)=>String(id)):[];
 if(config.ownerRoleId&&roles.includes(config.ownerRoleId))return {ok:true as const,role:"owner" as const,guild_id:config.guildId};
 if(config.seniorRoleId&&roles.includes(config.seniorRoleId))return {ok:true as const,role:"senior_recruiter" as const,guild_id:config.guildId};
 return {ok:false as const,error:"discord_admin_role_required",status:403};
};

const enforceDiscordBinding=async(req:Request,db:ReturnType<typeof createClient>,account:{access_role:string;discord_user_id:string|null})=>{
 if(!account.discord_user_id)return {ok:true as const};
 const discordId=await requestDiscordId(req,db);
 if(!discordId||discordId!==account.discord_user_id)return {ok:false as const,error:"discord_identity_mismatch",status:403};
 const roleCheck=await verifyDiscordGuildRole(discordId,db);
 if(!roleCheck.ok)return roleCheck;
 if(roleCheck.role!==account.access_role)return {ok:false as const,error:"discord_admin_role_changed",status:403};
 return {ok:true as const};
};
Deno.serve(async(req)=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:cors});
 if(req.method!=="POST")return json({error:"method_not_allowed"},405);
 try{
  const b=await req.json().catch(()=>({}));const action=String(b.action??"");
  const db=createClient(Deno.env.get("SUPABASE_URL")??"",Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")??"");
  if(action==="bootstrap"){
   const expected=Deno.env.get("NANZ_ADMIN_BOOTSTRAP_SECRET")??"";
   if(expected.length<32||String(b.bootstrap_secret??"")!==expected)return json({error:"bootstrap_not_authorized"},401);
   const {count,error}=await db.from("nanz_admin_accounts").select("id",{count:"exact",head:true});
   if(error)return json({error:"database_unavailable"},503);if((count??0)>0)return json({error:"already_bootstrapped"},409);
   const username="nanz-owner";const password=tempPassword();
   const {error:insertError}=await db.rpc("nanz_admin_bootstrap_account",{p_username:username,p_password:password});
   if(insertError)return json({error:"bootstrap_failed"},500);
   return json({ok:true,username,password,notice:"Copy once. You must change it after first login."});
  }
  if(action==="discord_admin_login"){
   const discordId=await requestDiscordId(req,db);
   if(!discordId)return json({error:"discord_identity_missing",detail:"Continue with Discord to authenticate your NANZ account."},401);
   const roleCheck=await verifyDiscordGuildRole(discordId,db);
   if(!roleCheck.ok)return json({error:roleCheck.error,detail:roleCheck.error==="discord_role_configuration_missing"?"Owner and Senior Recruiter role IDs have not been configured yet. An Owner must set them in the legacy Admin settings first.":roleCheck.error==="discord_guild_members_scope_required"?"Reconnect Discord and approve the guilds.members.read permission.":"Your Discord account does not currently have an authorized NANZ role."},roleCheck.status);

   const {data:account,error:accountError}=await db.rpc("nanz_admin_discord_account_get_or_create",{
     p_discord_user_id:discordId,
     p_access_role:roleCheck.role
   });
   if(accountError||!account?.id)return json({error:"discord_admin_account_create_failed"},500);

   const rawToken=token();
   const {error:sessionError}=await db.from("nanz_admin_sessions").insert({
     account_id:account.id,
     token_hash:await hash(rawToken),
     expires_at:new Date(Date.now()+8*60*60*1000).toISOString()
   });
   if(sessionError)return json({error:"admin_session_create_failed"},500);
   await db.from("nanz_admin_accounts").update({last_login_at:new Date().toISOString()}).eq("id",account.id);
   return json({ok:true,token:rawToken,username:account.username,access_role:roleCheck.role,discord_user_id:discordId,expires_in:28800});
  }

  if(action==="login"){
   const username=String(b.username??"").trim();const password=String(b.password??"");
   if(!username||!password)return json({error:"credentials_required"},400);
   const {data:a}=await db.from("nanz_admin_accounts").select("id,username,password_hash,must_change_credentials,access_role,discord_user_id").eq("username",username).maybeSingle();
   if(!a)return json({error:"invalid_credentials"},401);
   const {data:valid}=await db.rpc("nanz_admin_password_verify",{p_account_id:a.id,p_password:password});
   if(!valid)return json({error:"invalid_credentials"},401);
   const binding=await enforceDiscordBinding(req,db,a);
   if(!binding.ok)return json({error:binding.error,detail:binding.error==="discord_bot_not_configured"?"The NANZ Discord bot token is not configured for server-side role verification.":binding.error==="discord_bot_member_lookup_forbidden"?"The NANZ Discord bot cannot read guild members. Check that the bot is in the server and has the required access.":binding.error==="discord_admin_role_changed"?"Your Discord role changed. Sign out and sign in again.":binding.error==="discord_admin_role_required"?"Your Discord account does not currently have the Owner or Senior Recruiter role in NANZ.":"The current Discord identity or guild role could not be verified."},binding.status);
   const raw=token();const {error}=await db.from("nanz_admin_sessions").insert({account_id:a.id,token_hash:await hash(raw),expires_at:new Date(Date.now()+8*60*60*1000).toISOString()});
   if(error)return json({error:"login_failed"},500);
   await db.from("nanz_admin_accounts").update({last_login_at:new Date().toISOString()}).eq("id",a.id);
   return json({ok:true,token:raw,username:a.username,must_change_credentials:a.must_change_credentials,access_role:a.access_role,discord_user_id:a.discord_user_id,expires_in:28800});
  }
  const raw=String(b.token??"");if(!raw)return json({error:"unauthorized"},401);
  const {data:s}=await db.from("nanz_admin_sessions").select("id,account_id,expires_at,revoked_at").eq("token_hash",await hash(raw)).maybeSingle();
  if(!s||s.revoked_at||new Date(s.expires_at).getTime()<=Date.now())return json({error:"session_expired"},401);
  const {data:a}=await db.from("nanz_admin_accounts").select("id,username,must_change_credentials,access_role,discord_user_id").eq("id",s.account_id).maybeSingle();
  if(!a)return json({error:"account_missing"},401);
  const binding=await enforceDiscordBinding(req,db,a);
   if(!binding.ok)return json({error:binding.error,detail:binding.error==="discord_bot_not_configured"?"The NANZ Discord bot token is not configured for server-side role verification.":binding.error==="discord_bot_member_lookup_forbidden"?"The NANZ Discord bot cannot read guild members. Check that the bot is in the server and has the required access.":binding.error==="discord_admin_role_changed"?"Your Discord role changed. Sign out and sign in again.":binding.error==="discord_admin_role_required"?"Your Discord account does not currently have the Owner or Senior Recruiter role in NANZ.":"The current Discord identity or guild role could not be verified."},binding.status);
  if(action==="verify"){await db.from("nanz_admin_sessions").update({last_seen_at:new Date().toISOString()}).eq("id",s.id);return json({ok:true,username:a.username,must_change_credentials:a.must_change_credentials,access_role:a.access_role,discord_user_id:a.discord_user_id});}
  if(action==="logout"){await db.from("nanz_admin_sessions").update({revoked_at:new Date().toISOString()}).eq("id",s.id);return json({ok:true});}
  if(a.must_change_credentials&&["create_reviewer","get_recruiter_roles_config","configure_recruiter_roles","academy_overview","review_queue","review_decide"].includes(action)){
   return json({error:"credentials_setup_required"},403);
  }

  if(action==="get_recruiter_roles_config"){
   if(a.access_role!=="owner")return json({error:"owner_required"},403);
   const config=await readRecruiterRoleConfig(db);
   return json({ok:true,guild_id:config.guildId,owner_role_id:config.ownerRoleId,senior_recruiter_role_id:config.seniorRoleId});
  }

  if(action==="configure_recruiter_roles"){
   if(a.access_role!=="owner")return json({error:"owner_required"},403);
   const ownerRoleId=String(b.owner_role_id??"").trim();
   const seniorRoleId=String(b.senior_recruiter_role_id??"").trim();
   if(!/^\d{15,22}$/.test(ownerRoleId)||!/^\d{15,22}$/.test(seniorRoleId)||ownerRoleId===seniorRoleId){
     return json({error:"invalid_discord_role_ids"},400);
   }
   const {data:current,error:configReadError}=await db.from("nanz_discord_config").select("role_mapping").eq("id",true).maybeSingle();
   if(configReadError||!current)return json({error:"discord_config_missing"},500);
   const mapping=(current.role_mapping&&typeof current.role_mapping==="object")?current.role_mapping:{};
   const nextMapping={...mapping,owner_role_id:ownerRoleId,senior_recruiter_role_id:seniorRoleId};
   const {error:updateError}=await db.from("nanz_discord_config").update({role_mapping:nextMapping,updated_at:new Date().toISOString()}).eq("id",true);
   if(updateError)return json({error:"discord_role_config_save_failed"},500);
   return json({ok:true,owner_role_id:ownerRoleId,senior_recruiter_role_id:seniorRoleId});
  }

  if(action==="create_reviewer"){
   if(a.access_role!=="owner")return json({error:"owner_required"},403);
   const p_username=String(b.username??"").trim();
   const p_password=String(b.password??"");
   const p_discord_user_id=String(b.discord_user_id??"").trim();
   if(!validUser(p_username))return json({error:"username_invalid"},400);
   if(!validPass(p_password))return json({error:"password_policy"},400);
   if(!/^\d{15,22}$/.test(p_discord_user_id))return json({error:"discord_user_id_invalid"},400);
   const {data,error}=await db.rpc("nanz_admin_create_reviewer",{
     p_created_by_account_id:a.id,
     p_username,
     p_password,
     p_discord_user_id
   });
   if(error){
     const msg=String(error.message||"");
     const reason=["username_invalid","password_policy","discord_user_id_invalid","owner_required"].find(x=>msg.includes(x));
     return json({error:reason||"reviewer_create_failed"},reason==="owner_required"?403:400);
   }
   return json({ok:true,reviewer_id:data,username:p_username,access_role:"senior_recruiter",discord_user_id:p_discord_user_id});
  }

  if(action==="academy_overview"){
   if(!["owner","senior_recruiter"].includes(a.access_role))return json({error:"reviewer_not_authorized"},403);
   const {data:overview,error}=await db.rpc("nanz_admin_recruiter_academy_overview");
   if(error||!overview)return json({error:"academy_overview_load_failed"},500);

   const rawProfiles=overview.profiles||[];
   const profiles=await Promise.all(rawProfiles.map(async(profile:any)=>{
     let avatarUrl="",displayName="";
     const authUserId=String(profile.auth_user_id||"");
     if(authUserId){
       try{
         const {data:userData}=await db.auth.admin.getUserById(authUserId);
         const authUser=userData?.user;
         const identity=authUser?.identities?.find((item:any)=>item.provider==="discord");
         avatarUrl=String(authUser?.user_metadata?.avatar_url||authUser?.user_metadata?.picture||identity?.identity_data?.avatar_url||"");
         displayName=String(authUser?.user_metadata?.global_name||authUser?.user_metadata?.full_name||identity?.identity_data?.global_name||identity?.identity_data?.username||"");
       }catch(error){
         console.warn("academy overview avatar lookup failed",profile.discord_user_id,error);
       }
     }
     const {auth_user_id,...safeProfile}=profile;
     return {...safeProfile,avatar_url:avatarUrl||null,discord_display_name:displayName||null};
   }));
   const modules=overview.modules||[];
   const moduleAttempts=overview.module_attempts||[];
   const examAttempts=overview.exam_attempts||[];
   const reviews=overview.reviews||[];

   const attemptsByRecruiter=new Map<string,any[]>();
   for(const attempt of moduleAttempts){
     const key=attempt.recruiter_id;
     const list=attemptsByRecruiter.get(key)||[];
     list.push(attempt);
     attemptsByRecruiter.set(key,list);
   }
   const examsByRecruiter=new Map<string,any[]>();
   for(const attempt of examAttempts){
     const key=attempt.recruiter_id;
     const list=examsByRecruiter.get(key)||[];
     list.push(attempt);
     examsByRecruiter.set(key,list);
   }
   const reviewsByExam=new Map<string,any>();
   const reviewsByRecruiter=new Map<string,any[]>();
   const latestReviewByRecruiter=new Map<string,any>();
   for(const review of reviews){
     if(!reviewsByExam.has(review.exam_attempt_id))reviewsByExam.set(review.exam_attempt_id,review);
     const reviewList=reviewsByRecruiter.get(review.recruiter_id)||[];
     reviewList.push(review);
     reviewsByRecruiter.set(review.recruiter_id,reviewList);
     if(!latestReviewByRecruiter.has(review.recruiter_id))latestReviewByRecruiter.set(review.recruiter_id,review);
   }

   const items=profiles.map(profile=>{
     const recruiterAttempts=attemptsByRecruiter.get(profile.id)||[];
     const recruiterReviews=reviewsByRecruiter.get(profile.id)||[];
     const recruiterExams=(examsByRecruiter.get(profile.id)||[]).map(attempt=>({
       ...attempt,
       review:reviewsByExam.get(attempt.id)||null
     }));
     const moduleProgress=modules.map(module=>{
       const rows=recruiterAttempts.filter(attempt=>attempt.module_slug===module.slug);
       const latest=rows[0]||null;
       const passed=rows.some(attempt=>attempt.passed===true);
       const best=rows.reduce((value,attempt)=>Math.max(value,Number(attempt.score_percent||0)),0);
       return {
         slug:module.slug,
         title:module.title,
         sort_order:module.sort_order,
         pass_percent:module.pass_percent,
         status:passed?"passed":latest?"retry_or_incomplete":"not_started",
         passed,
         best_score_percent:best,
         latest_attempt:latest,
         attempts:rows
       };
     });
     const completedModules=moduleProgress.filter(module=>module.passed).length;
     const activeExams=recruiterExams.filter(exam=>!exam.voided_at);
     const latestExam=activeExams[0]||null;
     const latestExamReview=latestExam?reviewsByExam.get(latestExam.id)||null:latestReviewByRecruiter.get(profile.id)||null;
     const pendingReview=Boolean(latestExamReview?.status==="pending"||profile.status==="exam_passed");
     return {
       profile,
       completed_modules:completedModules,
       total_modules:modules.length,
       training_percent:modules.length?Math.round(completedModules/modules.length*100):0,
       module_progress:moduleProgress,
       module_attempts:recruiterAttempts,
       exam_attempts:recruiterExams,
       exam_reviews:recruiterReviews,
       latest_exam:latestExam,
       latest_exam_review:latestExamReview,
       awaiting_approval:pendingReview
     };
   });

   return json({
     ok:true,
     access_role:a.access_role,
     generated_at:overview.generated_at,
     stats:overview.stats||{},
     modules,
     items
   });
  }

  if(action==="review_queue"){
   if(!["owner","senior_recruiter"].includes(a.access_role))return json({error:"reviewer_not_authorized"},403);
   const {data:rows,error}=await db.from("nanz_recruiter_exam_reviews")
     .select("id,recruiter_id,exam_attempt_id,status,created_at,reviewed_at,reviewer_username,reviewer_role,reviewer_discord_id,decision_note")
     .order("created_at",{ascending:false}).limit(100);
   if(error)return json({error:"review_queue_failed"},500);
   const items=[];
   for(const review of rows||[]){
     const [{data:profile},{data:exam}]=await Promise.all([
       db.from("nanz_recruiter_profiles").select("discord_user_id,discord_username,status").eq("id",review.recruiter_id).maybeSingle(),
       db.from("nanz_recruiter_exam_attempts").select("score_percent,passed,attempt_number,correct_count,total_questions,submitted_at,answers,score_points,max_score_points,required_score_points,knowledge_points,simulation_points").eq("id",review.exam_attempt_id).maybeSingle()
     ]);
     if(profile&&exam)items.push({...review,profile,exam});
   }
   return json({ok:true,access_role:a.access_role,items});
  }

  if(action==="review_decide"){
   if(!["owner","senior_recruiter"].includes(a.access_role))return json({error:"reviewer_not_authorized"},403);
   const reviewId=String(b.review_id??"");
   const decision=String(b.decision??"");
   const note=String(b.note??"").slice(0,2000);
   if(!/^[0-9a-f-]{36}$/i.test(reviewId)||!["approved","rejected"].includes(decision))return json({error:"invalid_review_decision"},400);
   const {data,error}=await db.rpc("nanz_recruiter_apply_exam_review",{
     p_review_id:reviewId,
     p_decision:decision,
     p_reviewer_account_id:a.id,
     p_decision_note:note||null
   });
   if(error){
     const msg=String(error.message||"");
     const reason=["invalid_decision","reviewer_not_authorized","review_not_found","review_already_decided","exam_not_eligible_for_approval","profile_not_awaiting_review","profile_promotion_conflict","profile_review_conflict"].find(x=>msg.includes(x));
     return json({error:reason||"review_decision_failed"},reason==="reviewer_not_authorized"?403:409);
   }
   return json(data);
  }

  if(a.access_role==="senior_recruiter"&&!["verify","logout","change_credentials","complete_setup","review_queue","review_decide"].includes(action)){
   return json({error:"owner_only_action"},403);
  }

  if(action==="complete_setup"||action==="change_credentials"){
   const username=String(b.username??"").trim(),password=String(b.password??""),confirm=String(b.confirm_password??"");
   if(!validUser(username))return json({error:"username_invalid"},400);if(!validPass(password))return json({error:"password_policy"},400);if(password!==confirm)return json({error:"password_mismatch"},400);
   const {data:existing}=await db.from("nanz_admin_accounts").select("id").eq("username",username).neq("id",a.id).maybeSingle();if(existing)return json({error:"username_taken"},409);
   const {error}=await db.rpc("nanz_admin_update_credentials",{p_account_id:a.id,p_username:username,p_password:password});if(error)return json({error:"credential_update_failed"},500);
   await db.from("nanz_admin_sessions").update({revoked_at:new Date().toISOString()}).eq("account_id",a.id).neq("id",s.id);
   return json({ok:true,username,must_change_credentials:false});
  }
  return json({error:"unknown_action"},400);
 }catch(e){console.error("nanz-admin-auth",e);return json({error:"internal_error"},500)}
});