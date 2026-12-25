import { signOut } from "firebase/auth";
import { MessagePage } from "@/app/message-page";
import { Button } from "@/components/ui/button";
import { auth } from "@/lib/firebase";
import { getTryAgainText } from "@/lib/text";

export function AccountErrorPage() {
  return (
    <MessagePage
      title="We couldn't load your account"
      description={`Your data is safe. ${getTryAgainText()}`}
    >
      <div className="grid gap-2">
        <Button onClick={() => window.location.reload()}>Try again</Button>
        <Button variant="link" onClick={() => signOut(auth)}>
          Log out
        </Button>
      </div>
    </MessagePage>
  );
}
