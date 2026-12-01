import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowRight, BookOpen, CheckCircle2, GraduationCap, LoaderCircle, LockKeyhole, LogIn, LogOut, RefreshCw, ShieldCheck, Users, XCircle } from 'lucide-react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from '@/lib/supabase';
import { RecruiterAcademyOverview } from '@/components/RecruiterAcademyOverview';
import { RecruiterReviewAdmin } from '@/components/RecruiterReviewAdmin';

type AdminRole = 'owner' | 'senior_recruiter';
type GateState = 'loading' | 'signed_out' | 'checking' | 'authorized' | 'denied' | 'configuration_missing' | 'scope_missing' | 'error';

type AdminOAuthSession = Session & {
  provider_token?: string | null;
  user: Session['user'] & {
    user_metadata?: Record<string, unknown>;
  };
};

class AdminGateError extends Error {
  code: string;
  status: number;
  constructor(code: string, message: string, status = 400) {
    super(message);
    this.name = 'AdminGateError';
    this.code = code;
    this.status = status;
  }
}

const ADMIN_TOKEN_KEY = 'nanz_training_admin_token';

async function callAdminFunction(
  session: AdminOAuthSession,
  action: string,
  payload: Record<string, unknown> = {},
) {
  const providerToken = session.provider_token;
  if (!providerToken) {
    throw new AdminGateError(
      'discord_oauth_token_missing',
      'Discord did not provide an access token. Reconnect and approve the requested server membership permission.',
      401,
    );
  }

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
      discord_access_token: providerToken,
    }),
  });
  const result = await response.json().catch(() => null);
  if (!response.ok || result?.error) {
    throw new AdminGateError(
      String(result?.error || 'admin_request_failed'),
      String(result?.detail || result?.error || `Request failed (${response.status})`),
      response.status,
    );
  }
  return result;
}

const roleLabel = (role: AdminRole) => role === 'owner' ? 'OWNER' : 'SENIOR RECRUITER';

