"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import {
  createLessonResourceAction,
  deleteLessonResourceAction,
  reorderLessonResourcesAction,
  updateLessonResourceAction,
  type LessonResourceForEdit,
} from "@/features/lessons/actions";
import type { lessonResourceTypeSchema } from "@/features/lessons/schema";
import { MEDIA_KIND_LIMITS } from "@/features/media/types";
import { isMediaUploadAvailable, uploadCourseMedia } from "@/features/media/upload-client";
import type { z } from "zod";

type ResourceType = z.infer<typeof lessonResourceTypeSchema>;

interface LessonResourcesEditorProps {
  courseId: string;
  lessonId: string;
  resources: LessonResourceForEdit[];
  onChanged: () => void;
}

function inferResourceType(file: File): ResourceType {
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  if (type === "application/pdf" || name.endsWith(".pdf")) return "pdf";
  if (type.startsWith("image/") || /\.(jpe?g|png|webp|gif)$/i.test(name)) return "image";
  if (
    type.includes("sheet") ||
    type.includes("excel") ||
    type === "text/csv" ||
    /\.(xlsx?|csv)$/i.test(name)
  ) {
    return "spreadsheet";
  }
  if (
    type.includes("word") ||
    type === "text/plain" ||
    /\.(docx?|txt|rtf)$/i.test(name)
  ) {
    return "document";
  }
  if (type === "application/zip" || name.endsWith(".zip")) return "download";
  return "other";
}

function titleFromFileName(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, "").trim() || fileName;
}

function resolveAttachmentType(file: File): string {
  if (file.type) return file.type;
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf")) return "application/pdf";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".gif")) return "image/gif";
  if (name.endsWith(".zip")) return "application/zip";
  if (name.endsWith(".doc")) return "application/msword";
  if (name.endsWith(".docx")) {
    return "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
  }
  if (name.endsWith(".xls")) return "application/vnd.ms-excel";
  if (name.endsWith(".xlsx")) {
    return "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet";
  }
  if (name.endsWith(".txt")) return "text/plain";
  if (name.endsWith(".csv")) return "text/csv";
  return "";
}

