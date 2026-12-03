import { redirect } from "next/navigation";
import {
  getPublicCampaignSummaries,
  getPublicOrganizations,
} from "@/lib/db/ledger";
import { getCurrentUser } from "@/lib/security/auth";
import { AdminDashboard } from "@/components/admin/AdminDashboard";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/admin/login");
  }

  const [campaigns, organizations] = await Promise.all([
    getPublicCampaignSummaries(
      user.role === "SUPER_ADMIN"
        ? undefined
        : { organizationId: user.organizationId ?? "__NONE__" }
    ),
    getPublicOrganizations(),
  ]);

  return (
    <AdminDashboard
      user={user}
      initialCampaigns={campaigns}
      organizations={organizations}
    />
  );
}
