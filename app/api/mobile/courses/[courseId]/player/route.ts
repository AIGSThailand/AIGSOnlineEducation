import { getMobilePlayer, mobilePlayerJson as json } from "@/features/player/mobile-player";
import type { MobileCourseOutline } from "@/types/mobile-course-outline";

export async function GET(request: Request, { params }: { params: { courseId: string } }) {
  try {
    const context = await getMobilePlayer(request, params.courseId);
    if (context instanceof Response) return context;
    const { player, completed, locked } = context;
    return json<MobileCourseOutline>({
      title: player.courseTitle,
      completedCount: completed.size,
      stepCount: player.flatSteps.length,
      sections: player.sections
        .filter((section) => section.items.length > 0)
        .map((section) => ({
          id: section.id,
          title: section.title,
          data: section.items
            .flatMap((item) => [item, ...item.children])
            .map((step) => ({
              key: step.key,
              kind: step.kind,
              contentId: step.contentId,
              title: step.title,
              href: step.href,
              nested: step.nested,
              completed: completed.has(step.key),
              locked: locked.has(step.key),
            })),
        })),
    });
  } catch {
    return json({ error: "The course outline could not be loaded. Try again." }, 500);
  }
}
