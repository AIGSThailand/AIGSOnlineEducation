import Link from "next/link";
import { requireStudentRecordsStaff } from "@/lib/auth/staff";
import { listStudentsForStaff } from "@/features/students/queries";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatDate } from "@/lib/utils";

export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams?: { q?: string };
}) {
  await requireStudentRecordsStaff();
  const q = searchParams?.q?.trim() || "";
  const students = await listStudentsForStaff(q);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Students</h1>
        <p className="text-sm text-slate-500">
          Open a student record for courses, quiz attempt scores, and exam results (formal exams
          stay separate).
        </p>
      </div>

      <form className="flex flex-wrap items-end gap-3 rounded-sm border border-[var(--border)] bg-white p-4">
        <div className="min-w-[220px] flex-1">
          <Label htmlFor="student-search">Search</Label>
          <Input
            id="student-search"
            name="q"
            defaultValue={q}
            placeholder="Name or email…"
          />
        </div>
        <Button type="submit" variant="secondary">
          Search
        </Button>
      </form>

      <Card className="overflow-hidden p-0">
        <CardHeader className="border-b border-slate-100 p-4">
          <CardTitle>Students ({students.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-700">
              <thead className="border-b border-[var(--border)] bg-slate-50 text-xs font-semibold uppercase text-slate-500">
                <tr>
                  <th className="px-4 py-3">Student</th>
                  <th className="px-4 py-3">Enrollments</th>
                  <th className="px-4 py-3">Joined</th>
                  <th className="px-4 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-6 py-8 text-center text-slate-500">
                      No students found.
                    </td>
                  </tr>
                ) : (
                  students.map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3">
                        <div className="font-medium text-slate-900">{s.displayName}</div>
                        <div className="text-xs text-slate-500">{s.email}</div>
                      </td>
                      <td className="px-4 py-3">{s.enrollmentCount}</td>
                      <td className="px-4 py-3 text-slate-500">{formatDate(s.createdAt)}</td>
                      <td className="px-4 py-3 text-right">
                        <Link
                          href={`/admin/students/${s.id}`}
                          className="text-sm font-semibold text-brand-600 hover:text-brand-700"
                        >
                          Open record
                        </Link>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
