import { Plus } from "lucide-react";
import { Link, Outlet, ScrollRestoration, useLocation } from "react-router";
import { AmountsProvider } from "@/app/amounts-provider";
import { ToastProvider } from "@/app/toast-provider";
import { UserDataProvider } from "@/app/user-data-provider";
import { Logo } from "@/components/layout/logo";
import { MonthSwitcher } from "@/components/layout/month-switcher";
import { navItems } from "@/components/layout/nav-items";
import { Sidebar } from "@/components/layout/sidebar";
import { TabBar } from "@/components/layout/tab-bar";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { AmountsToggle } from "@/components/ui/amounts-toggle";
import { AccountMenu } from "@/features/auth/account-menu";
import { TransactionDialogProvider } from "@/features/transactions/transaction-dialog-provider";
import { useFocusOnNavigation } from "@/hooks/use-focus-on-navigation";
import { useMonth } from "@/hooks/use-month";
import { useTransactionDialog } from "@/hooks/use-transaction-dialog";

function AppLayout() {
  return (
    <ToastProvider>
      <AmountsProvider>
        <UserDataProvider>
          <TransactionDialogProvider>
            <Layout />
          </TransactionDialogProvider>
        </UserDataProvider>
      </AmountsProvider>
    </ToastProvider>
  );
}

function Layout() {
  const mainRef = useFocusOnNavigation();
  const { openNew } = useTransactionDialog();
  const { pathname } = useLocation();
  const { monthSearch } = useMonth();
  const hasMonth =
    pathname.startsWith("/accounts/") ||
    pathname.startsWith("/guide/") ||
    navItems.some((item) => item.to === pathname && item.hasMonth);

  return (
    <div className="min-h-dvh md:grid md:grid-cols-[16rem_1fr]">
      <a
        href="#main"
        className="sr-only z-20 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-on-primary focus:not-sr-only focus:fixed focus:top-2 focus:left-2"
      >
        Skip to content
      </a>
      <Sidebar />
      <div className="min-w-0">
        <header className="sticky top-0 z-10 flex h-16 items-center justify-between border-b border-border bg-background/75 px-4 backdrop-blur-lg md:px-8">
          <Link
            to={`/dashboard${monthSearch}`}
            className="flex min-h-11 items-center rounded-lg md:hidden"
          >
            <Logo isShort={hasMonth} />
          </Link>
          {hasMonth && <MonthSwitcher />}
          <div className="flex items-center md:ml-auto">
            <AmountsToggle />
            <div className="max-[24rem]:hidden">
              <ThemeToggle />
            </div>
            <AccountMenu />
          </div>
        </header>
        <main
          id="main"
          ref={mainRef}
          tabIndex={-1}
          className="mx-auto grid max-w-6xl grid-cols-1 gap-6 px-4 pt-6 pb-[calc(10rem+env(safe-area-inset-bottom))] outline-none md:px-8 md:pb-8"
        >
          <Outlet />
          <button
            type="button"
            onClick={() => openNew()}
            aria-label="Add transaction"
            className="fixed right-[calc(1rem+env(safe-area-inset-right))] bottom-[calc(5rem+env(safe-area-inset-bottom))] flex size-14 cursor-pointer items-center justify-center rounded-2xl bg-primary text-on-primary shadow-md md:hidden"
          >
            <Plus className="size-6" aria-hidden />
          </button>
        </main>
      </div>
      <TabBar />
      <ScrollRestoration />
    </div>
  );
}

export { AppLayout as Component };
