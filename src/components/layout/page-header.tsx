import { useEffect, type ReactNode } from "react";

type PageHeaderProps = {
  title: string;
  // For the browser tab, when it isn't the title.
  pageName?: string;
  description?: string;
  action?: ReactNode;
};

export function PageHeader({
  title,
  pageName = title,
  description,
  action,
}: PageHeaderProps) {
  useEffect(() => {
    document.title = `${pageName} · CashCompass`;
  }, [pageName]);

  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0 flex-1 basis-60">
        <h1 className="wrap-anywhere text-2xl font-bold tracking-tight md:text-3xl">
          {title}
        </h1>
        {description && <p className="mt-1 text-muted">{description}</p>}
      </div>
      {action}
    </header>
  );
}
