import { NextResponse } from "next/server";
import { firstValidationError, forgotPasswordSchema } from "@/lib/auth/validation";
import { getSiteUrl } from "@/lib/supabase/config";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = forgotPasswordSchema.safeParse(await request.json());
    if (!body.success) {
      return NextResponse.json({ error: firstValidationError(body.error) }, { status: 400 });
    }

    const supabase = await createClient();
    const { error } = await supabase.auth.resetPasswordForEmail(body.data.email, {
      redirectTo: `${getSiteUrl(request.url)}/auth/callback?next=/reset-password`,
    });

    if (error?.status === 429) {
      return NextResponse.json({ error: "Too many attempts. Please try again later." }, { status: 429 });
    }

    // Keep the response neutral to prevent account enumeration.
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Password recovery is temporarily unavailable." }, { status: 500 });
  }
}
