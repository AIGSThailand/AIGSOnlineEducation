import { PortalPageHeader } from "@/components/layout/portal-page-header";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";

export default function InstructorQuizzesPage() {
  return (
    <div className="space-y-6">
      <PortalPageHeader
        title="Quiz Assessment Manager"
        description="Design quizzes and review question responses"
      />

      <Card>
        <CardHeader>
          <CardTitle>Quiz Engine (Phase 2 Preview)</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-slate-600">
            The interactive quiz builder and automated grading engine will be integrated in Phase 2.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
