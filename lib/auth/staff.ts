import type { UserRole } from "@/types/database.types";
import type { AuthSessionUser } from "@/types/auth.types";
import { getCurrentUser, requireAuth } from "@/lib/auth/permissions";
import { redirect } from "next/navigation";

const ORDERS_ROLES: UserRole[] = ["admin", "reception"];
const STUDENT_RECORDS_ROLES: UserRole[] = ["admin", "registrar"];
const ADMIN_PORTAL_ROLES: UserRole[] = ["admin", "reception", "registrar"];

/** Prefixes under /admin that reception may open. */
const RECEPTION_PATH_PREFIXES = ["/admin/dashboard", "/admin/orders"];

/** Prefixes under /admin that registrar may open. */
const REGISTRAR_PATH_PREFIXES = [
  "/admin/dashboard",
  "/admin/students",
  "/admin/enrollments",
];

export function canManageOrders(user: AuthSessionUser | null | undefined): boolean {
  const role = user?.profile?.role;
  return !!role && ORDERS_ROLES.includes(role);
}

export function canManageStudentRecords(user: AuthSessionUser | null | undefined): boolean {
  const role = user?.profile?.role;
  return !!role && STUDENT_RECORDS_ROLES.includes(role);
}

export function canAccessAdminPortal(user: AuthSessionUser | null | undefined): boolean {
  const role = user?.profile?.role;
  return !!role && ADMIN_PORTAL_ROLES.includes(role);
}

function pathAllowed(pathname: string, prefixes: string[]): boolean {
  return prefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

/**
 * Whether a role may access this locale-stripped pathname under /admin.
 * Admins get everything; reception/registrar are allowlisted.
 */
export function canAccessAdminPath(role: UserRole | null | undefined, pathname: string): boolean {
  if (!role) return false;
  if (role === "admin") return true;
  if (!pathname.startsWith("/admin")) return false;
  if (role === "reception") return pathAllowed(pathname, RECEPTION_PATH_PREFIXES);
  if (role === "registrar") return pathAllowed(pathname, REGISTRAR_PATH_PREFIXES);
  return false;
}

export async function requireOrdersStaff(): Promise<AuthSessionUser> {
  const user = await requireAuth();
  if (!canManageOrders(user)) {
    redirect("/login?error=unauthorized");
  }
  return user;
}

export async function requireStudentRecordsStaff(): Promise<AuthSessionUser> {
  const user = await requireAuth();
  if (!canManageStudentRecords(user)) {
    redirect("/login?error=unauthorized");
  }
  return user;
}

export async function requireAdminPortalStaff(): Promise<AuthSessionUser> {
  const user = await requireAuth();
  if (!canAccessAdminPortal(user)) {
    redirect("/login?error=unauthorized");
  }
  return user;
}

export async function getStaffCapabilities(): Promise<{
  user: AuthSessionUser | null;
  orders: boolean;
  studentRecords: boolean;
  platformAdmin: boolean;
}> {
  const user = await getCurrentUser();
  const role = user?.profile?.role;
  return {
    user,
    orders: canManageOrders(user),
    studentRecords: canManageStudentRecords(user),
    platformAdmin: role === "admin",
  };
}
