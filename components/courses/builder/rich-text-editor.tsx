"use client";

import * as React from "react";
import {
  useEditor,
  useEditorState,
  EditorContent,
  type Editor,
  type JSONContent,
} from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { Table } from "@tiptap/extension-table";
import { TableRow } from "@tiptap/extension-table-row";
import { TableCell } from "@tiptap/extension-table-cell";
import { TableHeader } from "@tiptap/extension-table-header";
import {
  AlignLeft,
  Bold,
  Italic,
  Underline as UnderlineIcon,
  Heading2,
  Heading3,
  List,
  ListOrdered,
  Quote,
  Code,
  Minus,
  Link2,
  ImageIcon,
  Undo2,
  Redo2,
  Code2,
  Table2,
  Rows3,
  Columns3,
  Trash2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { stripWordPressBlockComments } from "@/lib/utils/wordpress-content";
import { formatHtmlSource } from "@/lib/utils/format-html-source";

export type RichTextChange = {
  html: string;
  json: JSONContent;
};

interface RichTextEditorProps {
  value: string;
  /** Prefer TipTap JSON when present (after first structured save). */
  jsonValue?: JSONContent | Record<string, unknown> | null;
  onChange: (change: RichTextChange) => void;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  /** When true, show a raw HTML textarea toggle for migrated LearnDash content. */
  allowHtmlSource?: boolean;
  /** Enables S3 image upload from the toolbar when configured. */
  courseId?: string;
}

function emptyDoc(): JSONContent {
  return { type: "doc", content: [{ type: "paragraph" }] };
}

export function RichTextEditor({
  value,
  jsonValue,
  onChange,
  placeholder = "Write lesson content…",
  disabled,
  className,
  allowHtmlSource = true,
  courseId,
}: RichTextEditorProps) {
  const [sourceMode, setSourceMode] = React.useState(false);
  const [sourceHtml, setSourceHtml] = React.useState(value);
  const lastEmittedHtml = React.useRef(value);

  const initialContent = React.useMemo(() => {
    if (jsonValue && typeof jsonValue === "object" && "type" in jsonValue) {
      return jsonValue as JSONContent;
    }
    return stripWordPressBlockComments(value) || "";
  }, [jsonValue, value]);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        HTMLAttributes: { rel: "noopener noreferrer", target: "_blank" },
      }),
      Image.configure({
        HTMLAttributes: { class: "rounded-sm max-w-full h-auto" },
        resize: {
          enabled: true,
          alwaysPreserveAspectRatio: true,
          minWidth: 48,
          minHeight: 48,
        },
      }),
      Table.configure({
        resizable: true,
        handleWidth: 6,
        cellMinWidth: 80,
        lastColumnResizable: true,
        allowTableNodeSelection: true,
        HTMLAttributes: { class: "lesson-table border-collapse w-full" },
      }),
      TableRow,
      TableHeader,
      TableCell,
      Placeholder.configure({ placeholder }),
    ],
    content: initialContent || emptyDoc(),
    editable: !disabled && !sourceMode,
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class:
          "rich-content tiptap-editor min-h-[280px] px-4 py-3 focus:outline-none",
      },
    },
    onUpdate: ({ editor: ed }) => {
      const html = ed.getHTML();
      const normalized = html === "<p></p>" ? "" : html;
      lastEmittedHtml.current = normalized;
      onChange({ html: normalized, json: ed.getJSON() });
    },
  });

  React.useEffect(() => {
    if (!editor || sourceMode) return;
    if (jsonValue && typeof jsonValue === "object" && "type" in jsonValue) {
      const current = JSON.stringify(editor.getJSON());
      const incoming = JSON.stringify(jsonValue);
      if (current !== incoming && lastEmittedHtml.current !== value) {
        editor.commands.setContent(jsonValue as JSONContent, { emitUpdate: false });
        lastEmittedHtml.current = editor.getHTML() === "<p></p>" ? "" : editor.getHTML();
      }
      return;
    }
    const incoming = stripWordPressBlockComments(value) || "";
    const current = editor.getHTML();
    if (incoming !== lastEmittedHtml.current && incoming !== current) {
      editor.commands.setContent(incoming || emptyDoc(), { emitUpdate: false });
      lastEmittedHtml.current = incoming;
    }
  }, [value, jsonValue, editor, sourceMode]);

  React.useEffect(() => {
    if (editor) editor.setEditable(!disabled && !sourceMode);
  }, [editor, disabled, sourceMode]);

  const enterSourceMode = () => {
    if (!editor) return;
    const html = editor.getHTML();
    const raw = html === "<p></p>" ? "" : html;
    const formatted = formatHtmlSource(raw);
    setSourceHtml(formatted);
    setSourceMode(true);
  };

  const formatSource = () => {
    const formatted = formatHtmlSource(sourceHtml);
    setSourceHtml(formatted);
    onChange({
      html: formatted,
      json: editor?.getJSON() || emptyDoc(),
    });
  };

  const exitSourceMode = () => {
    if (!editor) return;
    const cleaned = stripWordPressBlockComments(sourceHtml);
    editor.commands.setContent(cleaned || emptyDoc(), { emitUpdate: false });
    lastEmittedHtml.current = cleaned;
    onChange({ html: cleaned, json: editor.getJSON() });
    setSourceMode(false);
  };

  return (
    <div
      className={cn(
        // min-w-0 + max-w-full keep wide tables/images inside the builder column
        "max-w-full min-w-0 overflow-x-auto rounded-sm border border-[var(--border)] bg-white focus-within:ring-2 focus-within:ring-brand-500",
        disabled && "opacity-60",
        className
      )}
    >
      {editor && (
        <Toolbar
          editor={editor}
          disabled={disabled || sourceMode}
          sourceMode={sourceMode}
          allowHtmlSource={allowHtmlSource}
          courseId={courseId}
          onToggleSource={() => (sourceMode ? exitSourceMode() : enterSourceMode())}
          onFormatSource={formatSource}
          formatDisabled={disabled || !sourceHtml.trim()}
        />
      )}

      {sourceMode ? (
        <textarea
          value={sourceHtml}
          disabled={disabled}
          onChange={(e) => {
            setSourceHtml(e.target.value);
            onChange({
              html: e.target.value,
              json: editor?.getJSON() || emptyDoc(),
            });
          }}
          className="min-h-[280px] w-full resize-y border-0 bg-slate-50 px-4 py-3 font-mono text-sm text-slate-800 focus:outline-none"
          aria-label="HTML source"
          spellCheck={false}
        />
      ) : (
        <EditorContent editor={editor} />
      )}
    </div>
  );
}

