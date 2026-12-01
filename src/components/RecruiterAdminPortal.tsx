import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Clock3, LockKeyhole, LogIn, LogOut, RefreshCw, ShieldCheck, ShieldX, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { RecruiterAcademyOverview } from '@/components/RecruiterAcademyOverview';
import { RecruiterReviewAdmin } from '@/components/RecruiterReviewAdmin';

type AdminRole = 'owner' | 'senior_recruiter';
type GateState = 'checking' | 'signed_out' | 'authorizing' | 'authorized' | 'role_setup' | 'scope_needed' | 'denied';

type PortalAdmin = {
  token: string;
  username: string;
  access_role: AdminRole;
  discord_user_id: string;
  expires_in?: number;
};

type DiscordSession = {
  access_token: string;
  provider_token?: string | null;
  user?: {
    id: string;
    user_metadata?: Record<string, unknown>;
  };
};

export default function RecruiterAdminPortal() {
  const [discordSession, setDiscordSession] = useState<DiscordSession | null>(null);
  const [admin, setAdmin] = useState<PortalAdmin | null>(null);
  const [gate, setGate] = useState<GateState>('checking');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [lastVerified, setLastVerified] = useState<string | null>(null);
  const runId = useRef(0);

  const callAdmin = useCallback(async (
    session: DiscordSession,
    action: string,
    payload: Record<string, string> = {}
  ) => {
    const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/nanz-admin-auth`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${session.access_token}`,
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({
        action,
        ...payload,
        discord_access_token: session.provider_token || '',
      }),
    });
    const data = await response.json().catch(() => null);
    if (!response.ok || data?.error) {
      const error = new Error(String(data?.detail || data?.error || `Admin request failed (${response.status})`));
      (error as Error & { code?: string }).code = String(data?.error || '');
      throw error;
    }
    return data;
  }, []);

  const authorize = useCallback(async (nextSession: DiscordSession | null) => {
    const run = ++runId.current;
    setDiscordSession(nextSession);
    setAdmin(null);
    setError('');

    if (!nextSession) {
      sessionStorage.removeItem('nanz_training_admin_token');
      sessionStorage.removeItem('nanz_training_admin_role');
      setGate('signed_out');
      return;
    }

    if (!nextSession.provider_token) {
      setGate('scope_needed');
      setError('Discord did not return the member-access permission. Reconnect and approve guilds.members.read.');
      return;
    }

    setGate('authorizing');
    try {
      const existingToken = sessionStorage.getItem('nanz_training_admin_token') || '';
      let result: any = null;

      if (existingToken) {
        try {
          result = await callAdmin(nextSession, 'verify', { token: existingToken });
          result.token = existingToken;
        } catch {
          sessionStorage.removeItem('nanz_training_admin_token');
          sessionStorage.removeItem('nanz_training_admin_role');
        }
      }

      if (!result) {
        result = await callAdmin(nextSession, 'discord_admin_login');
      }

      if (run !== runId.current) return;

      if (!['owner', 'senior_recruiter'].includes(String(result.access_role))) {
        throw new Error('Your Discord account does not have an authorized NANZ role.');
      }

      const verified: PortalAdmin = {
        token: String(result.token),
        username: String(result.username || 'NANZ Staff'),
        access_role: result.access_role as AdminRole,
        discord_user_id: String(result.discord_user_id || ''),
        expires_in: Number(result.expires_in || 28800),
      };

      sessionStorage.setItem('nanz_training_admin_token', verified.token);
      sessionStorage.setItem('nanz_training_admin_role', verified.access_role);
      setAdmin(verified);
      setLastVerified(new Date().toISOString());
      setGate('authorized');
    } catch (reason) {
      if (run !== runId.current) return;
      const code = String((reason as Error & { code?: string })?.code || '');
      const message = reason instanceof Error ? reason.message : 'Discord authorization failed.';
      setError(message);
      sessionStorage.removeItem('nanz_training_admin_token');
      sessionStorage.removeItem('nanz_training_admin_role');

      if (code === 'discord_role_configuration_missing') setGate('role_setup');
      else if (code === 'discord_guild_members_scope_required' || code === 'discord_oauth_token_missing') setGate('scope_needed');
      else setGate('denied');
    }
  }, [callAdmin]);

  useEffect(() => {
    let alive = true;
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, session) => {
      void authorize(session as DiscordSession | null);
    });

    void supabase.auth.getSession().then(({ data, error: sessionError }) => {
      if (!alive) return;
      if (sessionError) {
        setError(sessionError.message);
        setGate('signed_out');
        return;
      }
      void authorize(data.session as DiscordSession | null);
    });

    return () => {
      alive = false;
      runId.current += 1;
      authListener.subscription.unsubscribe();
    };
  }, [authorize]);

  const signInWithDiscord = async () => {
    setBusy(true);
    setError('');
    const { error: signInError } = await supabase.auth.signInWithOAuth({
      provider: 'discord',
      options: {
        redirectTo: `${window.location.origin}/training/admin`,
        scopes: 'identify guilds.members.read',
      },
    });
    if (signInError) {
      setError(signInError.message);
      setGate('signed_out');
      setBusy(false);
    }
  };

  const reconnectWithDiscord = async () => {
    await supabase.auth.signOut();
    await signInWithDiscord();
  };

  const signOut = async () => {
    setBusy(true);
    try {
      if (discordSession && admin?.token) {
        await callAdmin(discordSession, 'logout', { token: admin.token }).catch(() => undefined);
      }
      sessionStorage.removeItem('nanz_training_admin_token');
      sessionStorage.removeItem('nanz_training_admin_role');
      await supabase.auth.signOut();
      setAdmin(null);
      setGate('signed_out');
    } finally {
      setBusy(false);
    }
  };

  const authRequest = useCallback(async (action: string, payload: Record<string, string> = {}) => {
    if (!discordSession) throw new Error('Discord session is not available. Please sign in again.');
    return callAdmin(discordSession, action, payload);
  }, [callAdmin, discordSession]);

  const displayName = String(
    discordSession?.user?.user_metadata?.global_name ||
    discordSession?.user?.user_metadata?.full_name ||
    discordSession?.user?.user_metadata?.name ||
    admin?.username ||
    'NANZ Staff'
  );

  return (
    <main className="na-admin-portal">
      <div className="na-admin-portal-glow na-admin-portal-glow-one"/>
      <div className="na-admin-portal-glow na-admin-portal-glow-two"/>
      <header className="na-admin-portal-header">
        <a href="/training" className="na-admin-portal-brand">
          <img src="/image.png" alt="NANZ"/>
          <span>NANZ <b>RECRUITMENT</b></span>
        </a>
        <a className="na-admin-back-training" href="/training"><ArrowLeft size={14}/> Back to Academy</a>
      </header>

      {gate !== 'authorized' ? (
        <section className="na-admin-gate-shell">
          <div className="na-admin-gate-card">
            <div className="na-admin-gate-emblem"><ShieldCheck size={25}/></div>
            <div className="na-kicker">RESTRICTED STAFF ACCESS</div>
            <h1>Recruitment Administration</h1>
            <p className="na-admin-gate-lead">Private NANZ Academy workspace. Access is verified directly against your current Discord server roles.</p>

            {gate === 'checking' || gate === 'authorizing' ? (
              <div className="na-admin-gate-status"><RefreshCw size={17} className="na-admin-spin"/><span>{gate === 'checking' ? 'Restoring your secure Discord session…' : 'Verifying your NANZ server roles…'}</span></div>
            ) : gate === 'role_setup' ? (
              <div className="na-admin-gate-alert warning">
                <LockKeyhole size={18}/>
                <div><b>Discord roles are not configured yet</b><p>The Owner must enter the exact Owner and Senior Recruiter role IDs once in the existing Admin setup. Until then, this portal remains closed.</p></div>
                <a href="/#admin">Open Owner setup <ArrowRight size={14}/></a>
              </div>
            ) : gate === 'scope_needed' ? (
              <div className="na-admin-gate-alert warning">
                <ShieldX size={18}/>
                <div><b>Discord permission required</b><p>Reconnect and approve the <code>guilds.members.read</code> permission so the server can verify your actual roles.</p></div>
                <button type="button" className="na-admin-discord-button" onClick={()=>void reconnectWithDiscord()} disabled={busy}><LogIn size={16}/> Reconnect Discord</button>
              </div>
            ) : gate === 'denied' ? (
              <div className="na-admin-gate-alert denied">
                <ShieldX size={18}/>
                <div><b>Access denied</b><p>{error || 'Your Discord account does not currently have the Owner or Senior Recruiter role in the NANZ server.'}</p></div>
                <button type="button" className="na-admin-discord-button secondary" onClick={()=>void signOut()} disabled={busy}>Sign out</button>
              </div>
            ) : (
              <>
                <div className="na-admin-access-list">
                  <div><ShieldCheck size={15}/><span>Owner role · full Academy administration</span></div>
                  <div><Users size={15}/><span>Senior Recruiter role · Academy reviews and trainee overview</span></div>
                  <div><LockKeyhole size={15}/><span>All other roles · no access</span></div>
                </div>
                {error && <p className="na-admin-gate-error">{error}</p>}
                <button type="button" className="na-admin-discord-button" onClick={()=>void signInWithDiscord()} disabled={busy}>
                  <LogIn size={17}/> Continue with Discord <ArrowRight size={17}/>
                </button>
              </>
            )}
            <div className="na-admin-gate-foot"><LockKeyhole size={13}/> Discord authentication · Live guild-role verification · Secure session</div>
          </div>
        </section>
      ) : admin ? (
        <div className="na-admin-dashboard-shell">
          <div className="na-admin-dashboard-heading">
            <div><div className="na-kicker">NANZ · PRIVATE RECRUITMENT WORKSPACE</div><h1>Recruitment Administration</h1><p>Live trainee progress, module history and leadership approvals.</p></div>
            <div className="na-admin-dashboard-user">
              <span className="na-admin-user-avatar">{displayName.slice(0,1).toUpperCase()}</span>
              <span><b>{displayName}</b><small>{admin.access_role === 'owner' ? 'Owner access' : 'Senior Recruiter access'}</small></span>
              <button type="button" onClick={()=>void signOut()} disabled={busy}><LogOut size={14}/> Sign out</button>
            </div>
          </div>
          <div className="na-admin-live-banner"><i/> ACCESS VERIFIED · {admin.access_role === 'owner' ? 'OWNER' : 'SENIOR RECRUITER'} ROLE · LAST CHECK {lastVerified ? new Date(lastVerified).toLocaleTimeString() : 'JUST NOW'}</div>
          <RecruiterAcademyOverview passkey={admin.token} authRequest={authRequest}/>
          <RecruiterReviewAdmin passkey={admin.token} accessRole={admin.access_role} authRequest={authRequest}/>
        </div>
      ) : null}
      <footer className="na-admin-portal-footer"><span>NANZ</span> RECRUITER ADMINISTRATION <i/> PROTECTED BY DISCORD ROLE VERIFICATION</footer>
    </main>
  );
}
