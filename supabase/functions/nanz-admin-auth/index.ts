import { createClient } from "npm:@supabase/supabase-js@2";
const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"POST, OPTIONS","Access-Control-Allow-Headers":"Content-Type, Authorization, Apikey, X-Client-Info"};
const json=(v:unknown,s=200)=>new Response(JSON.stringify(v),{status:s,headers:{...cors,"Content-Type":"application/json"}});
const enc=new TextEncoder();
const hash=async(v:string)=>Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",enc.encode(v)))).map(x=>x.toString(16).padStart(2,"0")).join("");
const token=()=>Array.from(crypto.getRandomValues(new Uint8Array(32))).map(x=>x.toString(16).padStart(2,"0")).join("");
const tempPassword=()=>{const chars="ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%_-";return Array.from(crypto.getRandomValues(new Uint8Array(32))).map(x=>chars[x%chars.length]).join("")};
const validUser=(v:string)=>/^[a-zA-Z0-9._-]{3,32}$/.test(v);
const validPass=(v:string)=>v.length>=14&&v.length<=128&&/[a-z]/.test(v)&&/[A-Z]/.test(v)&&/[0-9]/.test(v)&&/[^A-Za-z0-9]/.test(v);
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
   const {data:a}=await db.from("nanz_admin_accounts").select("id,username,password_hash,must_change_credentials").eq("username",username).maybeSingle();
   if(!a)return json({error:"invalid_credentials"},401);
   const {data:valid}=await db.rpc("nanz_admin_password_verify",{p_account_id:a.id,p_password:password});
   if(!valid)return json({error:"invalid_credentials"},401);
   const raw=token();const {error}=await db.from("nanz_admin_sessions").insert({account_id:a.id,token_hash:await hash(raw),expires_at:new Date(Date.now()+8*60*60*1000).toISOString()});
   if(error)return json({error:"login_failed"},500);
   await db.from("nanz_admin_accounts").update({last_login_at:new Date().toISOString()}).eq("id",a.id);
   return json({ok:true,token:raw,username:a.username,must_change_credentials:a.must_change_credentials,expires_in:28800});
  }
  const raw=String(b.token??"");if(!raw)return json({error:"unauthorized"},401);
  const {data:s}=await db.from("nanz_admin_sessions").select("id,account_id,expires_at,revoked_at").eq("token_hash",await hash(raw)).maybeSingle();
  if(!s||s.revoked_at||new Date(s.expires_at).getTime()<=Date.now())return json({error:"session_expired"},401);
  const {data:a}=await db.from("nanz_admin_accounts").select("id,username,must_change_credentials").eq("id",s.account_id).maybeSingle();
  if(!a)return json({error:"account_missing"},401);
  if(action==="verify"){await db.from("nanz_admin_sessions").update({last_seen_at:new Date().toISOString()}).eq("id",s.id);return json({ok:true,username:a.username,must_change_credentials:a.must_change_credentials});}
  if(action==="logout"){await db.from("nanz_admin_sessions").update({revoked_at:new Date().toISOString()}).eq("id",s.id);return json({ok:true});}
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
