import Link from "next/link";
import { notFound } from "next/navigation";

import { publishSurvey } from "@/app/actions/surveys";
import { requireUser } from "@/lib/auth";

type BuilderQuestion = {
  id: string;
  type: string;
  title: string;
  help_text: string | null;
};

type BuilderSection = {
  id: string;
  title: string;
  questions?: BuilderQuestion[];
};

export default async function SurveyBuilderPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { supabase } = await requireUser();

  const { data: survey } = await supabase.from("surveys").select("*").eq("id", id).single();
  if (!survey) notFound();

  const { data: sections } = await supabase
    .from("survey_sections")
    .select("*, questions(*, question_options(*))")
    .eq("survey_id", id)
    .order("sort_order");
  const builderSections = (sections || []) as BuilderSection[];

  return (
    <main className="app-shell">
      <section className="toolbar">
        <div>
          <h1>{survey.title}</h1>
          <p>{survey.description || "No description yet."}</p>
        </div>
        <div style={{ display: "flex", gap: 10 }}>
          <Link className="button" href={`/survey/${survey.id}`}>
            Preview
          </Link>
          <form action={publishSurvey}>
            <input name="surveyId" type="hidden" value={survey.id} />
            <button className="button primary" type="submit">
              Publish
            </button>
          </form>
        </div>
      </section>

      <section className="grid">
        {builderSections.map((section) => (
          <article className="panel" key={section.id}>
            <h2>{section.title}</h2>
            <div className="grid">
              {(section.questions || []).map((question) => (
                <div className="question-card" key={question.id}>
                  <span className="badge">{question.type}</span>
                  <h2 style={{ marginTop: 10 }}>{question.title}</h2>
                  <p>{question.help_text}</p>
                </div>
              ))}
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
