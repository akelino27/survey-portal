import { signInWithGoogle } from "@/app/actions/auth";
import { APP_NAME, ALLOWED_DOMAIN } from "@/lib/constants";

export default function LoginPage() {
  return (
    <main className="auth-page">
      <section className="auth-card">
        <h1>{APP_NAME}</h1>
        <p>Sign in with your Google Workspace account to continue.</p>
        <form action={signInWithGoogle} style={{ marginTop: 22 }}>
          <button className="button primary" type="submit">
            Continue with Google
          </button>
        </form>
        <p style={{ marginTop: 18 }}>Allowed domain: @{ALLOWED_DOMAIN}</p>
      </section>
    </main>
  );
}
