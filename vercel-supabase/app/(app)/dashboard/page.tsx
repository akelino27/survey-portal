import Link from "next/link";

import { requireUser } from "@/lib/auth";

export default async function DashboardPage() {
  const { supabase } = await requireUser();

  const [{ data: surveys }, { data: responses }, { data: approvals }, { data: activity }] = await Promise.all([
    supabase.from("surveys").select("id,title,status,approval_status,created_at").order("created_at", { ascending: false }).limit(8),
    supabase.from("responses").select("id,status,created_at"),
    supabase.from("approval_steps").select("id,status"),
    supabase.from("audit_logs").select("action,entity_type,created_at").order("created_at", { ascending: false }).limit(10)
  ]);

  const surveyRows = surveys || [];
  const responseRows = responses || [];
  const approvalRows = approvals || [];

  const kpis = [
    ["Active Surveys", surveyRows.filter((survey) => survey.status === "Active").length],
    ["Draft Surveys", surveyRows.filter((survey) => survey.status === "Draft").length],
    ["Total Responses", responseRows.length],
    ["Pending Approvals", approvalRows.filter((step) => step.status === "Pending").length]
  ];

  return (
    <main className="app-shell">
      <section className="toolbar">
        <div>
          <h1>Survey Dashboard</h1>
          <p>Operational view of surveys, approvals, submissions, and audit activity.</p>
        </div>
        <Link className="button primary" href="/surveys/new">
          New Survey
        </Link>
      </section>

      <section className="kpi-grid">
        {kpis.map(([label, value]) => (
          <article className="kpi" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </section>

      <section className="grid" style={{ gridTemplateColumns: "minmax(0, 1.2fr) minmax(300px, .8fr)" }}>
        <div className="panel">
          <h2>Recent Surveys</h2>
          <table className="table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Status</th>
                <th>Approval</th>
              </tr>
            </thead>
            <tbody>
              {surveyRows.map((survey) => (
                <tr key={survey.id}>
                  <td>
                    <Link href={`/surveys/${survey.id}/builder`}>{survey.title}</Link>
                  </td>
                  <td>
                    <span className="badge">{survey.status}</span>
                  </td>
                  <td>{survey.approval_status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="panel">
          <h2>Recent Activity</h2>
          {(activity || []).map((item) => (
            <p key={`${item.entity_type}-${item.created_at}`}>
              <strong>{item.action}</strong> on {item.entity_type}
            </p>
          ))}
        </div>
      </section>
    </main>
  );
}
