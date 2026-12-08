import Link from "next/link";
import { requireAuth } from "@/lib/auth/permissions";
import { createClient } from "@/lib/supabase/server";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default async function BookmarksPage() {
  const user = await requireAuth();
  const db = await createClient();
  const { data, error } = await db
    .from("lesson_bookmarks")
    .select("course_id, lesson_id, created_at")
    .eq("student_id", user.id)
    .order("created_at", { ascending: false })
    .returns<{ course_id: string; lesson_id: string; created_at: string }[]>();

  const lessonIds = Array.from(new Set((data || []).map((row) => row.lesson_id)));
  const courseIds = Array.from(new Set((data || []).map((row) => row.course_id)));

  const [{ data: lessons }, { data: courses }] = await Promise.all([
    lessonIds.length
      ? db
          .from("lessons")
          .select("id,title")
          .in("id", lessonIds)
          .returns<{ id: string; title: string }[]>()
      : Promise.resolve({ data: [] as { id: string; title: string }[] }),
    courseIds.length
      ? db
          .from("courses")
          .select("id,title")
          .in("id", courseIds)
          .returns<{ id: string; title: string }[]>()
      : Promise.resolve({ data: [] as { id: string; title: string }[] }),
  ]);

  const lessonTitles = new Map((lessons || []).map((lesson) => [lesson.id, lesson.title]));
  const courseTitles = new Map((courses || []).map((course) => [course.id, course.title]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Saved lessons</h1>
        <p className="text-sm text-slate-500">
          Jump back into lessons you bookmarked. Course access is still required.
        </p>
      </div>

      {error ? (
        <p className="rounded-sm bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          Saved lessons are unavailable. Please try again later.
        </p>
      ) : !data?.length ? (
        <Card className="py-10 text-center">
          <CardContent className="space-y-4">
            <p className="text-sm text-slate-600">
              No bookmarks yet. Open a lesson and use Save in the learning tools to pin it here.
            </p>
            <Link href="/student/courses">
              <Button variant="outline">Go to my courses</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <ul className="space-y-3">
          {data.map((row) => (
            <li key={`${row.course_id}:${row.lesson_id}`}>
              <Link
                className="block rounded-sm border border-[var(--border)] bg-white p-4 hover:border-[var(--border-strong)]"
                href={`/courses/${row.course_id}/lessons/${row.lesson_id}`}
              >
                <p className="font-semibold text-slate-900">
                  {lessonTitles.get(row.lesson_id) || "Saved lesson"}
                </p>
                <p className="mt-1 text-sm text-slate-500">
                  {courseTitles.get(row.course_id) || "Course"}
                  {row.created_at
                    ? ` · Saved ${new Date(row.created_at).toLocaleDateString()}`
                    : ""}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
