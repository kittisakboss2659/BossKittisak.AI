import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/supabase/server";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  const supabase = user ? await createClient() : null;
  const profileResult = user && supabase
    ? await supabase.from("profiles").select("display_name").eq("id", user.id).maybeSingle()
    : null;

  return NextResponse.json(
    {
      user: user
        ? {
            id: user.id,
            email: user.email ?? null,
            displayName: profileResult?.data?.display_name ?? null,
          }
        : null,
    },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
