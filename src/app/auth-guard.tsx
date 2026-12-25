import { Navigate, Outlet, useLocation, type Path } from "react-router";
import { AccountErrorPage } from "@/app/account-error-page";
import { LoadingPage } from "@/app/loading-page";
import { useAuth } from "@/hooks/use-auth";

const startPages = {
  signedOut: "/login",
  unverified: "/verify-email",
  onboarding: "/onboarding",
  ready: "/dashboard",
  deleting: "/settings/delete-account",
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
