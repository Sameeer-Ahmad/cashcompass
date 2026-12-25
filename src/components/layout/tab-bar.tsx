import { Ellipsis } from "lucide-react";
import { NavLink, useLocation } from "react-router";
import { navItems } from "@/components/layout/nav-items";
import { Menu } from "@/components/ui/menu";
import { useMonth } from "@/hooks/use-month";
import { cn } from "@/lib/cn";

const tabs = navItems.filter((item) => item.inTabBar);
const moreItems = navItems.filter((item) => !item.inTabBar);

const tabClass =
  "flex h-16 flex-auto flex-col items-center justify-center gap-1 text-xs font-medium text-muted -outline-offset-2 aria-[current=page]:font-semibold aria-[current=page]:text-link";

export function TabBar() {
  const { pathname } = useLocation();
  const { monthSearch } = useMonth();
  const isMoreActive = moreItems.some(({ to }) => pathname.startsWith(to));

  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 border-t border-border bg-card pr-[env(safe-area-inset-right)] pb-[env(safe-area-inset-bottom)] pl-[env(safe-area-inset-left)] md:hidden"
    >
      <ul className="flex px-2">
        {tabs.map(({ to, label, icon: Icon }) => (
          <li key={to} className="flex flex-auto">
            <NavLink to={to + monthSearch} className={tabClass}>
              <Icon className="size-5" aria-hidden />
              {label}
            </NavLink>
          </li>
        ))}
        <li className="flex flex-auto">
          <Menu
            label="More"
            trigger={
              <>
                <Ellipsis className="size-5" aria-hidden />
                More
              </>
            }
            items={moreItems.map((item) => ({
              ...item,
              to: item.to + monthSearch,
            }))}
            className={cn(
              tabClass,
              "hover:bg-transparent",
              isMoreActive && "font-semibold text-link",
            )}
          />
        </li>
      </ul>
    </nav>
  );
}
