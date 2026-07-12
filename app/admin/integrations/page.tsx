import { requireSuperAdmin } from "@/lib/auth/rbac";
import { IntegrationsDashboard } from "@/components/admin/integrations-dashboard";

export const dynamic = "force-dynamic";

export default async function AdminIntegrationsPage() {
  await requireSuperAdmin();
  return <IntegrationsDashboard />;
}
