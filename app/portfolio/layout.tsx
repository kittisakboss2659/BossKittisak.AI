import { requireUser } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function PortfolioLayout({ children }: { children: React.ReactNode }) {
  await requireUser();
  return children;
}
