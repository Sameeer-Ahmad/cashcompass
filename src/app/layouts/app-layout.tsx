import { Plus } from "lucide-react";
import { Link, Outlet, ScrollRestoration } from "react-router";
import { Logo } from "@/components/layout/logo";
import { Sidebar } from "@/components/layout/sidebar";
import { TabBar } from "@/components/layout/tab-bar";
import { ThemeMenu } from "@/components/layout/theme-menu";
import { AccountMenu } from "@/features/auth/account-menu";
import { useFocusOnNavigation } from "@/hooks/use-focus-on-navigation";

export function AppLayout() {
  const mainRef = useFocusOnNavigation();

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[15rem_1fr]">
      <a
        href="#main"
        className="sr-only z-20 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-on-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="min-w-0">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border bg-background px-4 md:justify-end md:px-8">
          <div className="flex md:hidden">
            <Logo />
          </div>
          <div className="flex items-center">
            <ThemeMenu />
            <AccountMenu />
          </div>
        </header>
        <main
          id="main"
          ref={mainRef}
          tabIndex={-1}
          className="mx-auto grid max-w-5xl gap-6 px-4 pt-6 pb-[calc(10rem+env(safe-area-inset-bottom))] outline-none md:px-8 md:pb-8"
        >
          <Outlet />
          <Link
            to="/transactions"
            aria-label="Add transaction"
            className="fixed right-[calc(1rem+env(safe-area-inset-right))] bottom-[calc(5rem+env(safe-area-inset-bottom))] flex size-14 items-center justify-center rounded-xl bg-primary text-on-primary shadow-md md:hidden"
          >
            <Plus className="size-6" aria-hidden />
          </Link>
        </main>
      </div>
      <TabBar />
      <ScrollRestoration />
    </div>
  );
}
