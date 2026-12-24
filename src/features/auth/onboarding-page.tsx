import { PageHeader } from "@/components/layout/page-header";
import { TextLink } from "@/components/ui/text-link";

function OnboardingPage() {
  return (
    <>
      <PageHeader
        title="Set up CashCompass"
        description="A few quick questions before you start."
      />
      <div className="mt-4 flex flex-wrap justify-between gap-x-4">
        <TextLink to="/dashboard">Go to Dashboard</TextLink>
      </div>
    </>
  );
}

export { OnboardingPage as Component };
