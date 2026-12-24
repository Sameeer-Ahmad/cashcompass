import { signOut } from "firebase/auth";
import { Navigate, Outlet, useLocation, type Path } from "react-router";
import { LoadingPage } from "@/app/loading-page";
import { MessagePage } from "@/app/message-page";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { auth } from "@/lib/firebase";

const startPages = {
  signedOut: "/login",
  unverified: "/verify-email",
  onboarding: "/onboarding",
  ready: "/dashboard",
};

// The page someone wanted before they had to log in. It's kept in the browser's
// history and not in the address, so a link can't send them to another site.
type RedirectState = { from?: Path; fromUid?: string };

export function AuthGuard({ allow }: { allow: keyof typeof startPages }) {
  const authState = useAuth();
  const { pathname, search, hash, state } = useLocation();

  if (authState.status === "loading") return <LoadingPage />;
  if (authState.status === "error") return <AccountErrorPage />;
  if (authState.status === allow) return <Outlet />;

  const startPage = startPages[authState.status];

  if (allow === "ready") {
    const redirectState: RedirectState = {
      from: { pathname, search, hash },
      fromUid:
        authState.status === "signedOut"
          ? authState.previousUid
          : authState.user.uid,
    };
    return <Navigate to={startPage} replace state={redirectState} />;
  }

  if (authState.status === "signedOut")
    return <Navigate to={startPage} replace />;

  if (authState.status === "ready") {
    const { from, fromUid } = (state ?? {}) as RedirectState;
    const isTheirs = !fromUid || fromUid === authState.user.uid;
    return <Navigate to={from && isTheirs ? from : startPage} replace />;
  }

  return <Navigate to={startPage} replace state={state} />;
}

function AccountErrorPage() {
  return (
    <MessagePage
      title="We couldn't load your account"
      description="Check your internet connection, then try again."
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
