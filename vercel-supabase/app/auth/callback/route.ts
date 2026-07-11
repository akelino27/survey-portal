import { NextResponse } from "next/server";

import { ALLOWED_DOMAIN } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: Request) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const next = requestUrl.searchParams.get("next") || "/dashboard";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const {
        data: { user }
      } = await supabase.auth.getUser();

      if (!user?.email?.toLowerCase().endsWith(`@${ALLOWED_DOMAIN.toLowerCase()}`)) {
        await supabase.auth.signOut();
        return NextResponse.redirect(new URL("/unauthorized", requestUrl.origin));
      }

      return NextResponse.redirect(new URL(next, requestUrl.origin));
    }
  }

  return NextResponse.redirect(new URL("/login?error=auth", requestUrl.origin));
}
