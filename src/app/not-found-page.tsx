import { MessagePage } from "@/app/message-page";
import { TextLink } from "@/components/ui/text-link";

function NotFoundPage() {
  return (
    <MessagePage
      title="Page not found"
      description="The link may be old or mistyped."
    >
      <TextLink to="/dashboard">Go to Dashboard</TextLink>
    </MessagePage>
  );
}

export { NotFoundPage as Component };