export default function RecruiterAdminPage() {
  const [session, setSession] = useState<AdminOAuthSession | null>(null);
  const [gate, setGate] = useState<GateState>('loading');
  const [accessRole, setAccessRole] = useState<AdminRole | null>(null);
  const [adminToken, setAdminToken] = useState('');
  const [discordUsername, setDiscordUsername] = useState('');
  const [discordAvatar, setDiscordAvatar] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const authAttempt = useRef(0);
  const lastHandledAccessToken = useRef('');

  const authenticate = useCallback(async (activeSession: AdminOAuthSession) => {
    const attempt = ++authAttempt.current;
    setGate('checking');
    setErrorMessage('');
    setAccessRole(null);

    try {
      const storedToken = sessionStorage.getItem(ADMIN_TOKEN_KEY) || '';
      const result = storedToken
        ? await callAdminFunction(activeSession, 'verify', { token: storedToken })
        : await callAdminFunction(activeSession, 'discord_admin_login');

      if (attempt !== authAttempt.current) return;
      const verifiedRole = result.access_role as AdminRole;
      if (verifiedRole !== 'owner' && verifiedRole !== 'senior_recruiter') {
        throw new AdminGateError('discord_admin_role_required', 'Your Discord account does not hold an authorized NANZ role.', 403);
      }

      const issuedToken = storedToken || String(result.token || '');
      if (!issuedToken) throw new AdminGateError('admin_session_missing', 'The secure admin session could not be created.', 500);

      sessionStorage.setItem(ADMIN_TOKEN_KEY, issuedToken);
      setAdminToken(issuedToken);
      setAccessRole(verifiedRole);
      setDiscordUsername(
        String(
          activeSession.user.user_metadata?.global_name
          || activeSession.user.user_metadata?.full_name
          || activeSession.user.user_metadata?.name
          || result.username
          || 'NANZ Staff',
        ),
      );
      setDiscordAvatar(String(activeSession.user.user_metadata?.avatar_url || ''));
      setGate('authorized');
    } catch (reason) {
      if (attempt !== authAttempt.current) return;
      const err = reason instanceof AdminGateError
        ? reason
        : new AdminGateError('admin_access_failed', reason instanceof Error ? reason.message : 'Access verification failed.');

      sessionStorage.removeItem(ADMIN_TOKEN_KEY);
      setAdminToken('');
      setAccessRole(null);
      setErrorMessage(err.message);

      if (err.code === 'discord_role_configuration_missing') setGate('configuration_missing');
      else if (err.code === 'discord_guild_members_scope_required' || err.code === 'discord_oauth_token_missing' || err.code === 'discord_oauth_token_invalid') setGate('scope_missing');
      else if (err.code === 'discord_admin_role_required' || err.code === 'not_in_nanz_guild' || err.code === 'discord_identity_mismatch') setGate('denied');
      else setGate('error');
    }
  }, []);

  useEffect(() => {
    let alive = true;
    const { data: authListener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      if (!alive) return;
      const castSession = nextSession as AdminOAuthSession | null;
      setSession(castSession);
      if (!castSession) {
        authAttempt.current += 1;
        sessionStorage.removeItem(ADMIN_TOKEN_KEY);
        setAdminToken('');
        setAccessRole(null);
        setGate('signed_out');
      }
    });

    void supabase.auth.getSession().then(({ data }) => {
      if (!alive) return;
      setSession(data.session as AdminOAuthSession | null);
    });

    return () => {
      alive = false;
      authAttempt.current += 1;
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!session) {
      lastHandledAccessToken.current = '';
      setGate('signed_out');
      return;
    }
    if (lastHandledAccessToken.current === session.access_token) return;
    lastHandledAccessToken.current = session.access_token;
    void authenticate(session);
  }, [session, authenticate]);

  const signInWithDiscord = async () => {
    setBusy(true);
    setErrorMessage('');
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'discord',
      options: {
        redirectTo: `${window.location.origin}/training/admin`,
        scopes: 'identify guilds.members.read',
        queryParams: { prompt: 'consent' },
      },
    });
    if (error) {
      setErrorMessage(error.message);
      setGate('error');
      setBusy(false);
    }
  };

  const authRequest = useCallback(async (action: string, payload: Record<string, string> = {}) => {
    const { data } = await supabase.auth.getSession();
    const activeSession = data.session as AdminOAuthSession | null;
    const token = sessionStorage.getItem(ADMIN_TOKEN_KEY) || adminToken;
    if (!activeSession || !token) throw new Error('Your secure Discord admin session has expired. Sign in again.');
    return callAdminFunction(activeSession, action, { ...payload, token });
  }, [adminToken]);

  const signOut = async () => {
    setBusy(true);
    try {
      const token = sessionStorage.getItem(ADMIN_TOKEN_KEY) || adminToken;
      if (token) await authRequest('logout');
    } catch {
      // The local session is still cleared even when the server session has already expired.
    }
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    setAdminToken('');
    setAccessRole(null);
    await supabase.auth.signOut();
    setBusy(false);
    setGate('signed_out');
  };

  const reconnect = async () => {
    sessionStorage.removeItem(ADMIN_TOKEN_KEY);
    setAdminToken('');
    setAccessRole(null);
    await supabase.auth.signOut();
    await signInWithDiscord();
  };

  const userInitial = discordUsername.trim().slice(0, 1).toUpperCase() || 'N';

  return (
    <main className="na-admin-portal">
      <div className="na-admin-portal-glow na-admin-portal-glow-a"/>
      <div className="na-admin-portal-glow na-admin-portal-glow-b"/>
      <div className="na-admin-portal-shell">
        <header className="na-admin-portal-nav">
          <a className="na-admin-portal-brand" href="/training" aria-label="Back to NANZ Academy">
            <img src="/image.png" alt="NANZ"/>
            <span>NANZ <b>RECRUITMENT ADMIN</b></span>
          </a>
          <a href="/training" className="na-admin-back-link">Back to Academy <ArrowRight size={14}/></a>
        </header>

        {gate === 'authorized' && accessRole ? (
          <>
            <section className="na-admin-portal-heading">
              <div>
                <span className="na-admin-portal-kicker"><ShieldCheck size={14}/> NANZ RECRUITMENT ADMINISTRATION</span>
                <h1>Recruitment Admin <span>Dashboard.</span></h1>
                <p>Monitor recruiter development, inspect examination results and review certification requests.</p>
              </div>
              <div className="na-admin-portal-session">
                <div className="na-admin-portal-user">
                  {discordAvatar
                    ? <img src={discordAvatar} alt="Discord avatar"/>
                    : <span>{userInitial}</span>}
                  <div><b>{discordUsername}</b><small>Verified Discord account</small></div>
                </div>
                <div className={'na-admin-portal-role '+accessRole}>
                  <CheckCircle2 size={13}/> {roleLabel(accessRole)}
                </div>
                <button type="button" onClick={()=>void signOut()} disabled={busy}><LogOut size={14}/> Sign out</button>
              </div>
            </section>

            <section className="na-admin-portal-content">
              <div className="na-admin-portal-section-intro">
                <div><span>RECRUITMENT CONTROL CENTER</span><h2>Academy overview</h2></div>
                <div className="na-admin-portal-live"><i/> LIVE SUPABASE DATA</div>
              </div>
              <RecruiterAcademyOverview passkey={adminToken} authRequest={authRequest}/>
              <div className="na-admin-portal-review-divider">
                <div><span>LEADERSHIP WORKSPACE</span><h2>Final examination reviews</h2><p>Inspect submitted exams and record the official Owner or Senior Recruiter decision.</p></div>
              </div>
              <RecruiterReviewAdmin passkey={adminToken} accessRole={accessRole} authRequest={authRequest}/>
            </section>
          </>
        ) : (
          <section className="na-admin-gate-card">
            <div className="na-admin-gate-symbol">
              {gate === 'loading' || gate === 'checking'
                ? <LoaderCircle className="na-admin-gate-spinner"/>
                : gate === 'denied' ? <XCircle/> : <LockKeyhole/>}
            </div>
            <span className="na-admin-portal-kicker">NANZ RECRUITMENT ADMIN · RESTRICTED STAFF ACCESS</span>
            <h1>{gate === 'checking' || gate === 'loading'
              ? 'Verifying your access.'
              : gate === 'denied'
                ? 'Access not authorized.'
                : gate === 'configuration_missing'
                  ? 'Role verification is not configured yet.'
                  : gate === 'scope_missing'
                    ? 'Additional Discord permission required.'
                    : 'Admin Dashboard Login.'}</h1>
            <p>{gate === 'checking' || gate === 'loading'
              ? 'Checking your Discord identity, NANZ server membership and current staff role.'
              : gate === 'denied'
                ? 'This Discord account does not currently have the Owner or Senior Recruiter role in the NANZ server.'
                : gate === 'configuration_missing'
                  ? 'The Owner and Senior Recruiter Discord role IDs have not been saved in NANZ settings. Configure both role IDs in the existing Owner Admin area, then return here.'
                  : gate === 'scope_missing'
                    ? 'The role check needs permission to read your membership in the NANZ Discord server. Reconnect Discord and approve the requested permission.'
                    : 'Sign in with your NANZ Discord account. Access is granted only after the server verifies your Owner or Senior Recruiter role.'}</p>

            {(gate === 'configuration_missing' || gate === 'scope_missing' || gate === 'denied' || gate === 'error') && errorMessage && (
              <div className={'na-admin-gate-message '+(gate==='denied'?'warning':'')}>{errorMessage}</div>
            )}

            {gate === 'configuration_missing' && (
              <a className="na-admin-gate-secondary" href="/#admin" target="_blank" rel="noreferrer">Open existing Owner Admin setup <ArrowRight size={14}/></a>
            )}
            {gate === 'scope_missing' && <button className="na-admin-gate-secondary" type="button" onClick={()=>void reconnect()} disabled={busy}>Reconnect Discord <RefreshCw size={14}/></button>}
            {gate === 'denied' && <button className="na-admin-gate-secondary" type="button" onClick={()=>void supabase.auth.signOut()}>Use another Discord account <RefreshCw size={14}/></button>}

            {gate === 'configuration_missing' && session ? (
              <button type="button" className="na-admin-gate-primary" onClick={()=>void authenticate(session)} disabled={busy || gate === 'checking'}>
                <RefreshCw size={16}/> Retry role verification <ArrowRight size={16}/>
              </button>
            ) : gate === 'scope_missing' ? (
              <button type="button" className="na-admin-gate-primary" onClick={()=>void reconnect()} disabled={busy}>
                <RefreshCw size={16}/> Reconnect Discord <ArrowRight size={16}/>
              </button>
            ) : (
              <button type="button" className="na-admin-gate-primary" onClick={()=>void signInWithDiscord()} disabled={busy || gate === 'checking' || gate === 'loading'}>
                {busy ? <LoaderCircle className="na-admin-gate-spinner"/> : <LogIn size={17}/>}
                Sign in to Admin Dashboard
                <ArrowRight size={16}/>
              </button>
            )}
            <small className="na-admin-gate-footnote"><ShieldCheck size={13}/> Only verified NANZ Owners and Senior Recruiters can enter.</small>
          </section>
        )}

        <footer className="na-admin-portal-footer">NANZ <span>RECRUITMENT ADMINISTRATION</span> · SECURE STAFF ACCESS</footer>
      </div>
    </main>
  );
}
