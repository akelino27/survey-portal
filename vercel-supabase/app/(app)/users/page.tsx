import { requireUser } from "@/lib/auth";

export default async function UsersPage() {
  const { supabase } = await requireUser();
  const { data: profiles } = await supabase
    .from("profiles")
    .select("email, full_name, role, is_active")
    .order("email");

  return (
    <main className="app-shell">
      <section className="toolbar">
        <div>
          <h1>Users</h1>
          <p>Workspace profile, department, manager, and role management.</p>
        </div>
      </section>
      <section className="panel">
        <table className="table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Name</th>
              <th>Role</th>
              <th>Active</th>
            </tr>
          </thead>
          <tbody>
            {(profiles || []).map((profile) => (
              <tr key={profile.email}>
                <td>{profile.email}</td>
                <td>{profile.full_name || "-"}</td>
                <td>{profile.role}</td>
                <td>{profile.is_active ? "Yes" : "No"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
