import { createServerClient } from "@supabase/ssr";
import { NextResponse } from "next/server";
import { z } from "zod";
import { canUserAccessCourse, getCurrentUser } from "@/lib/auth/permissions";
import { getClientEnv } from "@/lib/env/client";
import { canUserManageCourse } from "@/features/courses/permissions";
import { lockedStepKeys } from "@/features/player/build-player";
import { getCoursePlayerData } from "@/features/player/queries";
import type { Database } from "@/types/database.types";

export function mobilePlayerJson<T>(body: T, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function getMobilePlayer(request: Request, courseId: string) {
  const token = /^Bearer (\S+)$/i.exec(request.headers.get("authorization") ?? "")?.[1];
  if (!token) return mobilePlayerJson({ error: "Sign in to access this course." }, 401);
  if (!z.string().uuid().safeParse(courseId).success) {
    return mobilePlayerJson({ error: "Course not found." }, 404);
  }

  const env = getClientEnv();
  const supabase = createServerClient<Database>(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      cookies: { getAll: () => [], setAll: () => {} },
    }
  );
  const user = await getCurrentUser(supabase, token);
  if (!user) return mobilePlayerJson({ error: "Sign in to access this course." }, 401);

  const bypass = await canUserManageCourse(supabase, user, courseId);
  if (!bypass && !(await canUserAccessCourse(supabase, user, courseId))) {
    return mobilePlayerJson({ error: "You do not currently have access to this course." }, 403);
  }

  const player = await getCoursePlayerData(courseId, user.id, supabase);
  if (!player) return mobilePlayerJson({ error: "Course not found." }, 404);
  const completed = new Set(player.completedKeys);
  const locked = lockedStepKeys(player.flatSteps, completed, player.progressionType === "linear", bypass);
  return { supabase, user, player, completed, locked };
}
