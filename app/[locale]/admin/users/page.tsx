import { AdminFilterBar } from "@/components/admin/filter-bar";
import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { Link } from "@/i18n/navigation";
import { requireAdmin } from "@/features/courses/permissions";
import { getCurrentUser } from "@/lib/auth/permissions";
import { listCoursesForInstructorAssignment, listUsersForAdmin } from "@/features/users/queries";
import { adminUserListQuerySchema } from "@/features/users/schema";
import { UserRoleSelect } from "@/components/admin/user-role-select";
import { UserAccountActions } from "@/components/admin/user-account-actions";
import { InviteUserForm } from "@/components/admin/invite-user-form";
import { InstructorCoursesEditor } from "@/components/admin/instructor-courses-editor";
import { AdminDataTable } from "@/components/admin/data-table";
import { AdminPagination } from "@/components/admin/pagination";
import { AdminEmptyState } from "@/components/admin/empty-state";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { formatDate, formatDateTime } from "@/lib/utils";
import type { UserRole } from "@/types/database.types";

interface AdminUsersPageProps {
  searchParams: {
    q?: string;
    role?: string;
    page?: string;
  };
}

function emailStatusBadges(emailConfirmedAt: string | null, bannedUntil: string | null) {
  const banned =
    bannedUntil && new Date(bannedUntil).getTime() > Date.now() ? (
      <Badge variant="danger">Banned</Badge>
    ) : null;
  const confirmed = emailConfirmedAt ? (
    <Badge variant="success">Confirmed</Badge>
  ) : (
    <Badge variant="warning">Unconfirmed</Badge>
  );
  return (
    <div className="flex flex-wrap gap-1">
      {confirmed}
      {banned}
    </div>
  );
}

export default async function AdminUsersPage({ searchParams }: AdminUsersPageProps) {
  await requireAdmin();
  const current = await getCurrentUser();

  const parsed = adminUserListQuerySchema.safeParse({
    q: searchParams.q,
    role: searchParams.role || "all",
    page: searchParams.page || "1",
  });

  const filters = parsed.success ? parsed.data : { q: undefined, role: "all" as const, page: 1 };

  const [result, allCourses] = await Promise.all([
    listUsersForAdmin({
      q: filters.q,
      role: (filters.role as UserRole | "all") || "all",
      page: filters.page ?? 1,
    }),
    listCoursesForInstructorAssignment(),
  ]);

  const roleFilter = filters.role || "all";
  const qValue = filters.q || "";

  function pageHref(page: number) {
    const params = new URLSearchParams();
    if (qValue) params.set("q", qValue);
    if (roleFilter && roleFilter !== "all") params.set("role", roleFilter);
    if (page > 1) params.set("page", String(page));
    const qs = params.toString();
    return qs ? `/admin/users?${qs}` : "/admin/users";
  }

  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Users & Roles"
        description="Invite users, manage roles, and ban accounts"
      />

      <InviteUserForm />

      <AdminFilterBar className="lg:grid-cols-4">
        <div className="md:col-span-2">
          <Label htmlFor="user-search">Search</Label>
          <Input id="user-search" name="q" defaultValue={qValue} placeholder="Email or name…" />
        </div>
        <div>
          <Label htmlFor="user-role">Role</Label>
          <Select id="user-role" name="role" defaultValue={roleFilter}>
            <option value="all">All roles</option>
            <option value="student">Student</option>
            <option value="instructor">Instructor</option>
            <option value="reception">Reception</option>
            <option value="registrar">Registrar</option>
            <option value="admin">Admin</option>
          </Select>
        </div>
        <div className="flex items-end">
          <Button type="submit" variant="secondary" className="w-full">
            Apply filters
          </Button>
        </div>
      </AdminFilterBar>

      <AdminDataTable
        title={<>Platform accounts ({result.total})</>}
        subtitle={
          <>
            Page {result.page} of {result.totalPages}
          </>
        }
        footer={
          <AdminPagination
            page={result.page}
            totalPages={result.totalPages}
            prevHref={pageHref(result.page - 1)}
            nextHref={pageHref(result.page + 1)}
            prevLabel="Previous"
            nextLabel="Next"
          />
        }
      >
        <table className="w-full text-left text-sm text-slate-700">
          <thead className="border-b border-[var(--border)] bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="px-4 py-3">User</th>
              <th className="px-4 py-3">Role</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Courses</th>
              <th className="px-4 py-3">Last sign-in</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {result.users.length > 0 ? (
              result.users.map((u) => {
                const isSelf = current?.id === u.id;
                const isBanned = !!(
                  u.bannedUntil && new Date(u.bannedUntil).getTime() > Date.now()
                );
                const canAssignCourses = u.role === "instructor" || u.role === "admin";
                return (
                  <tr key={u.id} className="align-top hover:bg-slate-50/50">
                    <td className="px-4 py-4">
                      <div className="font-semibold text-slate-900">
                        {`${u.firstName || ""} ${u.lastName || ""}`.trim() || "—"}
                        {isSelf ? (
                          <span className="ml-2 text-xs font-medium text-brand-600">You</span>
                        ) : null}
                      </div>
                      <div className="text-xs text-slate-500">{u.email}</div>
                      <div className="mt-1 text-xs text-slate-400">
                        Joined {formatDate(u.createdAt)}
                        {u.wordpressUserId != null ? ` · WP ${u.wordpressUserId}` : ""}
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <UserRoleSelect userId={u.id} email={u.email} role={u.role} isSelf={isSelf} />
                    </td>
                    <td className="px-4 py-4">
                      {emailStatusBadges(u.emailConfirmedAt, u.bannedUntil)}
                    </td>
                    <td className="px-4 py-4">
                      {canAssignCourses ? (
                        <InstructorCoursesEditor
                          userId={u.id}
                          assigned={u.instructorCourses}
                          allCourses={allCourses}
                        />
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-xs text-slate-500">
                      {u.lastSignInAt ? formatDateTime(u.lastSignInAt) : "Never"}
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex flex-col items-start gap-2">
                        {u.role === "student" ? (
                          <Link
                            href={`/admin/students/${u.id}`}
                            className="text-sm font-semibold text-brand-600 hover:text-brand-700"
                          >
                            Student record
                          </Link>
                        ) : null}
                        <UserAccountActions
                          userId={u.id}
                          emailConfirmed={!!u.emailConfirmedAt}
                          isBanned={isBanned}
                          isSelf={isSelf}
                        />
                      </div>
                    </td>
                  </tr>
                );
              })
            ) : (
              <tr>
                <td colSpan={6}>
                  <AdminEmptyState
                    title="No users match these filters."
                    action={
                      <Link href="/admin/users" className="font-semibold text-brand-700">
                        Clear filters
                      </Link>
                    }
                  />
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </AdminDataTable>
    </div>
  );
}
