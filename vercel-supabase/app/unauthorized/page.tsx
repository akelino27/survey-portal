import Link from "next/link";

import { ALLOWED_DOMAIN } from "@/lib/constants";

export default function UnauthorizedPage() {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>Access unavailable</h1>
        <p>This portal is restricted to @{ALLOWED_DOMAIN} Google Workspace accounts.</p>
        <Link className="button primary" href="/login" style={{ marginTop: 22 }}>
          Back to sign in
        </Link>
      </section>
    </main>
  );
}
