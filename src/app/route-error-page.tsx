import { MessagePage } from "@/app/message-page";
import { Button } from "@/components/ui/button";

export function RouteErrorPage() {
  return (
    <MessagePage
      title="Something went wrong"
      description="This page couldn't be shown. Please try again."
    >
      <Button onClick={() => window.location.reload()}>Reload page</Button>
    </MessagePage>
  );
}
