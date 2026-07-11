import { requireUser } from "@/lib/auth";

export default async function ResponsesPage() {
  const { supabase } = await requireUser();
  const { data: responses } = await supabase
    .from("responses")
    .select("id, survey_id, respondent_email, status, submitted_at, completion_seconds")
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <main className="app-shell">
      <section className="toolbar">
        <div>
          <h1>Responses</h1>
          <p>Search, inspect, and export submissions.</p>
        </div>
      </section>
      <section className="panel">
        <table className="table">
          <thead>
            <tr>
              <th>Submitted</th>
              <th>Survey</th>
              <th>Respondent</th>
              <th>Status</th>
              <th>Seconds</th>
            </tr>
          </thead>
          <tbody>
            {(responses || []).map((response) => (
              <tr key={response.id}>
                <td>{response.submitted_at || "-"}</td>
                <td>{response.survey_id}</td>
                <td>{response.respondent_email || "Anonymous"}</td>
                <td>{response.status}</td>
                <td>{response.completion_seconds || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </main>
  );
}