export function LessonResourcesEditor({
  courseId,
  lessonId,
  resources,
  onChanged,
}: LessonResourcesEditorProps) {
  const fileInputId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [uploadReady, setUploadReady] = useState<boolean | null>(null);
  const [title, setTitle] = useState("");
  const [url, setUrl] = useState("");
  const [storagePath, setStoragePath] = useState<string | null>(null);
  const [resourceType, setResourceType] = useState<ResourceType>("pdf");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");

  const limits = MEDIA_KIND_LIMITS.attachment;

  useEffect(() => {
    void isMediaUploadAvailable().then(setUploadReady);
  }, []);

  function resetAddForm() {
    setTitle("");
    setUrl("");
    setStoragePath(null);
    setResourceType("pdf");
    setAdding(false);
    setStatus(null);
    setError(null);
  }

  async function addResource() {
    if (!title.trim() || !url.trim()) return;
    setBusy(true);
    setError(null);
    setStatus(null);
    const result = await createLessonResourceAction({
      courseId,
      lessonId,
      title,
      url,
      storagePath,
      resourceType,
      isDownloadable: resourceType !== "link",
    });
    setBusy(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    resetAddForm();
    onChanged();
  }

  async function handleFileChosen(file: File) {
    setError(null);
    setStatus(`Uploading ${file.name}…`);

    const resolvedType = resolveAttachmentType(file);
    if (!resolvedType || !limits.accept.includes(resolvedType)) {
      setError(`Unsupported type: ${file.type || file.name}`);
      setStatus(null);
      return;
    }
    if (file.size > limits.maxBytes) {
      setError(`File too large (max ${Math.round(limits.maxBytes / (1024 * 1024))}MB).`);
      setStatus(null);
      return;
    }

    setUploading(true);
    try {
      const uploadFile =
        resolvedType && resolvedType !== file.type
          ? new File([file], file.name, { type: resolvedType })
          : file;
      const { publicUrl, key } = await uploadCourseMedia({
        courseId,
        kind: "attachment",
        file: uploadFile,
      });
      setUrl(publicUrl);
      setStoragePath(key);
      setResourceType(inferResourceType(file));
      if (!title.trim()) setTitle(titleFromFileName(file.name));
      setStatus("File uploaded — URL filled. Click Save resource.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed.");
      setStatus(null);
    } finally {
      setUploading(false);
    }
  }

  async function rename(resourceId: string) {
    if (!editTitle.trim()) return;
    setBusy(true);
    const result = await updateLessonResourceAction({
      courseId,
      lessonId,
      resourceId,
      title: editTitle,
    });
    setBusy(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    setEditingId(null);
    onChanged();
  }

  async function remove(resourceId: string) {
    if (!window.confirm("Remove this resource?")) return;
    setBusy(true);
    const result = await deleteLessonResourceAction({ courseId, lessonId, resourceId });
    setBusy(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    onChanged();
  }

  async function move(resourceId: string, direction: "up" | "down") {
    const ids = resources.map((r) => r.id);
    const index = ids.indexOf(resourceId);
    if (index < 0) return;
    const swap = direction === "up" ? index - 1 : index + 1;
    if (swap < 0 || swap >= ids.length) return;
    const next = [...ids];
    [next[index], next[swap]] = [next[swap], next[index]];
    setBusy(true);
    const result = await reorderLessonResourcesAction({
      courseId,
      lessonId,
      resourceIds: next,
    });
    setBusy(false);
    if (!result.success) {
      setError(result.error);
      return;
    }
    onChanged();
  }

  return (
    <section className="space-y-4 rounded-sm border border-[var(--border)] bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-semibold text-slate-900">Resources</h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Paste a URL or upload a file (fills the URL field), then save.
          </p>
        </div>
        <Button
          size="sm"
          variant="secondary"
          disabled={busy || uploading}
          onClick={() => {
            setAdding(true);
            setError(null);
            setStatus(null);
          }}
        >
          + Add resource
        </Button>
      </div>

      {error && (
        <p className="rounded-sm bg-red-50 px-3 py-2 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      {status && !error ? (
        <p className="text-xs text-slate-500" role="status">
          {status}
        </p>
      ) : null}

      {adding && (
        <div className="space-y-3 rounded-sm border border-[var(--border)] bg-slate-50 p-3">
          <div>
            <Label htmlFor="resource-title">Title</Label>
            <Input
              id="resource-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Color Grading Chart.pdf"
            />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="resource-type">Type</Label>
              <Select
                id="resource-type"
                value={resourceType}
                onChange={(e) => setResourceType(e.target.value as ResourceType)}
              >
                <option value="pdf">PDF</option>
                <option value="image">Image</option>
                <option value="document">Document</option>
                <option value="spreadsheet">Spreadsheet</option>
                <option value="link">Link</option>
                <option value="download">Download</option>
                <option value="other">Other</option>
              </Select>
            </div>
            <div>
              <Label htmlFor="resource-url">URL</Label>
              <Input
                id="resource-url"
                type="text"
                inputMode="url"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  setStoragePath(null);
                }}
                placeholder="https://… or upload a file"
              />
            </div>
          </div>

          <div className="space-y-2">
            {uploadReady === null ? (
              <p className="text-xs text-slate-400">Checking media upload…</p>
            ) : uploadReady === false ? (
              <p className="text-xs text-slate-500">
                S3 upload is not configured — paste a URL above. See docs/media-s3.md.
              </p>
            ) : (
              <>
                <input
                  ref={fileInputRef}
                  id={fileInputId}
                  type="file"
                  className="sr-only"
                  accept={[
                    ...limits.accept,
                    ".pdf",
                    ".png",
                    ".jpg",
                    ".jpeg",
                    ".webp",
                    ".gif",
                    ".zip",
                    ".doc",
                    ".docx",
                    ".xls",
                    ".xlsx",
                    ".txt",
                    ".csv",
                  ].join(",")}
                  disabled={busy || uploading}
                  onChange={(e) => {
                    // Capture File before clearing — FileList is live and empties on reset.
                    const file = e.target.files?.item(0) ?? e.target.files?.[0] ?? null;
                    e.target.value = "";
                    if (!file) {
                      setError("No file was selected.");
                      return;
                    }
                    void handleFileChosen(file);
                  }}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={busy || uploading}
                  isLoading={uploading}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="mr-1.5 h-3.5 w-3.5" />
                  Choose file
                </Button>
                <p className="text-xs text-slate-500">
                  One file at a time (PDF, images, Word, Excel, CSV, TXT, ZIP — max{" "}
                  {Math.round(limits.maxBytes / (1024 * 1024))}MB). Uploaded URL is placed in the
                  field above.
                </p>
              </>
            )}
          </div>

          <div className="flex gap-2">
            <Button
              size="sm"
              disabled={busy || uploading || !title.trim() || !url.trim()}
              onClick={() => void addResource()}
            >
              Save resource
            </Button>
            <Button size="sm" variant="ghost" disabled={busy || uploading} onClick={resetAddForm}>
              Cancel
            </Button>
          </div>
        </div>
      )}

      {resources.length === 0 && !adding ? (
        <p className="text-sm text-slate-500">No resources yet.</p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {resources.map((r, index) => (
            <li
              key={r.id}
              className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="min-w-0 flex-1">
                {editingId === r.id ? (
                  <div className="flex gap-2">
                    <Input
                      value={editTitle}
                      onChange={(e) => setEditTitle(e.target.value)}
                      aria-label="Rename resource"
                    />
                    <Button size="sm" disabled={busy} onClick={() => void rename(r.id)}>
                      Save
                    </Button>
                  </div>
                ) : (
                  <>
                    <p className="truncate text-sm font-medium text-slate-900">{r.title}</p>
                    <p className="text-xs text-slate-500">
                      {r.resourceType}
                      {r.url ? (
                        <>
                          {" · "}
                          <a
                            href={r.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-brand-700 underline"
                          >
                            Open
                          </a>
                        </>
                      ) : null}
                      {r.storagePath ? " · uploaded" : null}
                    </p>
                  </>
                )}
              </div>
              <div className="flex shrink-0 gap-1">
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy || index === 0}
                  onClick={() => void move(r.id, "up")}
                >
                  Up
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy || index === resources.length - 1}
                  onClick={() => void move(r.id, "down")}
                >
                  Down
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => {
                    setEditingId(r.id);
                    setEditTitle(r.title);
                  }}
                >
                  Rename
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={busy}
                  onClick={() => void remove(r.id)}
                >
                  Remove
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
