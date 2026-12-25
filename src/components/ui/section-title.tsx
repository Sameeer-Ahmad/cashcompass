import type { ReactNode } from "react";

type SectionTitleProps = { action?: ReactNode; children: string };

export function SectionTitle({ action, children }: SectionTitleProps) {
  return (
    <div className="mb-5 flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-5">
      <h2 className="text-lg font-semibold">{children}</h2>
      {action && <div className="-my-2.5 shrink-0">{action}</div>}
    </div>
  );
}
