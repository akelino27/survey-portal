import { redirect } from "next/navigation";

import { ALLOWED_DOMAIN } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

export async function requireUser() {
  const supabase = await createClient();
  const {
    data: { user }
  } = await supabase.auth.getUser();

  if (!user) redirect("/login");
  if (!user.email?.toLowerCase().endsWith(`@${ALLOWED_DOMAIN.toLowerCase()}`)) {
    await supabase.auth.signOut();
    redirect("/unauthorized");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .single();

  if (!profile?.is_active) redirect("/unauthorized");

  return { user, profile, supabase };
}

export function canManage(role: string) {
  return ["Administrator", "HR", "Manager"].includes(role);
}
