import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import SignedVaultApp from './signed-vault/SignedVaultApp.tsx';
import NanzVerifyPage from './components/NanzVerifyPage.tsx';
import LegalPage from './components/LegalPage.tsx';
import ContactPage from './components/ContactPage.tsx';
import AdminPage from './components/AdminPage.tsx';
import CookieConsent from './components/CookieConsent.tsx';
import './nanz-link-styles.css';
import './index.css';
import './signed-vault-styles.css';
import './legal-styles.css';
import './cookie-consent.css';

const mount = document.getElementById('root')!;
const path = window.location.pathname.replace(/\/$/, '') || '/';
const isVault = path.startsWith('/signed-vault');
const isNanzVerify = path === '/verify';
const isAdmin = path === '/admin';
const legalKind = path === '/privacy' ? 'privacy' : path === '/terms' ? 'terms' : null;
const isContact = path === '/contact';

createRoot(mount).render(
  <StrictMode>
    <>{isVault ? <SignedVaultApp /> : isNanzVerify ? <NanzVerifyPage /> : isAdmin ? <AdminPage /> : legalKind ? <LegalPage kind={legalKind} /> : isContact ? <ContactPage /> : <App />}<CookieConsent /></>
  </StrictMode>
);
