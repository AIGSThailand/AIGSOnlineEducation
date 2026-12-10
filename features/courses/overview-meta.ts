/**
 * Helpers for the public course overview pattern (level, outcomes, study time, preview).
 */

export function formatStudyTimeMinutes(
  mins: number | null | undefined
): { hours?: number; minutes?: number } | null {
  if (mins == null || !Number.isFinite(mins) || mins <= 0) return null;
  const total = Math.floor(mins);
  if (total < 60) return { minutes: total };
  return { hours: Math.ceil(total / 60) };
}

export function resolveStudyTimeMinutes(
  courseStudyTime: number | null | undefined,
  lessonDurations: Array<number | null | undefined>
): number | null {
  if (courseStudyTime != null && Number.isFinite(courseStudyTime) && courseStudyTime > 0) {
    return Math.floor(courseStudyTime);
  }
  let sum = 0;
  for (const d of lessonDurations) {
    if (d != null && Number.isFinite(d) && d > 0) sum += d;
  }
  return sum > 0 ? sum : null;
}

type SyllabusModule = {
  lessons: Array<{ id: string; title: string }>;
};

export function firstPreviewLessonId(
  modules: SyllabusModule[],
  previewIds: Set<string>
): { id: string; title: string } | null {
  if (previewIds.size === 0) return null;
  for (const mod of modules) {
    for (const lesson of mod.lessons) {
      if (previewIds.has(lesson.id)) {
        return { id: lesson.id, title: lesson.title };
      }
    }
  }
  // Fallback: first preview id when not found in syllabus scan (RPC order).
  const fallbackId = previewIds.values().next().value as string | undefined;
  if (!fallbackId) return null;
  return { id: fallbackId, title: "" };
}

function stripHtml(html: string): string {
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function isOutcomesHeading(text: string): boolean {
  const t = text.toLowerCase();
  return (
    t.includes("what you'll learn") ||
    t.includes("what you’ll learn") ||
    t.includes("what you will learn") ||
    /what you\b/.test(t)
  );
}

/** Interim option C: parse outcomes from a description heading + list. */
export function parseOutcomesFromDescription(html: string | null | undefined): string[] {
  if (!html || !html.trim()) return [];

  const h2Parts = html.split(/<\/h2>/i);
  for (let i = 0; i < h2Parts.length - 1; i++) {
    const before = h2Parts[i];
    const openIdx = before.toLowerCase().lastIndexOf("<h2");
    if (openIdx === -1) continue;
    const gt = before.indexOf(">", openIdx);
    if (gt === -1) continue;
    const heading = stripHtml(before.slice(gt + 1));
    if (!isOutcomesHeading(heading)) continue;

    const after = h2Parts[i + 1] ?? "";
    const ulMatch = after.match(/<ul\b[^>]*>([\s\S]*?)<\/ul>/i);
    if (!ulMatch) return [];

    const items: string[] = [];
    const liRe = /<li\b[^>]*>([\s\S]*?)<\/li>/gi;
    let m: RegExpExecArray | null;
    while ((m = liRe.exec(ulMatch[1])) !== null) {
      const text = stripHtml(m[1]);
      if (text) items.push(text);
    }
    return items;
  }
  return [];
}

export function resolveOutcomes(
  learningOutcomes: string[] | null | undefined,
  description: string | null | undefined
): string[] {
  const fromColumn = (learningOutcomes || []).map((s) => s.trim()).filter(Boolean);
  if (fromColumn.length > 0) return fromColumn;
  return parseOutcomesFromDescription(description);
}
