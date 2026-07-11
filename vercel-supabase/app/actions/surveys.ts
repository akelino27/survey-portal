"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { canManage, requireUser } from "@/lib/auth";

const surveySchema = z.object({
  title: z.string().trim().min(1, "Survey title is required"),
  description: z.string().trim().optional(),
  tags: z.string().trim().optional()
});

export async function createSurvey(formData: FormData) {
  const { profile, supabase } = await requireUser();
  if (!canManage(profile.role)) throw new Error("You do not have permission to create surveys.");

  const parsed = surveySchema.parse({
    title: formData.get("title"),
    description: formData.get("description"),
    tags: formData.get("tags")
  });

  const { data: survey, error } = await supabase
    .from("surveys")
    .insert({
      title: parsed.title,
      description: parsed.description || null,
      tags: parsed.tags ? parsed.tags.split(",").map((tag) => tag.trim()).filter(Boolean) : [],
      owner_id: profile.id
    })
    .select("id")
    .single();

  if (error) throw new Error(error.message);

  const { data: section, error: sectionError } = await supabase
    .from("survey_sections")
    .insert({ survey_id: survey.id, title: "General", sort_order: 1 })
    .select("id")
    .single();

  if (sectionError) throw new Error(sectionError.message);

  const questionTitle = String(formData.get("firstQuestion") || "").trim();
  if (questionTitle) {
    const { error: questionError } = await supabase.from("questions").insert({
      survey_id: survey.id,
      section_id: section.id,
      type: "Short Answer",
      title: questionTitle,
      is_required: true,
      sort_order: 1
    });
    if (questionError) throw new Error(questionError.message);
  }

  await supabase.from("audit_logs").insert({
    entity_type: "survey",
    entity_id: survey.id,
    action: "created",
    actor_id: profile.id
  });

  revalidatePath("/dashboard");
  redirect(`/surveys/${survey.id}/builder`);
}

export async function publishSurvey(formData: FormData) {
  const { profile, supabase } = await requireUser();
  if (!canManage(profile.role)) throw new Error("You do not have permission to publish surveys.");

  const surveyId = String(formData.get("surveyId"));
  const { error } = await supabase
    .from("surveys")
    .update({ status: "Active", published_at: new Date().toISOString() })
    .eq("id", surveyId);

  if (error) throw new Error(error.message);

  await supabase.from("audit_logs").insert({
    entity_type: "survey",
    entity_id: surveyId,
    action: "published",
    actor_id: profile.id
  });

  revalidatePath("/dashboard");
  revalidatePath(`/surveys/${surveyId}/builder`);
}
