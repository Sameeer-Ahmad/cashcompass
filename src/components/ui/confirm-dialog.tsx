import { useId, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { closeDialog, useModal } from "@/hooks/use-modal";
import { cn } from "@/lib/cn";

type ConfirmDialogProps = {
  title: string;
  confirmLabel: string;
  cancelLabel?: string;
  isDestructive?: boolean;
  onConfirm: () => void;
  onClose: () => void;
  children: ReactNode;
};

export function ConfirmDialog({
  title,
  confirmLabel,
  cancelLabel = "Cancel",
  isDestructive = false,
  onConfirm,
  onClose,
  children,
}: ConfirmDialogProps) {
  const id = useId();
  const dialogRef = useModal(onClose);

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-border bg-card p-6 text-foreground shadow-lg backdrop:bg-black/50"
    >
      <h2 id={`${id}-title`} className="text-base font-semibold">
        {title}
      </h2>
      <div id={`${id}-text`} className="mt-2 text-muted">
        {children}
      </div>
      <div className="mt-6 grid grid-cols-2 gap-2">
        <Button
          variant="secondary"
          onClick={(event) => closeDialog(event.currentTarget)}
        >
          {cancelLabel}
        </Button>
        <Button
          onClick={(event) => {
            closeDialog(event.currentTarget);
            onConfirm();
          }}
          className={cn(
            isDestructive &&
              "bg-danger text-background enabled:hover:bg-danger/90",
          )}
        >
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
