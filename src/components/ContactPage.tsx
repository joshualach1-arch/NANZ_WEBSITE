import { ArrowLeft, Mail, MessageCircle, ShieldCheck } from 'lucide-react';

export default function ContactPage() {
  return <main className="legal-page">
    <div className="legal-glow legal-glow-a" /><div className="legal-glow legal-glow-b" />
    <div className="legal-shell">
      <header className="legal-top"><a className="legal-brand" href="/"><img src="/image.png" alt="NANZ"/><span>NANZ <b>CLAN BATTLES</b></span></a><a className="legal-back" href="/"><ArrowLeft size={15}/> Back to website</a></header>
      <section className="legal-hero"><span className="legal-eyebrow"><MessageCircle size={14}/> NANZ · CONTACT</span><h1>Get in touch.</h1><p>Questions about NANZ, account verification, privacy or your account link? Contact the NANZ team by email.</p></section>
      <article className="legal-content">
        <h2>General and privacy enquiries</h2>
        <p>For questions, support requests, data access or deletion requests, email:</p>
        <p><Mail size={16} style={{verticalAlign:'middle',marginRight:8}}/><a href="mailto:contact@nanz-clan.com">contact@nanz-clan.com</a></p>
        <h2>Account verification</h2>
        <p>If your Roblox and Discord accounts could not be linked, include your Discord username and a short description of the issue. Never send passwords, Roblox session cookies, recovery codes or authentication tokens.</p>
        <h2>Privacy and terms</h2>
        <p>Read the <a href="/privacy">Privacy Policy</a> and <a href="/terms">Terms of Use</a> for information about the service and your choices.</p>
      </article>
      <footer className="legal-footer"><span>© {new Date().getFullYear()} NANZ</span><nav><a href="/privacy">Privacy Policy</a><a href="/terms">Terms of Use</a><a href="/contact">Contact</a></nav></footer>
    </div>
  </main>;
}
