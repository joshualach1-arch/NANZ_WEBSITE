import { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, KeyRound, Save, ShieldCheck } from 'lucide-react';

type AuthRequest = (action: string, payload?: Record<string, string>) => Promise<any>;

export function RecruiterDiscordRoleSettings({
  passkey,
  authRequest,
}: {
  passkey: string;
  authRequest: AuthRequest;
}) {
  const [guildId, setGuildId] = useState('');
  const [ownerRoleId, setOwnerRoleId] = useState('');
  const [seniorRoleId, setSeniorRoleId] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    let alive = true;
    void authRequest('get_recruiter_roles_config', { token: passkey })
      .then((data) => {
        if (!alive) return;
        setGuildId(String(data.guild_id || ''));
        setOwnerRoleId(String(data.owner_role_id || ''));
        setSeniorRoleId(String(data.senior_recruiter_role_id || ''));
      })
      .catch((error) => {
        if (!alive) return;
        setMessage({ ok: false, text: error instanceof Error ? error.message : 'Role configuration could not be loaded.' });
      })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [authRequest, passkey]);

  const save = async () => {
    if (!/^\d{15,22}$/.test(ownerRoleId.trim()) || !/^\d{15,22}$/.test(seniorRoleId.trim()) || ownerRoleId.trim() === seniorRoleId.trim()) {
      setMessage({ ok: false, text: 'Enter two different valid Discord role IDs.' });
      return;
    }
    setSaving(true);
    setMessage(null);
    try {
      await authRequest('configure_recruiter_roles', {
        token: passkey,
        owner_role_id: ownerRoleId.trim(),
        senior_recruiter_role_id: seniorRoleId.trim(),
      });
      setMessage({ ok: true, text: 'Discord role mapping saved. /training/admin will now verify these live roles at sign-in.' });
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : 'Role mapping could not be saved.' });
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="sa-section na-admin-role-config">
      <div className="sa-section-head">
        <ShieldCheck size={16}/>
        <b>Recruiter Admin · Discord access roles</b>
        <small>Owner setup</small>
      </div>
      <p className="na-admin-role-config-copy">
        One-time setup for the protected <code>/training/admin</code> route. The portal checks the signed-in Discord account's live guild membership and role IDs on every protected request. No role ID entered here grants access by itself.
      </p>
      <div className="na-admin-role-config-guild">
        <span>NANZ GUILD ID</span>
        <b>{guildId || 'Not configured'}</b>
      </div>
      {loading ? <div className="sa-academy-empty">Loading Discord role configuration…</div> : (
        <div className="na-admin-role-config-grid">
          <label>
            <strong>Owner role ID</strong>
            <input value={ownerRoleId} onChange={(event) => setOwnerRoleId(event.target.value)} inputMode="numeric" placeholder="Discord Owner role snowflake"/>
          </label>
          <label>
            <strong>Senior Recruiter role ID</strong>
            <input value={seniorRoleId} onChange={(event) => setSeniorRoleId(event.target.value)} inputMode="numeric" placeholder="Discord Senior Recruiter role snowflake"/>
          </label>
          <button type="button" className="btn-pill active" onClick={() => void save()} disabled={saving || loading}>
            <Save size={13}/> {saving ? 'Saving…' : 'Save role mapping'}
          </button>
        </div>
      )}
      {message && <div className={message.ok ? 'sa-status ok' : 'sa-status err'}>{message.ok ? <CheckCircle2 size={14}/> : <AlertCircle size={14}/>} {message.text}</div>}
      <div className="na-admin-role-config-note"><KeyRound size={14}/> The IDs are stored in Supabase's private Discord configuration. The browser never receives a Discord bot token.</div>
    </section>
  );
}
