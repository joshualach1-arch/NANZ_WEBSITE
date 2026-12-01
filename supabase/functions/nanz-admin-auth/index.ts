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
const enforceDiscordBinding=async(req:Request,db:ReturnType<typeof createClient>,account:{access_role:string;discord_user_id:string|null})=>{
 if(account.access_role!=="senior_recruiter")return true;
 const discordId=await requestDiscordId(req,db);
 return Boolean(discordId&&account.discord_user_id&&discordId===account.discord_user_id);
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
  if(action==="login"){
   const username=String(b.username??"").trim();const password=String(b.password??"");
   if(!username||!password)return json({error:"credentials_required"},400);
   const {data:a}=await db.from("nanz_admin_accounts").select("id,username,password_hash,must_change_credentials,access_role,discord_user_id").eq("username",username).maybeSingle();
   if(!a)return json({error:"invalid_credentials"},401);
   const {data:valid}=await db.rpc("nanz_admin_password_verify",{p_account_id:a.id,p_password:password});
   if(!valid)return json({error:"invalid_credentials"},401);
   if(!(await enforceDiscordBinding(req,db,a)))return json({error:"discord_account_mismatch",detail:"Sign in with the Discord account assigned to this Senior Recruiter account."},403);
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
  if(!(await enforceDiscordBinding(req,db,a)))return json({error:"discord_account_mismatch",detail:"Sign in with the Discord account assigned to this Senior Recruiter account."},403);
  if(action==="verify"){await db.from("nanz_admin_sessions").update({last_seen_at:new Date().toISOString()}).eq("id",s.id);return json({ok:true,username:a.username,must_change_credentials:a.must_change_credentials,access_role:a.access_role,discord_user_id:a.discord_user_id});}
  if(action==="logout"){await db.from("nanz_admin_sessions").update({revoked_at:new Date().toISOString()}).eq("id",s.id);return json({ok:true});}
  if(a.must_change_credentials&&["create_reviewer","review_queue","review_decide"].includes(action)){
   return json({error:"credentials_setup_required"},403);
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