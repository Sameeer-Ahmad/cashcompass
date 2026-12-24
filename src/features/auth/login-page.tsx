import { PageHeader } from "@/components/layout/page-header";
import { TextLink } from "@/components/ui/text-link";

function LoginPage() {
  return (
    <>
      <PageHeader title="Log in" description="Log in to your account." />
      <div className="mt-4 flex flex-wrap justify-between gap-x-4">
        <TextLink to="/signup">Create an account</TextLink>
        <TextLink to="/forgot-password">Forgot password?</TextLink>
      </div>
    </>
  );
}

export { LoginPage as Component };
