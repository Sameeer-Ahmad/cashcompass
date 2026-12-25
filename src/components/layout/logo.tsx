import { cn } from "@/lib/cn";

// The short one shows only the mark on phones.
export function Logo({ isShort }: { isShort?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 text-xl font-extrabold">
      <svg viewBox="0 0 64 64" fill="none" className="size-8" aria-hidden>
        <circle
          cx="32"
          cy="33"
          r="24"
          strokeWidth="5.5"
          className="stroke-logo"
        />
        <path d="M32 1.5 38.5 11.5h-13Z" className="fill-gold" />
        <path
          d="M24.5 22.5h15M24.5 28h15M24.5 22.5h6.5a5.4 5.4 0 0 1 0 10.8h-6.5l10.5 11"
          strokeWidth="4.4"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-brand"
        />
      </svg>
      <span className={cn(isShort && "max-md:sr-only")}>
        Cash<span className="text-link">Compass</span>
      </span>
    </span>
  );
}
