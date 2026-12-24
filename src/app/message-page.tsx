import type { ReactNode } from "react";
import { Logo } from "@/components/layout/logo";
import { PageHeader } from "@/components/layout/page-header";

type MessagePageProps = {
  title: string;
  description: string;
  children: ReactNode;
};

export function MessagePage({
  title,
  description,
  children,
}: MessagePageProps) {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-4 text-center">
      <Logo />
      <PageHeader title={title} description={description} />
      {children}
    </main>
  );
}
