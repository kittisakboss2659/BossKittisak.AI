import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { getSiteUrl } from "@/lib/supabase/config";
import { firstValidationError, registrationSchema } from "@/lib/auth/validation";

export async function POST(request: Request) {
  try {
    const body = registrationSchema.safeParse(await request.json());
    if (!body.success) {
      return NextResponse.json({ error: firstValidationError(body.error) }, { status: 400 });
    }

    const { email, password, name } = body.data;
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: { display_name: name ?? "" },
        emailRedirectTo: `${getSiteUrl(request.url)}/auth/callback?next=/dashboard`,
      },
    });

    if (error) {
      return NextResponse.json(
        { error: error.status === 429 ? "Too many attempts. Please try again later." : "Unable to create your account." },
        { status: error.status === 429 ? 429 : 400 },
      );
    }

    return NextResponse.json({ ok: true, requiresEmailConfirmation: !data.session });
  } catch {
    return NextResponse.json({ error: "Registration is temporarily unavailable." }, { status: 500 });
  }
}
