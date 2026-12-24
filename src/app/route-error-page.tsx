import { Logo } from "@/components/layout/logo";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";

export function RouteErrorPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-4 text-center">
      <Logo />
      <PageHeader
        title="Something went wrong"
        description="This page couldn't be shown. Please try again."
      />
      <Button onClick={() => window.location.reload()}>Reload page</Button>
    </main>
  );
}
