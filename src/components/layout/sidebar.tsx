import { Plus } from "lucide-react";
import { Link, NavLink } from "react-router";
import { Logo } from "@/components/layout/logo";
import { navItems } from "@/components/layout/nav-items";
import { Button } from "@/components/ui/button";
import { useMonth } from "@/hooks/use-month";
import { useTransactionDialog } from "@/hooks/use-transaction-dialog";

export function Sidebar() {
  const { monthSearch } = useMonth();
  const { openNew } = useTransactionDialog();

  return (
    <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-border px-3 md:flex">
      <div className="flex h-16 shrink-0 items-center px-3">
        <Link to={`/dashboard${monthSearch}`} className="rounded-lg">
          <Logo />
        </Link>
      </div>
      <Button onClick={() => openNew()} className="mt-3">
        <Plus className="size-5" aria-hidden />
        Add transaction
      </Button>
      <nav aria-label="Main" className="flex-1">
        <ul className="flex h-full flex-col gap-1 py-3">
          {navItems.map(({ to, label, icon: Icon }) => (
            <li key={to} className="last:mt-auto">
              <NavLink
                to={to + monthSearch}
                className="group flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted transition-colors hover:bg-foreground/5 hover:text-foreground aria-[current=page]:bg-primary/10 aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
              >
                <Icon
                  className="size-5 group-aria-[current=page]:text-link"
                  aria-hidden
                />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </aside>
  );
}
