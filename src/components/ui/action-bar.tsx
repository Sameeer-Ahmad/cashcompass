import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

type ActionBarProps = {
  children: ReactNode;
  disabled: boolean;
  label: string;
  onAction: () => void;
};

// Stays in view, next to the button that adds a transaction on a phone.
export function ActionBar({
  children,
  label,
  disabled,
  onAction,
}: ActionBarProps) {
  return (
    <div className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] z-1 flex min-h-14 items-center justify-between gap-4 rounded-2xl border border-border-strong bg-card py-1.5 pr-1.5 pl-4 text-sm tabular-nums shadow-lg max-md:mr-18 md:bottom-4 md:mx-auto md:w-full md:max-w-xl md:pl-6">
      <p aria-live="polite">{children}</p>
      <Button disabled={disabled} onClick={onAction} className="shrink-0">
        {label}
      </Button>
    </div>
  );
}
