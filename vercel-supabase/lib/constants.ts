export const APP_NAME = "Survey Portal";

export const QUESTION_TYPES = [
  "Short Answer",
  "Paragraph",
  "Multiple Choice",
  "Checkbox",
  "Dropdown",
  "Linear Scale",
  "Rating",
  "Likert Scale",
  "Date",
  "Time",
  "Yes / No",
  "Email",
  "Number",
  "Currency",
  "Percentage",
  "Ranking",
  "Grid",
  "Multiple Choice Grid",
  "Checkbox Grid",
  "Image Choice",
  "Matrix",
  "Net Promoter Score"
] as const;

export const ALLOWED_DOMAIN = process.env.NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN || "getfliff.com";
