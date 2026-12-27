import { X } from "lucide-react";
import { useId, type ComponentProps, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { closeDialog, useModal } from "@/hooks/use-modal";
import { cn } from "@/lib/cn";

type DialogProps = {
  title: string;
  onClose: () => void;
  children: ReactNode;
};

export function Dialog({ title, onClose, children }: DialogProps) {
  const titleId = useId();
  const dialogRef = useModal(onClose);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      className="mt-auto mb-0 max-h-[92dvh] w-full max-w-full flex-col rounded-t-2xl border border-border bg-card pb-[env(safe-area-inset-bottom)] text-foreground shadow-lg backdrop:bg-black/50 open:flex max-md:not-open:translate-y-full max-md:starting:open:translate-y-full md:m-auto md:max-h-[85dvh] md:max-w-lg md:rounded-2xl md:pb-0"
    >
      <header className="flex items-center justify-between border-b border-border py-2 pr-2 pl-4 md:pl-6">
        <h2 id={titleId} className="text-base font-semibold">
          {title}
        </h2>
        <button
          type="button"
          aria-label="Close"
          onClick={(event) => closeDialog(event.currentTarget)}
          className="inline-flex size-11 cursor-pointer items-center justify-center rounded-lg hover:bg-foreground/5"
        >
          <X className="size-5" aria-hidden />
        </button>
      </header>
      {children}
    </dialog>
  );
}

export function CancelButton() {
  return (
    <Button
      variant="secondary"
      onClick={(event) => closeDialog(event.currentTarget)}
    >
      Cancel
    </Button>
  );
}

// Forms in a dialog use this, so only the fields scroll and the buttons stay in view.
export function DialogForm({
  footer,
  children,
  className,
  ...props
}: ComponentProps<"form"> & { footer: ReactNode }) {
  return (
    <form
      noValidate
      className={cn("flex min-h-0 flex-1 flex-col", className)}
      {...props}
    >
      <div className="grid min-h-0 flex-1 gap-5 overflow-y-auto p-4 md:p-6">
        {children}
      </div>
      <div className="grid grid-cols-2 gap-2 border-t border-border p-4 md:px-6">
        {footer}
      </div>
    </form>
  );
}
