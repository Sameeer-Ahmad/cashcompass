import { ArrowLeft } from "lucide-react";
import { Outlet, ScrollRestoration } from "react-router";
import { Logo } from "@/components/layout/logo";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { TextLink } from "@/components/ui/text-link";
import { useAuth } from "@/hooks/use-auth";
import { useFocusOnNavigation } from "@/hooks/use-focus-on-navigation";

export function AuthLayout() {
  const mainRef = useFocusOnNavigation();
  const { status } = useAuth();

  return (
    <div className="flex min-h-dvh flex-col">
      <div
        aria-hidden
        className="fixed inset-0 -z-1 bg-background bg-[radial-gradient(44rem_32rem_at_50%_0%,var(--color-glow),transparent)]"
      />
      <header className="flex items-center justify-between px-4 pt-3 md:px-6">
        <div>
          {status === "signedOut" && (
            <TextLink
              to="/"
              className="gap-2 font-medium text-muted hover:text-foreground hover:no-underline"
            >
              <ArrowLeft className="size-4" aria-hidden />
              Back to home
            </TextLink>
          )}
        </div>
        <ThemeToggle />
      </header>
      <main
        ref={mainRef}
        tabIndex={-1}
        className="flex flex-1 flex-col items-center justify-center gap-5 px-4 pb-3 outline-none"
      >
        <div className="grid justify-items-center gap-1">
          <Logo />
          <p className="text-xs text-muted">Know where your money goes</p>
        </div>
        <div className="w-full max-w-sm">
          <Outlet />
        </div>
      </main>
      <ScrollRestoration />
    </div>
  );
}
