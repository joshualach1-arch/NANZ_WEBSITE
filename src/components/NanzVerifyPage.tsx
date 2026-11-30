import { useEffect, useState } from 'react';
import { CheckCircle2, ShieldCheck, Gamepad2, MessageCircle, ArrowRight, Loader2, LockKeyhole, AlertCircle, Trash2, Unlink } from 'lucide-react';
import { supabase } from '@/lib/supabase';

type Phase = 'loading' | 'discord' | 'roblox' | 'confirm' | 'success' | 'linked' | 'error';
type VerifySession = {
  id: string;
  discord_username: string;
  discord_display_name: string | null;
  discord_avatar_url: string | null;
  roblox_user_id: number | null;
  roblox_username: string | null;
  roblox_display_name: string | null;
  roblox_avatar_url: string | null;
  callback_completed_at: string | null;
};
const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/nanz-identity`;
type IdentityLink = {
  id: string; discord_user_id: string; discord_username: string | null; discord_display_name: string | null;
  discord_avatar_url: string | null; roblox_user_id: number; roblox_username: string; roblox_display_name: string;
  roblox_avatar_url: string | null; identity_status: string; discord_role_synced: boolean;
  discord_nickname_synced: boolean; last_sync_error: string | null; linked_at: string;
};

function Brand() {
  return <div className="nl-brand"><img src="/image.png" alt="NANZ" /><span>NANZ <b>LINK</b></span></div>;
}

export default function NanzVerifyPage() {
  const [phase, setPhase] = useState<Phase>('loading');
  const [session, setSession] = useState<VerifySession | null>(null);
  const [link, setLink] = useState<IdentityLink | null>(null);
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [nickname, setNickname] = useState('');
  const [discordGuildId, setDiscordGuildId] = useState('');
  const params = new URLSearchParams(window.location.search);
  const step = params.get('step');
  const sessionId = params.get('sid');

  const call = async (action: string, payload: Record<string, unknown> = {}) => {
    const { data, error: authError } = await supabase.auth.getSession();
    if (authError || !data.session) throw new Error('Please connect your Discord account first.');
    const response = await fetch(functionUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}`, apikey: import.meta.env.VITE_SUPABASE_ANON_KEY },
      body: JSON.stringify({ action, ...payload }),
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(String(result.error ?? 'Verification request failed.'));
    return result;
  };

  useEffect(() => {
    let alive = true;
    const init = async () => {
      const { data } = await supabase.auth.getSession();
      if (!alive) return;
      if (params.get('error')) {
        setError(params.get('error') === 'roblox_authorization_cancelled' ? 'Roblox authorization was cancelled.' : 'We could not complete Roblox verification. Please try again.');
        setPhase('error');
        return;
      }
      if (step === 'confirm' && sessionId && data.session) {
        try {
          const result = await call('session_status', { session_id: sessionId });
          if (!alive) return;
          setSession(result.session as VerifySession);
          setDiscordGuildId(String(result.guild_id ?? ''));
          setPhase('confirm');
        } catch (e) {
          if (!alive) return;
          setError(e instanceof Error ? e.message : 'Verification session could not be loaded.');
          setPhase('error');
        }
        return;
      }
      if (!data.session) { setPhase('discord'); return; }
      try {
        const linked = await call('my_link');
        if (linked.linked && linked.link) { setLink(linked.link as IdentityLink); setPhase('linked'); return; }
      } catch { /* Continue to the connection flow; the next action will show actionable errors. */ }
      setPhase('roblox');
    };
    void init();
    const { data: listener } = supabase.auth.onAuthStateChange((_event, current) => {
      if (alive && current) { void call('my_link').then((result) => { if (!alive) return; if (result.linked && result.link) { setLink(result.link as IdentityLink); setPhase('linked'); } else setPhase('roblox'); }).catch(() => { if (alive) setPhase('roblox'); }); } else if (alive) { setLink(null); setPhase('discord'); }
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, []);

  const connectDiscord = async () => {
    setBusy(true); setError('');
    const { error: signInError } = await supabase.auth.signInWithOAuth({
      provider: 'discord',
      options: { redirectTo: `${window.location.origin}/verify?step=roblox`, scopes: 'identify' },
    });
    if (signInError) { setError(signInError.message); setPhase('error'); }
    setBusy(false);
  };

  const connectRoblox = async () => {
    setBusy(true); setError('');
    try {
      const result = await call('begin_roblox');
      window.location.assign(result.authorization_url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start Roblox authorization.');
      setPhase('error'); setBusy(false);
    }
  };

  const changeRoblox = async () => {
    if (!sessionId) return;
    setBusy(true); setError('');
    try {
      const result = await call('begin_roblox', { session_id: sessionId });
      window.location.assign(result.authorization_url);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not change Roblox account.');
      setBusy(false);
    }
  };

  const changeDiscord = async () => {
    setBusy(true); setError('');
    try {
      await supabase.auth.signOut();
      const { error: signInError } = await supabase.auth.signInWithOAuth({
        provider: 'discord',
        options: { redirectTo: `${window.location.origin}/verify?step=roblox`, scopes: 'identify' },
      });
      if (signInError) throw signInError;
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not change Discord account.');
      setBusy(false);
    }
  };

  const confirm = async () => {
    if (!sessionId) return;
    setBusy(true); setError('');
    try {
      const result = await call('confirm', { session_id: sessionId });
      setNickname(String(result.nickname ?? ''));
      const linked = await call('my_link');
      if (linked.link) setLink(linked.link as IdentityLink);
      setPhase('success');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Verification could not be completed.');
      setPhase('error');
    } finally { setBusy(false); }
  };

  const restart = () => { window.location.assign('/verify'); };

  return <main className="nanz-link-page">
    <div className="nl-glow nl-glow-one" /><div className="nl-glow nl-glow-two" />
    <div className="nl-shell">
      <header className="nl-header"><Brand /><a href="/">Back to NANZ <ArrowRight size={14} /></a></header>
      <section className="nl-hero">
        <span className="nl-eyebrow"><ShieldCheck size={14} /> OFFICIAL NANZ IDENTITY</span>
        <h1>One clan.<br/><em>One verified identity.</em></h1>
        <p>Connect your Discord and Roblox accounts to unlock your official NANZ member identity.</p>
      </section>
      <section className="nl-card">
        <div className="nl-stepper">
          <div className={phase !== 'discord' && phase !== 'loading' && phase !== 'error' ? 'active' : 'current'}><span>01</span><small>Discord</small></div>
          <i />
          <div className={phase === 'confirm' || phase === 'success' ? 'active' : phase === 'roblox' ? 'current' : ''}><span>02</span><small>Roblox</small></div>
          <i />
          <div className={phase === 'success' ? 'active' : phase === 'confirm' ? 'current' : ''}><span>03</span><small>Confirm</small></div>
        </div>

        {notice && <div className="nl-inline-notice"><CheckCircle2 size={14}/>{notice}</div>}
        {phase === 'loading' && <div className="nl-state"><Loader2 className="spin" size={30} /><p>Preparing your secure verification…</p></div>}

        {phase === 'discord' && <div className="nl-content">
          <div className="nl-icon"><MessageCircle size={28} /></div>
          <h2>Connect your Discord</h2>
          <p>First, confirm which Discord account belongs to you. We only request the basic identity permission needed to identify your account.</p>
          <div className="nl-permissions"><b>What NANZ receives</b><span>Discord user ID</span><span>Discord username and profile identity</span><span><LockKeyhole size={14}/> No messages, servers list or private conversations</span></div>
          <button className="nl-primary" onClick={connectDiscord} disabled={busy}>{busy ? <Loader2 className="spin"/> : <MessageCircle/>} Continue with Discord</button>
        </div>}

        {phase === 'roblox' && <div className="nl-content">
          <div className="nl-icon roblox"><Gamepad2 size={28}/></div>
          <h2>Now connect Roblox</h2>
          <p>You will be redirected to Roblox to sign in and approve the requested profile information.</p>
          <div className="nl-permissions"><b>Requested Roblox permissions</b><span>Roblox account ID</span><span>Roblox username and display name</span><span>Public profile picture</span><span><LockKeyhole size={14}/> No password, inventory, Robux, friends or game access</span></div>
          <button className="nl-primary" onClick={connectRoblox} disabled={busy}>{busy ? <Loader2 className="spin"/> : <Gamepad2/>} Verify with Roblox</button>
        </div>}

        {phase === 'confirm' && session && <div className="nl-content">
          <div className="nl-icon roblox"><Gamepad2 size={28}/></div>
          <h2>Select NANZ server</h2>
          <p>Your accounts are connected. Confirm the official community where NANZ LINK should apply your verified status.</p>
          <div className="nl-server">
            <img src="/image.png" alt="NANZ server"/>
            <div><b>NANZ | CLAN BATTLES</b><small>Official NANZ Discord · Verified role sync</small></div>
            <CheckCircle2 size={20}/>
          </div>
          <div className="nl-linked">
            <div>{session.roblox_avatar_url ? <img src={session.roblox_avatar_url} alt="Roblox avatar"/> : <Gamepad2/>}</div>
            <section><small>ROBLOX ACCOUNT</small><b>{session.roblox_display_name} (@{session.roblox_username})</b><span>ID {session.roblox_user_id}</span></section>
          </div>
          <div className="nl-linked discord"><div>{session.discord_avatar_url ? <img src={session.discord_avatar_url} alt="Discord avatar"/> : <MessageCircle/>}</div><section><small>DISCORD ACCOUNT</small><b>{session.discord_display_name || session.discord_username} (@{session.discord_username})</b><span>Authenticated through Discord OAuth</span></section></div>
          <div className="nl-account-actions">
            <button type="button" onClick={changeDiscord} disabled={busy}>Change Discord Account</button>
            <button type="button" onClick={changeRoblox} disabled={busy}>Change Roblox Account</button>
          </div>
          <button className="nl-primary" onClick={confirm} disabled={busy}>{busy ? <Loader2 className="spin"/> : <ShieldCheck/>} Confirm & Verify NANZ</button>
        </div>}

        {phase === 'success' && <div className="nl-content nl-success">
          <div className="nl-success-icon"><CheckCircle2 size={42}/></div>
          <span className="nl-eyebrow">VERIFICATION COMPLETE</span>
          <h2>Welcome to NANZ.</h2>
          <p>Your Roblox identity is now linked to your Discord account. Your NANZ verification role has been synchronized.</p>
          <div className="nl-server"><img src="/image.png" alt="NANZ"/><div><b>NANZ | CLAN BATTLES</b><small>Verified member</small></div><CheckCircle2 size={20}/></div>
          {nickname && <div className="nl-nickname">Your server nickname: <b>{nickname}</b></div>}
          <a className="nl-primary" href={discordGuildId ? `https://discord.com/channels/${discordGuildId}` : "https://discord.com/channels/@me"}>Return to NANZ Discord <ArrowRight/></a>
        </div>}

        {(phase === 'linked' || phase === 'success') && link && <div className="nl-content nl-success">
          <div className="nl-success-icon"><CheckCircle2 size={42}/></div>
          <span className="nl-eyebrow">NANZ LINK ACTIVE</span>
          <h2>Your identity is connected.</h2>
          <p>Your Discord and Roblox accounts are linked. You can review or permanently remove this connection here.</p>
          <div className="nl-server"><img src="/image.png" alt="NANZ"/><div><b>NANZ | CLAN BATTLES</b><small>Verified member · Identity active</small></div><CheckCircle2 size={20}/></div>
          <div className="nl-linked discord"><div>{link.discord_avatar_url ? <img src={link.discord_avatar_url} alt="Discord avatar"/> : <MessageCircle/>}</div><section><small>DISCORD ACCOUNT</small><b>{link.discord_display_name || link.discord_username} (@{link.discord_username})</b><span>ID {link.discord_user_id}</span></section></div>
          <div className="nl-linked"><div>{link.roblox_avatar_url ? <img src={link.roblox_avatar_url} alt="Roblox avatar"/> : <Gamepad2/>}</div><section><small>ROBLOX ACCOUNT</small><b>{link.roblox_display_name} (@{link.roblox_username})</b><span>ID {link.roblox_user_id}</span></section></div>
          <div className="nl-status-row"><span><CheckCircle2 size={15}/> NANZ VERIFIED role</span><b>{link.discord_role_synced ? 'Active' : 'Needs staff review'}</b></div>
          <div className="nl-status-row"><span><CheckCircle2 size={15}/> Server nickname</span><b>{link.discord_nickname_synced ? 'Synchronized' : 'Not changed'}</b></div>
          {link.last_sync_error && <div className="nl-warning">{link.last_sync_error}</div>}
          {nickname && <div className="nl-nickname">Your server nickname: <b>{nickname}</b></div>}
          <a className="nl-primary" href="https://discord.com/channels/@me">Return to NANZ Discord <ArrowRight/></a>
          <div className="nl-danger-zone"><div><b><Unlink size={15}/> Manage your connection</b><p>Unlink your accounts and permanently delete your stored NANZ LINK connection. Your VERIFIED role will be removed and you must verify again.</p></div>
            <button type="button" disabled={busy} onClick={async () => {
              if (!window.confirm('Permanently delete your NANZ LINK connection? Your VERIFIED role and server nickname will be reset. You must verify again.')) return;
              if (!window.confirm('Final confirmation: delete this linked identity permanently?')) return;
              setBusy(true); setError('');
              try {
                await call('unlink');
                await supabase.auth.signOut();
                setLink(null); setSession(null); setPhase('discord');
                window.history.replaceState({}, '', '/verify');
                setNotice('Your NANZ LINK connection was deleted. Connect Discord to start again.');
              } catch (e) { setError(e instanceof Error ? e.message : 'Could not unlink your account.'); }
              finally { setBusy(false); }
            }}>{busy ? <Loader2 className="spin"/> : <Trash2 size={15}/>} Unlink & permanently delete</button>
          </div>
        </div>}

        {phase === 'error' && <div className="nl-content">
          <div className="nl-icon error"><AlertCircle size={28}/></div>
          <h2>We couldn't finish verification.</h2>
          <p>{error || 'Please try again or contact the NANZ staff team.'}</p>
          <button className="nl-primary" onClick={restart}>Try again</button>
        </div>}
      </section>

      <footer className="nl-footer">
        <div><ShieldCheck size={15}/> <b>Your data stays secure.</b></div>
        <p>NANZ only stores the Discord identity, Roblox user ID, username, display name and public avatar URL required to link your accounts. We do not request your Roblox password and do not access your inventory or private Roblox data.</p>
        <span>ENCRYPTED AUTHORIZATION · OFFICIAL NANZ LINK</span>
        <nav className="nl-legal-links"><span>© {new Date().getFullYear()} NANZ</span><a href="/privacy">Privacy Policy</a><a href="/terms">Terms of Use</a><a href="/contact">Contact</a></nav>
      </footer>
    </div>
  </main>;
}
