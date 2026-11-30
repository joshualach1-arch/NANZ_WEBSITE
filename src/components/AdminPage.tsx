import { StaffAdmin } from '@/components/StaffAdmin';

export default function AdminPage() {
  return (
    <main className="app">
      <div className="bg-glow bg-glow-1" />
      <div className="bg-glow bg-glow-2" />
      <div className="page-inner" style={{ paddingTop: 64, paddingBottom: 80 }}>
        <div className="section-header">
          <div>
            <span className="kicker">NANZ • PRIVATE STAFF AREA</span>
            <h2>Admin <span className="accent-text">Dashboard</span></h2>
          </div>
          <span className="trailing-label">Authorized staff only</span>
        </div>
        <StaffAdmin />
      </div>
    </main>
  );
}
