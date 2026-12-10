import { Sidebar } from "./sidebar";
import { Header } from "./header";
import {
  countPendingOrdersForAdmin,
  countUnpaidOrdersForUser,
} from "@/features/orders/queries";
import type { AuthSessionUser } from "@/types/auth.types";
import type { UserRole } from "@/types/database.types";

interface DashboardShellProps {
  user: AuthSessionUser;
  children: React.ReactNode;
}

export async function DashboardShell({ user, children }: DashboardShellProps) {
  const role = (user.profile?.role as UserRole) || "student";

  const badges: Partial<Record<string, number>> = {};
  if (role === "student") {
    const unpaid = await countUnpaidOrdersForUser(user.id);
    if (unpaid > 0) badges["/student/orders"] = unpaid;
  } else if (role === "admin" || role === "reception") {
    const pending = await countPendingOrdersForAdmin();
    if (pending > 0) badges["/admin/orders"] = pending;
  }

  return (
    <div className="public-site portal-shell flex h-dvh overflow-hidden">
      <Sidebar role={role} badges={badges} />
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden">
        <Header user={user} badges={badges} />
        <main className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-4 sm:p-6 lg:p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
