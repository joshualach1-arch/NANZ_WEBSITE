import { useEffect, useState } from 'react';
import { Cookie, Settings2, X } from 'lucide-react';

type Consent = { necessary: true; functional: boolean; analytics: boolean; marketing: boolean; savedAt: string };
const STORAGE_KEY = 'nanz-cookie-consent-v1';
const defaults = { necessary: true as const, functional: false, analytics: false, marketing: false };

function readConsent(): Consent | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<Consent>;
    if (value.necessary !== true || typeof value.functional !== 'boolean' || typeof value.analytics !== 'boolean' || typeof value.marketing !== 'boolean') return null;
    return { necessary: true, functional: value.functional, analytics: value.analytics, marketing: value.marketing, savedAt: typeof value.savedAt === 'string' ? value.savedAt : '' };
  } catch { return null; }
}

export default function CookieConsent() {
  const [consent, setConsent] = useState<Consent | null>(() => readConsent());
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [choices, setChoices] = useState(defaults);

  useEffect(() => {
    const current = readConsent();
    if (current) setConsent(current);
  }, []);

  const save = (next: typeof defaults) => {
    const record: Consent = { ...next, necessary: true, savedAt: new Date().toISOString() };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(record)); } catch { /* The site remains usable if storage is blocked. */ }
    setConsent(record);
    setSettingsOpen(false);
  };

  const openSettings = () => {
    setChoices(consent ? { necessary: true, functional: consent.functional, analytics: consent.analytics, marketing: consent.marketing } : defaults);
    setSettingsOpen(true);
  };

  if (consent && !settingsOpen) return <button className="nanz-cookie-reopen" onClick={openSettings} aria-label="Cookie settings"><Cookie size={16}/> Cookie settings</button>;

  return <div className="nanz-cookie-layer" role="presentation">
    <section className="nanz-cookie-panel" role="dialog" aria-modal="true" aria-labelledby="nanz-cookie-title">
      <div className="nanz-cookie-heading"><span className="nanz-cookie-icon"><Cookie size={19}/></span><div><span className="nanz-cookie-kicker">YOUR PRIVACY</span><h2 id="nanz-cookie-title">{settingsOpen ? 'Cookie preferences' : 'Your privacy matters.'}</h2></div>{settingsOpen && <button className="nanz-cookie-close" onClick={() => setSettingsOpen(false)} aria-label="Close settings"><X size={18}/></button>}</div>
      <p>We use essential browser storage to keep NANZ working and to protect sign-in and verification. NANZ currently has no advertising, analytics or marketing trackers enabled. You can choose whether optional categories may be used if those features are introduced later.</p>
      <div className="nanz-cookie-categories">
        <div className="nanz-cookie-category"><div><b>Strictly necessary</b><small>Authentication, security and saving your privacy choice. Always active.</small></div><span className="nanz-cookie-required">Always on</span></div>
        <label className="nanz-cookie-category"><div><b>Functional</b><small>Optional convenience features and saved preferences.</small></div><input type="checkbox" checked={choices.functional} onChange={e => setChoices(v => ({...v, functional:e.target.checked}))} /></label>
        <label className="nanz-cookie-category"><div><b>Analytics</b><small>Anonymous usage measurement to improve the website. Not currently active.</small></div><input type="checkbox" checked={choices.analytics} onChange={e => setChoices(v => ({...v, analytics:e.target.checked}))} /></label>
        <label className="nanz-cookie-category"><div><b>Marketing</b><small>Advertising or cross-site marketing technologies. NANZ does not use these.</small></div><input type="checkbox" checked={choices.marketing} onChange={e => setChoices(v => ({...v, marketing:e.target.checked}))} /></label>
      </div>
      <div className="nanz-cookie-actions">
        {settingsOpen ? <><button className="nanz-cookie-secondary" onClick={() => save(defaults)}>Reject optional</button><button className="nanz-cookie-primary" onClick={() => save(choices)}>Save my choices</button></> : <><button className="nanz-cookie-secondary" onClick={() => save(defaults)}>Reject optional</button><button className="nanz-cookie-secondary" onClick={openSettings}><Settings2 size={15}/> Customize</button><button className="nanz-cookie-primary" onClick={() => save({necessary:true,functional:true,analytics:true,marketing:true})}>Accept all</button></>}
      </div>
      <div className="nanz-cookie-bottom"><a href="/privacy">Privacy Policy</a><a href="/terms">Terms of Use</a><a href="/contact">Contact</a><span>© {new Date().getFullYear()} NANZ</span></div>
    </section>
  </div>;
}
