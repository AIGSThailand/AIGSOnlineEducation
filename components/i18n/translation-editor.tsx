"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "@/i18n/navigation";
import { resetUiMessagesAction, saveUiMessagesAction } from "@/features/i18n/actions";
import type { FlatMessage } from "@/features/i18n/types";
import type { AppLocale } from "@/i18n/routing";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { cn } from "@/lib/utils";

const LOCALE_LABELS: Record<AppLocale, string> = {
  en: "English",
  th: "ไทย (Thai)",
  zh: "中文 (Chinese)",
};

export function TranslationEditor({
  locale,
  locales,
  rows: initialRows,
  hasOverrides,
}: {
  locale: AppLocale;
  locales: AppLocale[];
  rows: FlatMessage[];
  hasOverrides: boolean;
}) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [filter, setFilter] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (row) => row.path.toLowerCase().includes(q) || row.value.toLowerCase().includes(q)
    );
  }, [rows, filter]);

  function switchLocale(next: AppLocale) {
    router.push(`/admin/settings/translations?locale=${next}`);
  }

  function updateRow(path: string, value: string) {
    setRows((prev) => prev.map((row) => (row.path === path ? { ...row, value } : row)));
  }

  function handleSave() {
    setMessage(null);
    setError(null);
    startTransition(async () => {
      const result = await saveUiMessagesAction({ locale, rows });
      if (!result.success) {
        setError(result.error || "Save failed.");
        return;
      }
      setMessage(result.data?.message || "Saved.");
      router.refresh();
    });
  }

  function handleReset() {
    if (
      !window.confirm(
        `Reset ${LOCALE_LABELS[locale]} to the repo JSON file defaults? Saved overrides will be removed.`
      )
    ) {
      return;
    }
    setMessage(null);
    setError(null);
    startTransition(async () => {
      const result = await resetUiMessagesAction(locale);
      if (!result.success) {
        setError(result.error || "Reset failed.");
        return;
      }
      setMessage(result.data?.message || "Reset.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {locales.map((code) => (
          <button
            key={code}
            type="button"
            onClick={() => switchLocale(code)}
            className={cn(
              "min-h-11 rounded-sm border px-4 text-sm font-bold",
              code === locale
                ? "border-[var(--brand-chrome)] bg-[var(--brand-chrome)] text-white"
                : "border-[var(--border)] bg-white text-[var(--text-secondary)] hover:bg-[var(--surface-muted)]"
            )}
          >
            {LOCALE_LABELS[code]}
          </button>
        ))}
      </div>

      {hasOverrides ? (
        <p className="text-sm text-amber-800">
          This locale has admin overrides stored in the database (they win over{" "}
          <code className="text-xs">messages/{locale}.json</code>).
        </p>
      ) : (
        <p className="text-sm text-slate-500">
          Showing file defaults from <code className="text-xs">messages/{locale}.json</code>. Saving
          writes overrides to platform settings so changes work in production.
        </p>
      )}

      {error ? (
        <Alert variant="error" title="Error">
          {error}
        </Alert>
      ) : null}
      {message ? (
        <Alert variant="success" title="Saved">
          {message}
        </Alert>
      ) : null}

      <div className="flex flex-wrap items-center gap-3">
        <Input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter by key or text…"
          className="max-w-sm"
          aria-label="Filter translations"
        />
        <Button type="button" onClick={handleSave} isLoading={pending}>
          Save {LOCALE_LABELS[locale]}
        </Button>
        <Button type="button" variant="outline" onClick={handleReset} disabled={pending}>
          Reset to file defaults
        </Button>
        <span className="text-xs text-slate-500">
          {filtered.length} / {rows.length} keys
        </span>
      </div>

      <div className="overflow-hidden rounded-sm border border-[var(--border)] bg-white">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-[var(--border)] bg-[var(--surface-muted)] text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">
            <tr>
              <th className="px-4 py-3 w-[40%]">Key</th>
              <th className="px-4 py-3">Text</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((row) => (
              <tr key={row.path} className="border-b border-[var(--border)] last:border-0">
                <td className="align-top px-4 py-3 font-mono text-xs text-slate-600">{row.path}</td>
                <td className="px-4 py-2">
                  <textarea
                    value={row.value}
                    onChange={(e) => updateRow(row.path, e.target.value)}
                    rows={row.value.length > 80 ? 3 : 1}
                    className="w-full resize-y rounded-sm border border-[var(--border)] bg-white px-3 py-2 text-sm text-slate-900 outline-none focus-visible:ring-2 focus-visible:ring-brand-300"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
