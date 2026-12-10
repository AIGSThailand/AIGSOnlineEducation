"use client";

import { Dialog } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

interface SwitchItemDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onStay: () => void;
  onDiscard: () => void;
  onSaveAndSwitch: () => void;
  isSaving?: boolean;
  error?: string;
}

export function SwitchItemDialog({
  open,
  onOpenChange,
  onStay,
  onDiscard,
  onSaveAndSwitch,
  isSaving = false,
  error,
}: SwitchItemDialogProps) {
  return (
    <Dialog
      open={open}
      onOpenChange={onOpenChange}
      title="Unsaved changes"
      description="Leaving this item will lose unsaved work unless you save first."
      footer={
        <>
          <Button type="button" variant="outline" onClick={onStay} disabled={isSaving}>
            Stay
          </Button>
          <Button type="button" variant="outline" onClick={onDiscard} disabled={isSaving}>
            Discard
          </Button>
          <Button type="button" onClick={onSaveAndSwitch} isLoading={isSaving}>
            Save and switch
          </Button>
        </>
      }
    >
      {error ? (
        <p className="text-sm text-red-600" role="alert">
          {error}
        </p>
      ) : (
        <p className="text-sm text-slate-600">
          Save your changes, discard them, or stay on this item.
        </p>
      )}
    </Dialog>
  );
}
