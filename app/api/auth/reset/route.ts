import { NextResponse } from "next/server";
import { firstValidationError, resetPasswordSchema } from "@/lib/auth/validation";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  try {
    const body = resetPasswordSchema.safeParse(await request.json());
    if (!body.success) {
      return NextResponse.json({ error: firstValidationError(body.error) }, { status: 400 });
    }

    const supabase = await createClient();
    const { data: userData } = await supabase.auth.getUser();
    if (!userData.user) return NextResponse.json({ error: "This reset link is invalid or has expired." }, { status: 401 });

    const { error } = await supabase.auth.updateUser({ password: body.data.password });
    if (error) return NextResponse.json({ error: "Unable to update this password." }, { status: 400 });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Unable to reset password right now." }, { status: 500 });
  }
}
