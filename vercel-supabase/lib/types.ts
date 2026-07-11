export type UserRole = "Administrator" | "HR" | "Manager" | "Approver" | "Employee" | "Viewer";
export type SurveyStatus = "Draft" | "Active" | "Closed" | "Archived";

export type Profile = {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  department_id: string | null;
  is_active: boolean;
};

export type Survey = {
  id: string;
  title: string;
  description: string | null;
  status: SurveyStatus;
  approval_status: string;
  owner_id: string;
  tags: string[];
  created_at: string;
  updated_at: string;
};

export type SurveySection = {
  id: string;
  survey_id: string;
  title: string;
  description: string | null;
  sort_order: number;
};

export type Question = {
  id: string;
  survey_id: string;
  section_id: string;
  type: string;
  title: string;
  help_text: string | null;
  is_required: boolean;
  sort_order: number;
  question_options?: QuestionOption[];
};

export type QuestionOption = {
  id: string;
  question_id: string;
  label: string;
  value: string;
  sort_order: number;
};
