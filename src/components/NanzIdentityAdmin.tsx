import { useCallback, useEffect, useState } from 'react';
import { BadgeCheck, RefreshCw, ShieldAlert, Trash2, UserRound, Gamepad2 } from 'lucide-react';

type IdentityRow = {
  id: string; discord_user_id: string; discord_username: string | null;
  discord_display_name: string | null; discord_avatar_url: string | null;
  roblox_user_id: number; roblox_username: string; roblox_display_name: string;
  roblox_avatar_url: string | null; identity_status: string;
  discord_role_synced: boolean; discord_nickname_synced: boolean;
  last_sync_error: string | null; linked_at: string; updated_at: string;
};
const functionUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/nanz-identity`;

export function NanzIdentityAdmin({ passkey }: { passkey: string }) {
  const [rows, setRows] = useState<IdentityRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [resetting, setResetting] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const request = useCallback(async (action: string, extra: Record<string, unknown> = {}) => {
    const response = await fetch(functionUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({ action, passkey, ...extra }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok || data.error) throw new Error(String(data.detail ?? data.error ?? `Request failed (${response.status})`));
    return data;
  }, [passkey]);

  const load = useCallback(async () => {
    setBusy(true); setError(''); setNotice('');
    try {
      const data = await request('admin_list');
      setRows((data.rows ?? []) as IdentityRow[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not load identity records.');
    } finally { setBusy(false); }
  }, [request]);

  useEffect(() => { void load(); }, [load]);

  const reset = async (row: IdentityRow) => {
    const label = `${row.roblox_display_name} (@${row.roblox_username}) / ${row.discord_display_name || row.discord_username || row.discord_user_id}`;
    if (!window.confirm(`Reset this NANZ LINK connection?\\n\\n${label}\\n\\nThe VERIFIED role will be removed, the server nickname reset, and the linked records deleted. The member must complete verification again.`)) return;
    setResetting(row.id); setError(''); setNotice('');
    try {
      await request('admin_reset', { link_id: row.id });
      setNotice(`Connection reset: ${label}. The member can verify again.`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not reset this connection.');
    } finally { setResetting(null); }
  };

  return <section className="sa-section">
    <div className="sa-section-head"><BadgeCheck size={16}/><b>NANZ LINK identity management</b><small>Verified Discord ↔ Roblox accounts</small></div>
    <div className="da-health-stats">
      <span>Linked accounts: <b>{rows.length}</b></span>
      <span>Roles synced: <b>{rows.filter((r) => r.discord_role_synced).length}</b></span>
      <span>Nicknames synced: <b>{rows.filter((r) => r.discord_nickname_synced).length}</b></span>
      <button className="btn-pill" onClick={() => void load()} disabled={busy}><RefreshCw size={13}/> Refresh</button>
    </div>
    {error && <div className="sa-status err"><ShieldAlert size={14}/> {error}</div>}
    {notice && <div className="sa-status ok">{notice}</div>}
    {rows.length === 0 && !busy && !error ? <div className="sa-conn-empty">No NANZ LINK accounts have been verified yet.</div> :
      rows.map((row) => <div key={row.id} className="sa-conn-row nanz-identity-row">
        <span className="sa-conn-name">
          <b><Gamepad2 size={13}/> {row.roblox_display_name}</b>
          <small>@{row.roblox_username} · {row.roblox_user_id}</small>
        </span>
        <span className="nanz-discord-profile">
          {row.discord_avatar_url ? <img src={row.discord_avatar_url} alt="" /> : <span className="nanz-discord-fallback"><UserRound size={15}/></span>}
          <span><b>{row.discord_display_name || row.discord_username || 'Discord member'}</b><small>@{row.discord_username || 'unknown'} · {row.discord_user_id}</small></span>
        </span>
        <span><small className={row.identity_status === 'verified' ? 'sa-conn-badge ok' : 'sa-conn-badge'}>{row.identity_status}</small></span>
        <span><small>{row.discord_role_synced ? 'Role ✓' : 'Role pending'} · {row.discord_nickname_synced ? 'Nickname ✓' : 'Nickname pending'}</small></span>
        <span><small>{new Date(row.linked_at).toLocaleDateString()}</small></span>
        <button className="btn-pill danger" onClick={() => void reset(row)} disabled={busy || resetting === row.id}>
          {resetting === row.id ? <RefreshCw size={13} className="spinning"/> : <Trash2 size={13}/>} Reset & require re-verification
        </button>
        {row.last_sync_error && <small className="nanz-identity-error">{row.last_sync_error}</small>}
      </div>)
    }
  </section>;
}
