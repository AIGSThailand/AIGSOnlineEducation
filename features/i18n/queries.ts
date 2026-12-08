import { createAdminClient } from "@/lib/supabase/admin";
import { locales, type AppLocale } from "@/i18n/routing";
import type { Json } from "@/types/database.types";
import {
  deepMergeMessages,
  flattenMessages,
  isPlainObject,
  uiMessagesSettingKey,
  type FlatMessage,
  type MessageTree,
} from "./types";

async function loadFileMessages(locale: AppLocale): Promise<MessageTree> {
  const mod = await import(`../../messages/${locale}.json`);
  return (mod.default ?? mod) as MessageTree;
}

function asMessageTree(value: Json | null | undefined): MessageTree | null {
  if (!isPlainObject(value)) return null;
  return value as MessageTree;
}

/** DB overrides for a locale (may be empty). Uses service role so guests also get updates. */
export async function getUiMessageOverrides(locale: AppLocale): Promise<MessageTree> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("platform_settings")
      .select("value")
      .eq("key", uiMessagesSettingKey(locale))
      .maybeSingle<{ value: Json }>();

    if (error) {
      console.error("[getUiMessageOverrides]", locale, error.message);
      return {};
    }
    return asMessageTree(data?.value) ?? {};
  } catch (err) {
    // Missing service role in local/dev — fall back to file catalogs only.
    console.error("[getUiMessageOverrides]", err);
    return {};
  }
}

/** File defaults merged with admin overrides — used by next-intl. */
export async function getMergedUiMessages(locale: AppLocale): Promise<MessageTree> {
  const base = await loadFileMessages(locale);
  const overrides = await getUiMessageOverrides(locale);
  if (Object.keys(overrides).length === 0) return base;
  return deepMergeMessages(base, overrides);
}

/** Editor payload: file defaults + effective (merged) flat rows. */
export async function getTranslationEditorData(locale: AppLocale): Promise<{
  locale: AppLocale;
  defaults: FlatMessage[];
  effective: FlatMessage[];
  hasOverrides: boolean;
}> {
  const base = await loadFileMessages(locale);
  const overrides = await getUiMessageOverrides(locale);
  const merged =
    Object.keys(overrides).length === 0 ? base : deepMergeMessages(base, overrides);

  return {
    locale,
    defaults: flattenMessages(base),
    effective: flattenMessages(merged),
    hasOverrides: Object.keys(overrides).length > 0,
  };
}

export function listEditableLocales(): AppLocale[] {
  return [...locales];
}
