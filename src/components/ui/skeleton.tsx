import { cn } from "@/lib/cn";

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "rounded-2xl bg-border motion-safe:animate-pulse",
        className,
      )}
    />
  );
}
