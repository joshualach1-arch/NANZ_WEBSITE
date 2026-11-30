// NANZ LINK — Discord-authenticated Roblox OAuth identity verification.
// Discord role/nickname synchronization uses the dedicated NANZ VERIFY bot token.
// Browser calls require a valid Supabase Discord-auth session. Roblox callback is
// public by design but protected by one-time, hashed OAuth state + PKCE verifier.
import { createClient } from "npm:@supabase/supabase-js@2";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL") ?? "";
const SERVICE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
const ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? "";
const WEB_URL = "https://nanz-clan.com";
const ROBLOX_AUTHORIZE = "https://apis.roblox.com/oauth/v1/authorize";
const ROBLOX_TOKEN = "https://apis.roblox.com/oauth/v1/token";
const ROBLOX_USERINFO = "https://apis.roblox.com/oauth/v1/userinfo";
const cors = {
  "Access-Control-Allow-Origin": WEB_URL,
  "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Vary": "Origin",
};

function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { ...cors, "Content-Type": "application/json" } });
}
function b64url(bytes: Uint8Array) {
  let binary = "";
  bytes.forEach((b) => binary += String.fromCharCode(b));
  return btoa(binary).replace(/=/g, "").replace(/\+/g, "-").replace(/\//g, "_");
}
async function sha256(value: string) {
  return new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}
function randomToken(bytes = 32) {
  const value = new Uint8Array(bytes);
  crypto.getRandomValues(value);
  return b64url(value);
}
function service() {
  return createClient(SUPABASE_URL, SERVICE_KEY, { auth: { persistSession: false } });
}
async function authenticatedUser(req: Request) {
  const token = req.headers.get("Authorization")?.replace(/^Bearer\s+/i, "");
  if (!token) throw new Error("discord_login_required");
  const client = createClient(SUPABASE_URL, ANON_KEY, { auth: { persistSession: false } });
  const { data, error } = await client.auth.getUser(token);
  if (error || !data.user) throw new Error("discord_login_required");
  const identity = (data.user.identities ?? []).find((item) => item.provider === "discord");
  const discordId = String(identity?.identity_data?.sub ?? identity?.identity_data?.id ?? identity?.provider_id ?? "");
  if (!/^\d{17,20}$/.test(discordId)) throw new Error("discord_identity_missing");
  const identityData = (identity?.identity_data ?? {}) as Record<string, unknown>;
  const userMetadata = (data.user.user_metadata ?? {}) as Record<string, unknown>;
  const appMetadata = (data.user.app_metadata ?? {}) as Record<string, unknown>;
  const firstText = (...values: unknown[]) => values.find((value) => typeof value === "string" && value.trim().length > 0) as string | undefined;
  const discordUsername = (firstText(
    identityData.username, identityData.preferred_username, identityData.user_name,
    userMetadata.username, userMetadata.user_name, userMetadata.preferred_username,
    appMetadata.username
  ) ?? "Discord user").slice(0, 100);
  const discordDisplayName = (firstText(
    identityData.global_name, identityData.display_name, identityData.full_name, identityData.name,
    userMetadata.global_name, userMetadata.display_name, userMetadata.full_name, userMetadata.name,
    discordUsername
  ) ?? discordUsername).slice(0, 100);
  const avatarHash = firstText(identityData.avatar, userMetadata.avatar) ?? "";
  const discordAvatarUrl = firstText(
    identityData.avatar_url, identityData.picture, userMetadata.avatar_url, userMetadata.picture
  ) ?? (avatarHash
    ? `https://cdn.discordapp.com/avatars/${discordId}/${avatarHash}.${avatarHash.startsWith("a_") ? "gif" : "png"}?size=128`
    : null);
  return { authUserId: data.user.id, discordId, discordUsername, discordDisplayName, discordAvatarUrl };
}
async function discordRequest(path: string, method: string, body?: unknown) {
  const token = Deno.env.get("NANZ_DISCORD_BOT_TOKEN");
  if (!token) throw new Error("discord_bot_not_configured");
  const response = await fetch("https://discord.com/api/v10" + path, {
    method,
    headers: { Authorization: `Bot ${token}`, "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(`discord_api_${response.status}:${String(data?.message ?? "request_failed")}`);
  return data;
}
async function sendVerificationDm(discordId: string, robloxDisplayName: string, robloxUsername: string, nickname: string | null, nicknameSynced: boolean) {
  const dm = await discordRequest("/users/@me/channels", "POST", { recipient_id: discordId });
  const description = [
    "Your Discord and Roblox accounts are now connected to **NANZ | CLAN BATTLES**.",
    "",
    "🛡️ **Verification role:** successfully assigned",
    nicknameSynced && nickname ? `✏️ **Server nickname:** ${nickname}` : "⚠️ **Server nickname:** could not be changed automatically. Please contact staff.",
    "",
    `🎮 **Roblox:** ${robloxDisplayName} (@${robloxUsername})`,
    "",
    "You are all set. Welcome to the team!",
  ].join("\n");
  await discordRequest(`/channels/${dm.id}/messages`, "POST", {
    embeds: [{
      title: "✅ NANZ LINK — Verification successful",
      description,
      color: 0x2678f5,
      footer: { text: "NANZ | CLAN BATTLES • Official identity verification" },
      timestamp: new Date().toISOString(),
    }],
  });
}
async function verifyStaffPasskey(db: ReturnType<typeof service>, passkey: string) {
  if (!passkey || passkey.length < 20) return false;
  const { data, error } = await db.rpc("staff_verify", { p_passkey: passkey });
  return !error && data === true;
}

async function applyDiscordMembership(discordId: string, displayName: string, username: string) {
  const guildId = Deno.env.get("NANZ_DISCORD_GUILD_ID");
  const roleId = Deno.env.get("NANZ_LINK_VERIFIED_ROLE_ID");
  if (!guildId || !roleId) throw new Error("nanz_discord_target_not_configured");
  const member = await discordRequest(`/guilds/${guildId}/members/${discordId}`, "GET");
  const roles: string[] = Array.isArray(member.roles) ? member.roles : [];
  if (!roles.includes(roleId)) roles.push(roleId);
  await discordRequest(`/guilds/${guildId}/members/${discordId}`, "PATCH", { roles });
  const desired = `${displayName} (@${username})`;
  // Discord server nicknames have a 32-character limit.
  const nick = desired.length <= 32 ? desired : desired.slice(0, 32);
  try {
    await discordRequest(`/guilds/${guildId}/members/${discordId}`, "PATCH", { nick });
    return { roleSynced: true, nicknameSynced: true, nickname: nick };
  } catch (error) {
    // Role assignment is the critical step. Discord server owners cannot be
    // renamed by bots; preserve verified identity and report nickname status.
    return { roleSynced: true, nicknameSynced: false, nickname: null, nicknameError: String(error).slice(0, 250) };
  }
}
function redirectToVerify(params: Record<string, string>) {
  const url = new URL("/verify", WEB_URL);
  Object.entries(params).forEach(([key, value]) => url.searchParams.set(key, value));
  return Response.redirect(url.toString(), 302);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  const url = new URL(req.url);
  const isCallback = url.pathname.endsWith("/callback");

  // Public OAuth callback: state is high entropy, one-time and stored hashed.
  if (req.method === "GET" && isCallback) {
    const code = url.searchParams.get("code");
    const state = url.searchParams.get("state");
    const oauthError = url.searchParams.get("error");
    if (oauthError || !code || !state) return redirectToVerify({ error: "roblox_authorization_cancelled" });
    try {
      const db = service();
      const stateHash = b64url(await sha256(state));
      const { data: session, error } = await db.from("nanz_identity_sessions")
        .select("*").eq("state_hash", stateHash).is("callback_completed_at", null).maybeSingle();
      if (error || !session || new Date(session.expires_at).getTime() <= Date.now()) {
        return redirectToVerify({ error: "verification_session_expired" });
      }
      const clientId = Deno.env.get("ROBLOX_CLIENT_ID");
      const clientSecret = Deno.env.get("ROBLOX_CLIENT_SECRET");
      const redirectUri = Deno.env.get("ROBLOX_REDIRECT_URI");
      if (!clientId || !clientSecret || !redirectUri) return redirectToVerify({ error: "roblox_oauth_not_configured" });
      const tokenBody = new URLSearchParams({
        grant_type: "authorization_code",
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        code_verifier: session.code_verifier,
      });
      const tokenResponse = await fetch(ROBLOX_TOKEN, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: tokenBody,
      });
      if (!tokenResponse.ok) return redirectToVerify({ error: "roblox_token_exchange_failed" });
      const tokenData = await tokenResponse.json();
      const profileResponse = await fetch(ROBLOX_USERINFO, {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      if (!profileResponse.ok) return redirectToVerify({ error: "roblox_profile_fetch_failed" });
      const profile = await profileResponse.json();
      if (!/^\d+$/.test(String(profile.sub ?? "")) || !profile.preferred_username) {
        return redirectToVerify({ error: "roblox_profile_invalid" });
      }
      const { error: updateError } = await db.from("nanz_identity_sessions").update({
        roblox_user_id: Number(profile.sub),
        roblox_username: String(profile.preferred_username).slice(0, 32),
        roblox_display_name: String(profile.name ?? profile.nickname ?? profile.preferred_username).slice(0, 32),
        roblox_avatar_url: typeof profile.picture === "string" ? profile.picture.slice(0, 500) : null,
        callback_completed_at: new Date().toISOString(),
        code_verifier: "consumed",
      }).eq("id", session.id);
      if (updateError) return redirectToVerify({ error: "verification_save_failed" });
      return redirectToVerify({ step: "confirm", sid: session.id });
    } catch {
      return redirectToVerify({ error: "roblox_callback_failed" });
    }
  }

  if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  let body: Record<string, unknown> = {};
  try { body = await req.json(); } catch { return json({ error: "invalid_json" }, 400); }
  const action = String(body.action ?? "");

  try {
    if (action === "health") return json({ ok: true, service: "nanz-identity" });
    const db = service();

    if (action === "admin_list" || action === "admin_reset") {
      const passkey = String(body.passkey ?? "");
      if (!(await verifyStaffPasskey(db, passkey))) return json({ error: "staff_key_invalid" }, 403);
      if (action === "admin_list") {
        const { data, error } = await db.from("nanz_identity_links").select(
          "id, discord_user_id, discord_username, discord_display_name, discord_avatar_url, roblox_user_id, roblox_username, roblox_display_name, roblox_avatar_url, identity_status, discord_role_synced, discord_nickname_synced, last_sync_error, linked_at, updated_at"
        ).order("updated_at", { ascending: false });
        if (error) return json({ error: "identity_admin_list_failed", detail: error.message }, 500);
        return json({ rows: data ?? [] });
      }
      const linkId = String(body.link_id ?? "");
      const { data: link, error: linkError } = await db.from("nanz_identity_links").select("*").eq("id", linkId).maybeSingle();
      if (linkError || !link) return json({ error: "identity_link_not_found" }, 404);
      const guildId = Deno.env.get("NANZ_DISCORD_GUILD_ID");
      const roleId = Deno.env.get("NANZ_LINK_VERIFIED_ROLE_ID");
      if (!guildId || !roleId) return json({ error: "nanz_discord_target_not_configured" }, 503);
      const member = await discordRequest(`/guilds/${guildId}/members/${link.discord_user_id}`, "GET");
      const roles: string[] = Array.isArray(member.roles) ? member.roles.filter((role: string) => role !== roleId) : [];

      // Remove the verification role as the critical reset action. Keep the
      // identity record intact if Discord rejects this operation.
      try {
        await discordRequest(`/guilds/${guildId}/members/${link.discord_user_id}`, "PATCH", { roles });
      } catch (error) {
        return json({
          error: "discord_role_remove_failed",
          detail: String(error).slice(0, 300),
          hint: "Check that NANZ_VERIFY is the bot token configured in NANZ_DISCORD_BOT_TOKEN and that its highest role is above the VERIFIED role and the member's highest role.",
        }, 502);
      }

      // Nickname reset is independent. A nickname permission/hierarchy issue
      // must not prevent removing the VERIFIED role and clearing the link.
      let nicknameCleared = true;
      let nicknameError: string | null = null;
      try {
        await discordRequest(`/guilds/${guildId}/members/${link.discord_user_id}`, "PATCH", { nick: null });
      } catch (error) {
        nicknameCleared = false;
        nicknameError = String(error).slice(0, 300);
      }

      await db.from("nanz_player_connections").delete().eq("discord_user_id", link.discord_user_id).eq("roblox_user_id", link.roblox_user_id);
      await db.from("nanz_identity_audit").insert({
        identity_link_id: link.id, auth_user_id: link.auth_user_id, discord_user_id: link.discord_user_id,
        roblox_user_id: link.roblox_user_id, event_type: "identity_reset_by_staff",
        detail: { reset_by_staff: true, role_removed: true, nickname_cleared: nicknameCleared, nickname_error: nicknameError },
      });
      await db.from("nanz_identity_links").delete().eq("id", link.id);
      await db.from("nanz_identity_sessions").delete().eq("auth_user_id", link.auth_user_id);
      return json({
        ok: true,
        removed_discord_user_id: link.discord_user_id,
        role_removed: true,
        nickname_cleared: nicknameCleared,
        warning: nicknameError,
      });
    }

    const identity = await authenticatedUser(req);

    if (action === "my_link" || action === "unlink") {
      const { data: link, error: linkError } = await db.from("nanz_identity_links").select(
        "id, discord_user_id, discord_username, discord_display_name, discord_avatar_url, roblox_user_id, roblox_username, roblox_display_name, roblox_avatar_url, identity_status, discord_role_synced, discord_nickname_synced, last_sync_error, linked_at, updated_at"
      ).eq("discord_user_id", identity.discordId).maybeSingle();
      if (linkError) return json({ error: "identity_lookup_failed", detail: linkError.message }, 500);
      if (action === "my_link") return json({ linked: Boolean(link && link.identity_status === "verified"), link: link ?? null });
      if (!link) return json({ error: "identity_link_not_found" }, 404);
      const guildId = Deno.env.get("NANZ_DISCORD_GUILD_ID");
      const roleId = Deno.env.get("NANZ_LINK_VERIFIED_ROLE_ID");
      if (!guildId || !roleId) return json({ error: "nanz_discord_target_not_configured" }, 503);
      try {
        const member = await discordRequest(`/guilds/${guildId}/members/${identity.discordId}`, "GET");
        const roles: string[] = Array.isArray(member.roles) ? member.roles.filter((role: string) => role !== roleId) : [];
        await discordRequest(`/guilds/${guildId}/members/${identity.discordId}`, "PATCH", { roles, nick: null });
      } catch (error) {
        return json({ error: "discord_unlink_sync_failed", detail: String(error).slice(0, 300) }, 502);
      }
      await db.from("nanz_identity_audit").insert({
        identity_link_id: link.id, auth_user_id: identity.authUserId, discord_user_id: identity.discordId,
        roblox_user_id: link.roblox_user_id, event_type: "identity_unlinked_by_user",
        detail: { role_removed: true, nickname_reset: true, identity_data_deleted: true },
      });
      const { error: legacyError } = await db.from("nanz_player_connections").delete()
        .eq("discord_user_id", identity.discordId).eq("roblox_user_id", link.roblox_user_id);
      if (legacyError) return json({ error: "legacy_connection_delete_failed", detail: legacyError.message }, 500);
      await db.from("nanz_identity_sessions").delete().eq("auth_user_id", identity.authUserId);
      const { error: deleteError } = await db.from("nanz_identity_links").delete().eq("id", link.id);
      if (deleteError) return json({ error: "identity_delete_failed", detail: deleteError.message }, 500);
      return json({ ok: true, unlinked: true, role_removed: true, nickname_reset: true });
    }

    if (action === "begin_roblox") {
      const clientId = Deno.env.get("ROBLOX_CLIENT_ID");
      const redirectUri = Deno.env.get("ROBLOX_REDIRECT_URI");
      if (!clientId || !redirectUri) return json({ error: "roblox_oauth_not_configured" }, 503);
      const state = randomToken(32);
      const verifier = randomToken(48);
      const challenge = b64url(await sha256(verifier));
      // Read the canonical Discord profile from Discord itself. Supabase's
      // identity_data can omit username/global_name/avatar depending on provider mapping.
      const discordProfile = await discordRequest(`/users/${identity.discordId}`, "GET");
      const discordUsername = String(discordProfile.username ?? identity.discordUsername).slice(0, 100);
      const discordDisplayName = String(discordProfile.global_name || discordProfile.username || identity.discordDisplayName).slice(0, 100);
      const defaultAvatarIndex = Number((BigInt(identity.discordId) >> 22n) % 6n);
      const discordAvatarUrl = discordProfile.avatar
        ? `https://cdn.discordapp.com/avatars/${identity.discordId}/${discordProfile.avatar}.${String(discordProfile.avatar).startsWith("a_") ? "gif" : "png"}?size=128`
        : (identity.discordAvatarUrl ?? `https://cdn.discordapp.com/embed/avatars/${defaultAvatarIndex}.png`);
      const existingSessionId = String(body.session_id ?? "");
      let session: { id: string } | null = null;
      let sessionError: unknown = null;
      const sessionValues = {
        auth_user_id: identity.authUserId,
        discord_user_id: identity.discordId,
        discord_username: discordUsername,
        discord_display_name: discordDisplayName,
        discord_avatar_url: discordAvatarUrl,
        state_hash: b64url(await sha256(state)),
        code_verifier: verifier,
        roblox_user_id: null,
        roblox_username: null,
        roblox_display_name: null,
        roblox_avatar_url: null,
        callback_completed_at: null,
        confirmed_at: null,
        expires_at: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
      };
      if (existingSessionId) {
        const updated = await db.from("nanz_identity_sessions").update(sessionValues)
          .eq("id", existingSessionId).eq("auth_user_id", identity.authUserId)
          .eq("discord_user_id", identity.discordId).select("id").single();
        session = updated.data;
        sessionError = updated.error;
      } else {
        const inserted = await db.from("nanz_identity_sessions").insert(sessionValues).select("id").single();
        session = inserted.data;
        sessionError = inserted.error;
      }
      if (sessionError || !session) return json({ error: "verification_session_create_failed" }, 500);
      const authorize = new URL(ROBLOX_AUTHORIZE);
      authorize.search = new URLSearchParams({
        client_id: clientId,
        redirect_uri: redirectUri,
        scope: "openid profile",
        response_type: "code",
        state,
        code_challenge: challenge,
        code_challenge_method: "S256",
        prompt: "login consent select_account",
      }).toString();
      return json({ authorization_url: authorize.toString(), session_id: session.id });
    }

    if (action === "session_status") {
      const sessionId = String(body.session_id ?? "");
      const { data, error } = await db.from("nanz_identity_sessions").select(
        "id, discord_username, discord_display_name, discord_avatar_url, roblox_user_id, roblox_username, roblox_display_name, roblox_avatar_url, callback_completed_at, confirmed_at, expires_at"
      ).eq("id", sessionId).eq("auth_user_id", identity.authUserId).maybeSingle();
      if (error || !data) return json({ error: "verification_session_not_found" }, 404);
      if (new Date(data.expires_at).getTime() <= Date.now()) return json({ error: "verification_session_expired" }, 410);
      return json({ session: data, guild_id: Deno.env.get("NANZ_DISCORD_GUILD_ID") ?? null });
    }

    if (action === "confirm") {
      const sessionId = String(body.session_id ?? "");
      const { data: session, error } = await db.from("nanz_identity_sessions").select("*")
        .eq("id", sessionId).eq("auth_user_id", identity.authUserId).maybeSingle();
      if (error || !session || !session.callback_completed_at || !session.roblox_user_id) {
        return json({ error: "roblox_verification_required" }, 400);
      }
      if (new Date(session.expires_at).getTime() <= Date.now()) return json({ error: "verification_session_expired" }, 410);
      if (session.discord_user_id !== identity.discordId) return json({ error: "discord_identity_mismatch" }, 403);

      const { data: existingRoblox } = await db.from("nanz_identity_links").select("id, discord_user_id")
        .eq("roblox_user_id", session.roblox_user_id).maybeSingle();
      const { data: existingDiscord } = await db.from("nanz_identity_links").select("id, roblox_user_id")
        .eq("discord_user_id", identity.discordId).maybeSingle();
      if ((existingRoblox && existingRoblox.discord_user_id !== identity.discordId) ||
          (existingDiscord && Number(existingDiscord.roblox_user_id) !== Number(session.roblox_user_id))) {
        return json({ error: "identity_already_linked" }, 409);
      }

      // Confirm the Discord account is already a member of the one official NANZ server,
      // then assign the new role. We never silently join a user to a server.
      const guildId = Deno.env.get("NANZ_DISCORD_GUILD_ID");
      if (!guildId) return json({ error: "nanz_discord_target_not_configured" }, 503);
      try {
        await discordRequest(`/guilds/${guildId}/members/${identity.discordId}`, "GET");
      } catch {
        return json({ error: "join_nanz_discord_first" }, 403);
      }

      // Check the legacy manual-link table before writing the canonical identity row.
      // Conflicts require staff reconciliation; never silently overwrite a manual link.
      const { data: legacyByRoblox } = await db.from("nanz_player_connections").select("discord_user_id")
        .eq("roblox_user_id", session.roblox_user_id).maybeSingle();
      const { data: legacyByDiscord } = await db.from("nanz_player_connections").select("roblox_user_id")
        .eq("discord_user_id", identity.discordId).maybeSingle();
      if ((legacyByRoblox && legacyByRoblox.discord_user_id !== identity.discordId) ||
          (legacyByDiscord && Number(legacyByDiscord.roblox_user_id) !== Number(session.roblox_user_id))) {
        return json({ error: "legacy_connection_conflict_contact_staff" }, 409);
      }
      const { data: saved, error: saveError } = await db.from("nanz_identity_links").upsert({
        auth_user_id: identity.authUserId,
        discord_user_id: identity.discordId,
        discord_username: session.discord_username,
        discord_display_name: session.discord_display_name,
        discord_avatar_url: session.discord_avatar_url,
        roblox_user_id: session.roblox_user_id,
        roblox_username: session.roblox_username,
        roblox_display_name: session.roblox_display_name,
        roblox_avatar_url: session.roblox_avatar_url,
        identity_status: "verified",
        updated_at: new Date().toISOString(),
      }, { onConflict: "discord_user_id" }).select("id").single();
      if (saveError || !saved) return json({ error: "identity_save_failed" }, 409);

      const { error: legacyError } = await db.from("nanz_player_connections").upsert({
        roblox_user_id: session.roblox_user_id,
        roblox_username: session.roblox_username,
        discord_user_id: identity.discordId,
        discord_username: identity.discordUsername,
        discord_in_server: true,
        discord_checked_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }, { onConflict: "roblox_user_id" });
      if (legacyError) return json({ error: "legacy_connection_sync_failed" }, 500);


      let sync: { roleSynced: boolean; nicknameSynced: boolean; nickname: string | null; nicknameError?: string } ;
      try {
        sync = await applyDiscordMembership(identity.discordId, session.roblox_display_name, session.roblox_username);
      } catch (error) {
        const detail = String(error).slice(0, 500);
        await db.from("nanz_identity_links").update({ identity_status: "sync_failed", last_sync_error: detail }).eq("id", saved.id);
        await db.from("nanz_identity_audit").insert({
          identity_link_id: saved.id, auth_user_id: identity.authUserId, discord_user_id: identity.discordId,
          roblox_user_id: session.roblox_user_id, event_type: "discord_sync_failed", detail: { error: detail },
        });
        return json({ error: "discord_role_sync_failed", detail }, 502);
      }
      const updatedAt = new Date().toISOString();
      await db.from("nanz_identity_links").update({
        identity_status: "verified", discord_role_synced: sync.roleSynced,
        discord_nickname_synced: sync.nicknameSynced,
        last_sync_error: sync.nicknameError ?? null, updated_at: updatedAt,
      }).eq("id", saved.id);
      await db.from("nanz_identity_sessions").update({ confirmed_at: updatedAt }).eq("id", session.id);
      await db.from("nanz_identity_audit").insert({
        identity_link_id: saved.id, auth_user_id: identity.authUserId, discord_user_id: identity.discordId,
        roblox_user_id: session.roblox_user_id, event_type: "identity_verified",
        detail: { role_synced: sync.roleSynced, nickname_synced: sync.nicknameSynced, nickname: sync.nickname },
      });
      let dmSent = false;
      try {
        await sendVerificationDm(identity.discordId, session.roblox_display_name, session.roblox_username, sync.nickname, sync.nicknameSynced);
        dmSent = true;
      } catch (dmError) {
        await db.from("nanz_identity_audit").insert({
          identity_link_id: saved.id, auth_user_id: identity.authUserId, discord_user_id: identity.discordId,
          roblox_user_id: session.roblox_user_id, event_type: "verification_dm_failed",
          detail: { error: String(dmError).slice(0, 300) },
        });
      }
      return json({ ok: true, role_synced: sync.roleSynced, nickname_synced: sync.nicknameSynced, nickname: sync.nickname, dm_sent: dmSent });
    }

    return json({ error: "unknown_action" }, 400);
  } catch (error) {
    const message = error instanceof Error ? error.message : "request_failed";
    const status = message === "discord_login_required" || message === "discord_identity_missing" ? 401 : 500;
    return json({ error: message }, status);
  }
});
