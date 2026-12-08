"use client";

import { useMemo } from "react";
import { useLessonMedia } from "@/components/player/lesson-media-context";
import { cn } from "@/lib/utils";

type Cue = {
  start: number | null;
  text: string;
  raw: string;
};

const TS_LINE =
  /^(?:\[)?(?:(\d{1,2}):)?(\d{1,2}):(\d{2})(?:\.\d+)?(?:\])?\s*[-–—:]?\s*(.*)$/;

function parseTimestamp(hours: string | undefined, minutes: string, seconds: string): number {
  const h = hours ? Number(hours) : 0;
  const m = Number(minutes);
  const s = Number(seconds);
  return h * 3600 + m * 60 + s;
}

function parseTranscript(transcript: string): Cue[] {
  return transcript
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const match = line.match(TS_LINE);
      if (!match) return { start: null, text: line, raw: line };
      const [, hours, minutes, seconds, rest] = match;
      const start = parseTimestamp(hours, minutes, seconds);
      return {
        start: Number.isFinite(start) ? start : null,
        text: (rest || "").trim() || line,
        raw: line,
      };
    });
}

function formatClock(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = Math.floor(totalSeconds % 60);
  if (h > 0) return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
  return `${m}:${String(s).padStart(2, "0")}`;
}

export function LessonTranscript({ transcript }: { transcript: string }) {
  const media = useLessonMedia();
  const cues = useMemo(() => parseTranscript(transcript), [transcript]);
  const hasTimedCues = cues.some((c) => c.start != null);
  const currentTime = media?.currentTime ?? 0;
  const seekable = Boolean(media?.seekable);

  const activeIndex = useMemo(() => {
    if (!hasTimedCues) return -1;
    let active = -1;
    for (let i = 0; i < cues.length; i += 1) {
      const start = cues[i].start;
      if (start == null) continue;
      if (start <= currentTime + 0.35) active = i;
      else break;
    }
    return active;
  }, [cues, currentTime, hasTimedCues]);

  if (!hasTimedCues) {
    return (
      <div className="whitespace-pre-wrap text-sm leading-relaxed text-[var(--text-primary)]">
        {transcript.trim()}
      </div>
    );
  }

  return (
    <div className="space-y-1">
      {seekable ? (
        <p className="mb-2 text-xs text-[var(--text-secondary)]">
          Click a timestamp to jump in the lesson video.
        </p>
      ) : (
        <p className="mb-2 text-xs text-[var(--text-secondary)]">
          Timestamps highlight while the lesson video plays (native videos only).
        </p>
      )}
      <ul className="space-y-1">
        {cues.map((cue, index) => {
          const active = index === activeIndex;
          const canSeek = seekable && cue.start != null;
          const content = (
            <>
              {cue.start != null ? (
                <span className="mt-0.5 shrink-0 font-mono text-xs font-semibold text-[var(--brand-primary)]">
                  {formatClock(cue.start)}
                </span>
              ) : null}
              <span className="min-w-0 flex-1">{cue.text}</span>
            </>
          );

          if (canSeek) {
            return (
              <li key={`${cue.raw}-${index}`}>
                <button
                  type="button"
                  onClick={() => media?.seekTo(cue.start!)}
                  className={cn(
                    "flex w-full gap-3 rounded-sm px-2 py-1.5 text-left text-sm leading-relaxed transition-colors",
                    active
                      ? "bg-brand-50 text-slate-900"
                      : "text-[var(--text-primary)] hover:bg-[var(--surface-muted)]"
                  )}
                >
                  {content}
                </button>
              </li>
            );
          }

          return (
            <li
              key={`${cue.raw}-${index}`}
              className={cn(
                "flex gap-3 rounded-sm px-2 py-1.5 text-sm leading-relaxed",
                active ? "bg-brand-50 text-slate-900" : "text-[var(--text-primary)]"
              )}
            >
              {content}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
