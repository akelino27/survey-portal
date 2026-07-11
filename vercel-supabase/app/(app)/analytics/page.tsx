import { requireUser } from "@/lib/auth";

export default async function AnalyticsPage() {
  const { supabase } = await requireUser();
  const [{ count: surveyCount }, { count: responseCount }] = await Promise.all([
    supabase.from("surveys").select("*", { count: "exact", head: true }),
    supabase.from("responses").select("*", { count: "exact", head: true })
  ]);

  return (
    <main className="app-shell">
      <section className="toolbar">
        <div>
          <h1>Analytics</h1>
          <p>Postgres-backed reporting foundation for trends, response rates, heatmaps, and exports.</p>
        </div>
      </section>
      <section className="kpi-grid">
        <article className="kpi">
          <span>Total Surveys</span>
          <strong>{surveyCount || 0}</strong>
        </article>
        <article className="kpi">
          <span>Total Responses</span>
          <strong>{responseCount || 0}</strong>
        </article>
      </section>
      <section className="panel">
        <h2>Next analytics layer</h2>
        <p>We can add Recharts visualizations once the first real survey/response data exists.</p>
      </section>
    </main>
  );
}
