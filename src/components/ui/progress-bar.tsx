import { cn } from "@/lib/cn";

type ProgressBarProps = {
  // 0 to 1.
  fraction: number;
  className: string;
};

// The numbers are always written next to it.
export function ProgressBar({ fraction, className }: ProgressBarProps) {
  return (
    <div aria-hidden className="h-2 overflow-hidden rounded-full bg-border">
      <div
        className={cn(
          "h-full rounded-full transition-[width] duration-700 ease-out starting:w-0!",
          className,
        )}
        style={{ width: `${Math.max(0, Math.min(1, fraction)) * 100}%` }}
      />
    </div>
  );
}
