import { useEffect, useState } from 'react';
import { BadgeCheck, RefreshCw, ShieldAlert, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';

type IdentityRow = {
  id: string; discord_user_id: string; discord_username: string | null;
  roblox_user_id: number; roblox_username: string; roblox_display_name: string;
  roblox_avatar_url: string | null; identity_status: string;
  discord_role_synced: boolean; discord_nickname_synced: boolean;
  last_sync_error: string | null; linked_at: string; updated_at: string;
};
export function NanzIdentityAdmin({ passkey }: { passkey: string }) {
  const [rows, setRows] = useState<IdentityRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const load = async () => {
    setBusy(true); setError('');
    const { data, error: rpcError } = await supabase.rpc('staff_nanz_identity_list', { p_passkey: passkey });
    if (rpcError) setError(rpcError.message);
    else setRows((data ?? []) as IdentityRow[]);
    setBusy(false);
  };
  useEffect(() => { void load(); }, [passkey]);
  return <section className="sa-section">
    <div className="sa-section-head"><BadgeCheck size={16}/><b>NANZ LINK identities</b><small>OAuth-verified Discord ↔ Roblox accounts</small></div>
    <div className="da-health-stats">
      <span>Linked accounts: <b>{rows.length}</b></span>
      <span>Roles synced: <b>{rows.filter((r) => r.discord_role_synced).length}</b></span>
      <span>Nickname synced: <b>{rows.filter((r) => r.discord_nickname_synced).length}</b></span>
      <button className="btn-pill" onClick={() => void load()} disabled={busy}><RefreshCw size={13}/> Refresh</button>
    </div>
    {error && <div className="sa-status err"><ShieldAlert size={14}/> {error}</div>}
    {rows.length === 0 && !error ? <div className="sa-conn-empty">No NANZ LINK accounts have been verified yet.</div> :
      rows.map((row) => <div key={row.id} className="sa-conn-row">
        <span className="sa-conn-name"><b>{row.roblox_display_name}</b><small>{row.roblox_username}</small></span>
        <span className="sa-conn-mono">{row.roblox_user_id}</span>
        <span><b>{row.discord_username ?? 'Discord member'}</b><small>{row.discord_user_id}</small></span>
        <span><small className={row.identity_status === 'verified' ? 'sa-conn-badge ok' : 'sa-conn-badge'}>{row.identity_status}</small></span>
        <span><small>{row.discord_role_synced ? 'Role ✓' : 'Role pending'} · {row.discord_nickname_synced ? 'Name ✓' : 'Name pending'}</small></span>
        <span><small>{new Date(row.linked_at).toLocaleDateString()}</small></span>
      </div>)
    }
  </section>;
}
