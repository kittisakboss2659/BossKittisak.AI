import { NextResponse } from "next/server";
import { z } from "zod";
import { databaseError, getApiUser, unauthorized } from "@/lib/auth/api";
import { createClient } from "@/lib/supabase/server";

const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1).max(80),
  locale: z.enum(["en", "th"]),
});

export async function GET() {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("display_name, locale, created_at")
    .eq("id", user.id)
    .single();

  if (error) return databaseError();
  return NextResponse.json({
    profile: {
      email: user.email ?? "",
      displayName: data.display_name ?? "",
      locale: data.locale,
      createdAt: data.created_at,
    },
  });
}

export async function PATCH(request: Request) {
  const user = await getApiUser();
  if (!user) return unauthorized();

  const body = updateProfileSchema.safeParse(await request.json());
  if (!body.success) {
    return NextResponse.json({ error: body.error.issues[0]?.message ?? "Invalid profile." }, { status: 400 });
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("profiles")
    .update({ display_name: body.data.displayName, locale: body.data.locale })
    .eq("id", user.id);

  if (error) return databaseError();

  return NextResponse.json({ ok: true });
}
