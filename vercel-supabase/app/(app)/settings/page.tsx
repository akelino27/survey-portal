import { requireUser } from "@/lib/auth";
import { ALLOWED_DOMAIN } from "@/lib/constants";

export default async function SettingsPage() {
  const { profile } = await requireUser();

  return (
    <main className="app-shell">
      <section className="toolbar">
        <div>
          <h1>Settings</h1>
          <p>Operational configuration for branding, auth, notifications, and retention.</p>
        </div>
      </section>
      <section className="panel grid">
        <label className="field">
          <span>Allowed Google Workspace domain</span>
          <input className="input" readOnly value={ALLOWED_DOMAIN} />
        </label>
        <label className="field">
          <span>Your role</span>
          <input className="input" readOnly value={profile.role} />
        </label>
        <p>Environment-backed settings are managed in Vercel and Supabase. Database-backed editable settings can be added next.</p>
      </section>
    </main>
  );
}