function Toolbar({
  editor,
  disabled,
  sourceMode,
  allowHtmlSource,
  courseId,
  onToggleSource,
  onFormatSource,
  formatDisabled,
}: {
  editor: Editor;
  disabled?: boolean;
  sourceMode: boolean;
  allowHtmlSource: boolean;
  courseId?: string;
  onToggleSource: () => void;
  onFormatSource: () => void;
  formatDisabled?: boolean;
}) {
  const imageInputRef = React.useRef<HTMLInputElement>(null);
  const [imageUploading, setImageUploading] = React.useState(false);
  const [imageError, setImageError] = React.useState<string | null>(null);

  const editorState = useEditorState({
    editor,
    selector: ({ editor: ed }) => ({
      canUndo: ed.can().undo(),
      canRedo: ed.can().redo(),
      isH2: ed.isActive("heading", { level: 2 }),
      isH3: ed.isActive("heading", { level: 3 }),
      isBold: ed.isActive("bold"),
      isItalic: ed.isActive("italic"),
      isUnderline: ed.isActive("underline"),
      isBullet: ed.isActive("bulletList"),
      isOrdered: ed.isActive("orderedList"),
      isQuote: ed.isActive("blockquote"),
      isCode: ed.isActive("code"),
      isLink: ed.isActive("link"),
      inTable: ed.isActive("table"),
      canAddRow: ed.can().addRowAfter(),
      canAddCol: ed.can().addColumnAfter(),
      canDeleteRow: ed.can().deleteRow(),
      canDeleteCol: ed.can().deleteColumn(),
      canDeleteTable: ed.can().deleteTable(),
    }),
  });

  const setLink = () => {
    const previous = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link URL", previous || "https://");
    if (url === null) return;
    if (url === "") {
      editor.chain().focus().extendMarkRange("link").unsetLink().run();
      return;
    }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  const addImageFromUrl = () => {
    const url = window.prompt("Image URL", "https://");
    if (!url) return;
    editor.chain().focus().setImage({ src: url }).run();
  };

  const addImage = () => {
    setImageError(null);
    if (courseId) {
      imageInputRef.current?.click();
      return;
    }
    addImageFromUrl();
  };

  const insertTable = () => {
    editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
  };

  const inTable = editorState?.inTable ?? false;

  return (
    <div className="space-y-0">
      <input
        ref={imageInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="sr-only"
        onChange={async (e) => {
          const file = e.target.files?.[0];
          e.target.value = "";
          if (!file || !courseId) return;
          setImageUploading(true);
          setImageError(null);
          try {
            const { uploadCourseMedia } = await import("@/features/media/upload-client");
            const { publicUrl } = await uploadCourseMedia({
              courseId,
              kind: "lesson-image",
              file,
            });
            editor.chain().focus().setImage({ src: publicUrl }).run();
          } catch (err) {
            setImageError(err instanceof Error ? err.message : "Image upload failed.");
            if (
              err instanceof Error &&
              err.message.toLowerCase().includes("not configured")
            ) {
              addImageFromUrl();
            }
          } finally {
            setImageUploading(false);
          }
        }}
      />
      <div
        className="flex flex-wrap items-center gap-0.5 border-b border-[var(--border)] bg-slate-50 px-2 py-1.5"
        role="toolbar"
        aria-label="Text formatting"
      >
        <ToolBtn
          label="Undo"
          disabled={disabled || !editorState?.canUndo}
          onClick={() => editor.chain().focus().undo().run()}
        >
          <Undo2 className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          label="Redo"
          disabled={disabled || !editorState?.canRedo}
          onClick={() => editor.chain().focus().redo().run()}
        >
          <Redo2 className="h-3.5 w-3.5" />
        </ToolBtn>
        <Sep />
        <ToolBtn
          label="Heading 2"
          active={editorState?.isH2}
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
        >
          <Heading2 className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          label="Heading 3"
          active={editorState?.isH3}
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
        >
          <Heading3 className="h-3.5 w-3.5" />
        </ToolBtn>
        <Sep />
        <ToolBtn
          label="Bold"
          active={editorState?.isBold}
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          label="Italic"
          active={editorState?.isItalic}
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          label="Underline"
          active={editorState?.isUnderline}
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <UnderlineIcon className="h-3.5 w-3.5" />
        </ToolBtn>
        <Sep />
        <ToolBtn
          label="Bullet list"
          active={editorState?.isBullet}
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          label="Numbered list"
          active={editorState?.isOrdered}
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          label="Blockquote"
          active={editorState?.isQuote}
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          label="Inline code"
          active={editorState?.isCode}
          disabled={disabled}
          onClick={() => editor.chain().focus().toggleCode().run()}
        >
          <Code className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          label="Horizontal rule"
          disabled={disabled}
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        >
          <Minus className="h-3.5 w-3.5" />
        </ToolBtn>
        <Sep />
        <ToolBtn label="Insert link" active={editorState?.isLink} disabled={disabled} onClick={setLink}>
          <Link2 className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          label={courseId ? "Upload image" : "Insert image URL"}
          disabled={disabled || imageUploading}
          onClick={addImage}
        >
          <ImageIcon className="h-3.5 w-3.5" />
        </ToolBtn>
        <ToolBtn
          label="Insert table"
          active={inTable}
          disabled={disabled}
          onClick={insertTable}
        >
          <Table2 className="h-3.5 w-3.5" />
        </ToolBtn>
        {inTable ? (
          <>
            <Sep />
            <ToolBtn
              label="Add row"
              disabled={disabled || !editorState?.canAddRow}
              onClick={() => editor.chain().focus().addRowAfter().run()}
            >
              <Rows3 className="h-3.5 w-3.5" />
            </ToolBtn>
            <ToolBtn
              label="Add column"
              disabled={disabled || !editorState?.canAddCol}
              onClick={() => editor.chain().focus().addColumnAfter().run()}
            >
              <Columns3 className="h-3.5 w-3.5" />
            </ToolBtn>
            <ToolBtn
              label="Delete row"
              disabled={disabled || !editorState?.canDeleteRow}
              onClick={() => editor.chain().focus().deleteRow().run()}
            >
              <span className="text-[10px] font-semibold leading-none">−R</span>
            </ToolBtn>
            <ToolBtn
              label="Delete column"
              disabled={disabled || !editorState?.canDeleteCol}
              onClick={() => editor.chain().focus().deleteColumn().run()}
            >
              <span className="text-[10px] font-semibold leading-none">−C</span>
            </ToolBtn>
            <ToolBtn
              label="Delete table"
              disabled={disabled || !editorState?.canDeleteTable}
              onClick={() => editor.chain().focus().deleteTable().run()}
            >
              <Trash2 className="h-3.5 w-3.5" />
            </ToolBtn>
          </>
        ) : null}
        {allowHtmlSource && (
          <>
            <Sep />
            <ToolBtn
              label={sourceMode ? "Visual editor" : "HTML source"}
              active={sourceMode}
              disabled={false}
              onClick={onToggleSource}
            >
              <Code2 className="h-3.5 w-3.5" />
            </ToolBtn>
            {sourceMode ? (
              <ToolBtn
                label="Format HTML"
                disabled={formatDisabled}
                onClick={onFormatSource}
              >
                <AlignLeft className="h-3.5 w-3.5" />
              </ToolBtn>
            ) : null}
          </>
        )}
      </div>
      {(imageUploading || imageError) && (
        <p
          className={cn(
            "border-b border-[var(--border)] px-3 py-1 text-xs",
            imageError ? "bg-red-50 text-red-700" : "bg-slate-50 text-slate-500"
          )}
          role={imageError ? "alert" : "status"}
        >
          {imageUploading ? "Uploading image…" : imageError}
        </p>
      )}
    </div>
  );
}

function ToolBtn({
  children,
  label,
  onClick,
  active,
  disabled,
}: {
  children: React.ReactNode;
  label: string;
  onClick: () => void;
  active?: boolean;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      className={cn(
        "rounded p-1.5 text-slate-600 hover:bg-slate-200 hover:text-slate-900 disabled:opacity-30 focus:outline-none focus:ring-2 focus:ring-brand-500",
        active && "bg-brand-50 text-brand-800"
      )}
    >
      {children}
    </button>
  );
}

function Sep() {
  return <span className="mx-1 h-4 w-px bg-slate-200" aria-hidden />;
}
