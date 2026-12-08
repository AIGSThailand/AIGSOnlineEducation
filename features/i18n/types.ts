import type { AppLocale } from "@/i18n/routing";

export type MessageTree = Record<string, unknown>;

export type FlatMessage = {
  path: string;
  value: string;
};

export function uiMessagesSettingKey(locale: AppLocale): string {
  return `ui_messages_${locale}`;
}

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Deep-merge override onto base (objects only; strings replace). */
export function deepMergeMessages(base: MessageTree, override: MessageTree): MessageTree {
  const result: MessageTree = { ...base };
  for (const [key, value] of Object.entries(override)) {
    if (isPlainObject(value) && isPlainObject(result[key])) {
      result[key] = deepMergeMessages(result[key] as MessageTree, value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

/** Flatten nested message objects to `Namespace.key` paths. */
export function flattenMessages(tree: MessageTree, prefix = ""): FlatMessage[] {
  const rows: FlatMessage[] = [];
  for (const [key, value] of Object.entries(tree)) {
    const path = prefix ? `${prefix}.${key}` : key;
    if (typeof value === "string") {
      rows.push({ path, value });
    } else if (isPlainObject(value)) {
      rows.push(...flattenMessages(value, path));
    }
  }
  return rows.sort((a, b) => a.path.localeCompare(b.path));
}

/** Build nested tree from flat `Namespace.key` paths. */
export function unflattenMessages(rows: FlatMessage[]): MessageTree {
  const tree: MessageTree = {};
  for (const { path, value } of rows) {
    const parts = path.split(".").filter(Boolean);
    if (parts.length === 0) continue;
    let cursor: MessageTree = tree;
    for (let i = 0; i < parts.length - 1; i++) {
      const part = parts[i]!;
      const next = cursor[part];
      if (!isPlainObject(next)) {
        cursor[part] = {};
      }
      cursor = cursor[part] as MessageTree;
    }
    cursor[parts[parts.length - 1]!] = value;
  }
  return tree;
}
