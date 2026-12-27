import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";

type ReviewBarProps = {
  children: ReactNode;
  disabled: boolean;
  onReview: () => void;
};

// Stays in view, next to the button that adds a transaction on a phone.
export function ReviewBar({ children, disabled, onReview }: ReviewBarProps) {
  return (
    <div className="sticky bottom-[calc(5rem+env(safe-area-inset-bottom))] z-1 flex min-h-14 items-center justify-between gap-4 rounded-2xl bg-hero py-1.5 pr-1.5 pl-4 text-sm text-hero-foreground tabular-nums shadow-lg max-md:mr-18 md:bottom-4 md:mx-auto md:w-full md:max-w-xl md:pl-6">
      <p aria-live="polite">{children}</p>
      <Button
        disabled={disabled}
        onClick={onReview}
        className="bg-hero-foreground text-hero enabled:hover:bg-hero-muted"
      >
        Review
      </Button>
    </div>
  );
}
