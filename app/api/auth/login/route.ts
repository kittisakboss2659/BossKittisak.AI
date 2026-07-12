import { NextResponse } from "next/server";
import { firstValidationError, loginSchema } from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = loginSchema.safeParse(await request.json());
    if (!body.success) return NextResponse.json({ error: firstValidationError(body.error) }, { status: 400 });

    const supabase = await createClient();
    const { error } = await supabase.auth.signInWithPassword(body.data);

    if (error) {
      return NextResponse.json(
        { error: error.status === 429 ? "Too many attempts. Please try again later." : "Email or password is incorrect." },
        { status: error.status === 429 ? 429 : 401 },
      );
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Sign in is temporarily unavailable." }, { status: 500 });
  }
}
