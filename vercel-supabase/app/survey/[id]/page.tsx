import { notFound } from "next/navigation";

import { createClient } from "@/lib/supabase/server";

type PublicQuestion = {
  id: string;
  type: string;
  title: string;
};

type PublicSection = {
  id: string;
  title: string;
  questions?: PublicQuestion[];
};

export default async function PublicSurveyPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: survey } = await supabase.from("surveys").select("*").eq("id", id).single();
  if (!survey || survey.status !== "Active") notFound();

  const { data: sections } = await supabase
    .from("survey_sections")
    .select("*, questions(*, question_options(*))")
    .eq("survey_id", id)
    .order("sort_order");
  const publicSections = (sections || []) as PublicSection[];

  return (
    <main className="app-shell" style={{ width: "min(880px, calc(100% - 32px))" }}>
      <section className="panel">
        <h1>{survey.title}</h1>
        <p>{survey.description}</p>
      </section>
      <section className="grid" style={{ marginTop: 18 }}>
        {publicSections.map((section) => (
          <article className="panel" key={section.id}>
            <h2>{section.title}</h2>
            <div className="grid">
              {(section.questions || []).map((question) => (
                <label className="field" key={question.id}>
                  <span>{question.title}</span>
                  {question.type === "Paragraph" ? <textarea className="textarea" /> : <input className="input" />}
                </label>
              ))}
            </div>
          </article>
        ))}
      </section>
    </main>
  );
}
