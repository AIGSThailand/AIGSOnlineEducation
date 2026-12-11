import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export default function InstructorAssignmentsPage() {
  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Assignments & Grading"
        description="Review student submissions and post evaluations"
      />

      <Card>
        <CardHeader>
          <CardTitle>Assignment Submissions (Phase 2 Preview)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-600">
            Instructor assignment submission review and grading rubrics will be enabled in Phase 2.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
