import "server-only";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createClient, getCurrentUser } from "@/lib/supabase/server";

export type Role = "user" | "premium" | "admin" | "super_admin";

export const ADMIN_ROLES: readonly Role[] = ["admin", "super_admin"];

export function isAdminRole(role: Role | null | undefined): boolean {
  return role !== null && role !== undefined && ADMIN_ROLES.includes(role);
}

export function isSuperAdminRole(role: Role | null | undefined): boolean {
  return role === "super_admin";
}

export async function getUserRole(userId: string): Promise<Role | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("profiles").select("role").eq("id", userId).single();
  if (error || !data?.role) return null;
  return data.role as Role;
}

type AuthorizedContext = { user: User; role: Role };

/** Server Component / layout guard. Redirects unauthenticated users to login and
 * non-admins to the dashboard, matching the existing `requireUser()` pattern. */
export async function requireAdmin(): Promise<AuthorizedContext> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");

  const role = await getUserRole(user.id);
  if (!isAdminRole(role)) redirect("/dashboard");

  return { user, role: role as Role };
}

/** Server Component / layout guard restricted to super_admin only. */
export async function requireSuperAdmin(): Promise<AuthorizedContext> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");

  const role = await getUserRole(user.id);
  if (!isSuperAdminRole(role)) redirect("/dashboard");

  return { user, role: role as Role };
}

type ApiGuardResult = AuthorizedContext | { error: NextResponse };

/** Route Handler guard — returns a JSON error response instead of redirecting,
 * since API consumers expect JSON, not an HTML redirect. */
export async function requireAdminApi(): Promise<ApiGuardResult> {
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };

  const role = await getUserRole(user.id);
  if (!isAdminRole(role)) return { error: NextResponse.json({ error: "Administrator access required." }, { status: 403 }) };

  return { user, role: role as Role };
}

/** Route Handler guard restricted to super_admin only. */
export async function requireSuperAdminApi(): Promise<ApiGuardResult> {
  const user = await getCurrentUser();
  if (!user) return { error: NextResponse.json({ error: "Authentication required." }, { status: 401 }) };

  const role = await getUserRole(user.id);
  if (!isSuperAdminRole(role)) return { error: NextResponse.json({ error: "Super admin access required." }, { status: 403 }) };

  return { user, role: role as Role };
}
