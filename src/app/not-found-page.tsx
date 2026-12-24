import { Logo } from "@/components/layout/logo";
import { PageHeader } from "@/components/layout/page-header";
import { TextLink } from "@/components/ui/text-link";

function NotFoundPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-6 p-4 text-center">
      <Logo />
      <PageHeader
        title="Page not found"
        description="The link may be old or mistyped."
      />
      <TextLink to="/dashboard">Go to Dashboard</TextLink>
    </main>
  );
}

export { NotFoundPage as Component };
