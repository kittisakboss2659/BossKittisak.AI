import { requireSuperAdmin } from "@/lib/auth/rbac";
import { AISettingsDashboard } from "@/components/admin/ai-settings-dashboard";

export const dynamic = "force-dynamic";

export default async function AdminAISettingsPage() {
  await requireSuperAdmin();
  return <AISettingsDashboard />;
}
