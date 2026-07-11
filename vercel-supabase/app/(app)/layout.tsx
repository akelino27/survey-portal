import Link from "next/link";

import { APP_NAME } from "@/lib/constants";
import { requireUser } from "@/lib/auth";
import { signOut } from "@/app/actions/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireUser();

  return (
    <>
      <nav className="top-nav">
        <Link className="brand" href="/dashboard">
          {APP_NAME}
        </Link>
        <div className="nav-links">
          <Link href="/dashboard">Dashboard</Link>
          <Link href="/surveys/new">Builder</Link>
          <Link href="/responses">Responses</Link>
          <Link href="/analytics">Analytics</Link>
          <Link href="/users">Users</Link>
          <Link href="/settings">Settings</Link>
        </div>
        <form action={signOut}>
          <button className="button" type="submit">
            {profile.email}
          </button>
        </form>
      </nav>
      {children}
    </>
  );
}
