import { createSurvey } from "@/app/actions/surveys";
import { QUESTION_TYPES } from "@/lib/constants";

export default function NewSurveyPage() {
  return (
    <main className="app-shell">
      <section className="toolbar">
        <div>
          <h1>Survey Builder</h1>
          <p>Create the survey shell first, then add sections, logic, options, approvals, and recipients.</p>
        </div>
      </section>

      <section className="builder">
        <aside className="panel">
          <h2>Question Types</h2>
          <div className="grid" style={{ gap: 8 }}>
            {QUESTION_TYPES.map((type) => (
              <span className="badge" key={type}>
                {type}
              </span>
            ))}
          </div>
        </aside>

        <form className="panel grid" action={createSurvey}>
          <label className="field">
            <span>Survey title</span>
            <input className="input" name="title" placeholder="Employee engagement pulse" required />
          </label>
          <label className="field">
            <span>Description</span>
            <textarea className="textarea" name="description" placeholder="Tell respondents why this survey matters." />
          </label>
          <label className="field">
            <span>Tags</span>
            <input className="input" name="tags" placeholder="HR, Engagement, Q3" />
          </label>
          <label className="field">
            <span>First question</span>
            <input className="input" name="firstQuestion" placeholder="How are you feeling about work this week?" />
          </label>
          <button className="button primary" type="submit">
            Create Survey
          </button>
        </form>
      </section>
    </main>
  );
}
