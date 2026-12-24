import { PageHeader } from "@/components/layout/page-header";
import { TextLink } from "@/components/ui/text-link";

function SignupPage() {
  return (
    <>
      <PageHeader
        title="Create an account"
        description="Start tracking your money."
      />
      <div className="mt-4 flex flex-wrap justify-between gap-x-4">
        <TextLink to="/login">Log in instead</TextLink>
      </div>
    </>
  );
}

export { SignupPage as Component };
