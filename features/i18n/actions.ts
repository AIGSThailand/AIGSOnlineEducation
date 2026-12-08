"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/features/courses/permissions";
import { isAppLocale, type AppLocale } from "@/i18n/routing";
import type { ActionResult } from "@/features/courses/types";
import type { Json } from "@/types/database.types";
import { unflattenMessages, uiMessagesSettingKey, type FlatMessage } from "./types";

function revalidateI18n() {
  revalidatePath("/", "layout");
  revalidatePath("/admin/settings/translations");
}

export async function saveUiMessagesAction(input: {
  locale: string;
  rows: FlatMessage[];
}): Promise<ActionResult<{ message: string }>> {
  const admin = await requireAdmin();
  if (!isAppLocale(input.locale)) {
    return { success: false, error: "Invalid locale." };
  }
  const locale = input.locale as AppLocale;

  if (!Array.isArray(input.rows) || input.rows.length === 0) {
    return { success: false, error: "No translation rows to save." };
  }

  for (const row of input.rows) {
    if (!row.path || typeof row.value !== "string") {
      return { success: false, error: "Each row needs a path and string value." };
    }
  }

  const tree = unflattenMessages(input.rows);
  const supabase = await createClient();
  const { error } = await supabase.from("platform_settings").upsert(
    {
      key: uiMessagesSettingKey(locale),
      value: tree as Json,
      updated_at: new Date().toISOString(),
      updated_by: admin.id,
    } as never,
    { onConflict: "key" }
  );

  if (error) return { success: false, error: error.message };

  revalidateI18n();
  return { success: true, data: { message: `Saved ${locale} translations.` } };
}

export async function resetUiMessagesAction(
  locale: string
): Promise<ActionResult<{ message: string }>> {
  await requireAdmin();
  if (!isAppLocale(locale)) {
    return { success: false, error: "Invalid locale." };
  }

  const supabase = await createClient();
  const { error } = await supabase
    .from("platform_settings")
    .delete()
    .eq("key", uiMessagesSettingKey(locale as AppLocale));

  if (error) return { success: false, error: error.message };

  revalidateI18n();
  return { success: true, data: { message: `Reset ${locale} to file defaults.` } };
}
