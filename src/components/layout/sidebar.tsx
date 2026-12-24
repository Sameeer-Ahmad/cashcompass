import { NavLink } from "react-router";
import { Logo } from "@/components/layout/logo";
import { navItems } from "@/components/layout/nav-items";

export function Sidebar() {
  return (
    <aside className="sticky top-0 hidden h-dvh flex-col overflow-y-auto border-r border-border bg-card px-3 md:flex">
      <div className="flex h-16 shrink-0 items-center px-3">
        <Logo />
      </div>
      <nav aria-label="Main">
        <ul className="grid gap-1 py-3">
          {navItems.map(({ to, label, icon: Icon }) => (
            <li key={to}>
              <NavLink
                to={to}
                className="group flex min-h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted hover:text-foreground aria-[current=page]:bg-border aria-[current=page]:font-semibold aria-[current=page]:text-foreground"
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
