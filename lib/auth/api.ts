import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/supabase/server";

export async function getApiUser() {
  return getCurrentUser();
}

export function unauthorized() {
  return NextResponse.json({ error: "Authentication required." }, { status: 401 });
}

export function databaseError() {
  return NextResponse.json({ error: "Unable to complete this request right now." }, { status: 500 });
}
