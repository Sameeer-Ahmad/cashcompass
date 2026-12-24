import { PageHeader } from "@/components/layout/page-header";
import { TextLink } from "@/components/ui/text-link";

function ForgotPasswordPage() {
  return (
    <>
      <PageHeader
        title="Reset your password"
        description="Get a link to choose a new password."
      />
      <div className="mt-4 flex flex-wrap justify-between gap-x-4">
        <TextLink to="/login">Back to log in</TextLink>
      </div>
    </>
  );
}

export { ForgotPasswordPage as Component };
