import { X } from "lucide-react";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { ToastContext, type Toast } from "@/hooks/use-toast";
import { cn } from "@/lib/cn";

type ShownToast = Toast & { id: number };

const maxToasts = 3;
const showForMs = 7000;

let nextId = 0;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ShownToast[]>([]);

  const showToast = useCallback((toast: Toast) => {
    const newToast = { ...toast, id: nextId++ };
    setToasts((toasts) => [...toasts, newToast].slice(-maxToasts));
  }, []);

  const closeToast = useCallback((id: number) => {
    setToasts((toasts) => toasts.filter((toast) => toast.id !== id));
  }, []);

  return (
    <ToastContext value={showToast}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-4 bottom-[calc(9.5rem+env(safe-area-inset-bottom))] z-20 grid justify-items-center gap-2 md:bottom-6"
      >
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onClose={closeToast} />
        ))}
      </div>
    </ToastContext>
  );
}

function ToastCard({
  toast: { id, message, description, tone, action },
  onClose,
}: {
  toast: ShownToast;
  onClose: (id: number) => void;
}) {
  const [isInUse, setIsInUse] = useState(false);

  useEffect(() => {
    if (isInUse || tone === "error") return;
    const timer = setTimeout(() => onClose(id), showForMs);
    return () => clearTimeout(timer);
  }, [id, isInUse, tone, onClose]);

  return (
    <div
      onPointerEnter={() => setIsInUse(true)}
      onPointerLeave={() => setIsInUse(false)}
      onFocus={() => setIsInUse(true)}
      onBlur={() => setIsInUse(false)}
      className={cn(
        "pointer-events-auto flex animate-rise w-full max-w-md items-center gap-2 rounded-xl border border-border-strong bg-card py-1 pr-1 pl-4 shadow-lg",
        tone === "error" && "border-danger",
      )}
    >
      <div className="min-w-0 flex-1 py-2 text-sm wrap-anywhere">
        <p className="font-semibold">{message}</p>
        {description && <p className="text-muted">{description}</p>}
      </div>
      {action && (
        <Button
          variant="link"
          onClick={() => {
            onClose(id);
            action.onSelect();
          }}
        >
          {action.label}
        </Button>
      )}
      <button
        type="button"
        aria-label="Close message"
        onClick={() => onClose(id)}
        className="inline-flex size-11 cursor-pointer items-center justify-center rounded-lg text-muted hover:bg-foreground/5"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  );
}
