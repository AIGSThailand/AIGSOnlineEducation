import { requireAdminPortalStaff } from "@/lib/auth/staff";
import { DashboardShell } from "@/components/layout/dashboard-shell";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAdminPortalStaff();

  return <DashboardShell user={user}>{children}</DashboardShell>;
}
