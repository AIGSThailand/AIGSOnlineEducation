"use client";

import * as React from "react";
import { cn } from "@/lib/utils";
import { X } from "lucide-react";

interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
  side?: "left" | "right";
  /**
   * When true (default), sheet only shows below the `lg` breakpoint (mobile drawer).
   * Set false for desktop drawers (e.g. lesson settings).
   */
  mobileOnly?: boolean;
}

export function Sheet({
  open,
  onOpenChange,
  title,
  children,
  side = "left",
  mobileOnly = true,
}: SheetProps) {
  React.useEffect(() => {
    if (open) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  if (!open) return null;

  return (
    <>
      <div
        className={cn("fixed inset-0 z-40 bg-black/40", mobileOnly && "lg:hidden")}
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />
      <aside
        className={cn(
          // Full width on narrow phones; half the viewport from `sm` up so forms stay usable.
          "fixed inset-y-0 z-50 flex w-full flex-col border-slate-200 bg-white shadow-xl sm:w-1/2",
          mobileOnly && "lg:hidden",
          side === "left" ? "left-0 border-r" : "right-0 border-l"
        )}
        role="dialog"
        aria-label={title}
      >
        <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
          <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-md p-2 text-slate-500 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-500"
            aria-label="Close panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
      </aside>
    </>
  );
}
