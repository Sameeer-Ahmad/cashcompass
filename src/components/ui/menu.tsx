import type { LucideIcon } from "lucide-react";
import {
  useId,
  useRef,
  type KeyboardEvent,
  type ReactNode,
  type ToggleEvent,
} from "react";
import { NavLink } from "react-router";
import { popoverClass } from "@/components/ui/popover-class";
import { cn } from "@/lib/cn";

type MenuItem = { label: string; icon?: LucideIcon } & (
  { to: string } | { onSelect: () => void; disabled?: boolean }
);

type MenuProps = {
  label: string;
  trigger: ReactNode;
  header?: ReactNode;
  items?: MenuItem[];
  // Shown with a line between them.
  groups?: MenuItem[][];
  className?: string;
};

const itemClass =
  "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-sm font-medium -outline-offset-2 hover:bg-foreground/5 transition-colors focus-visible:bg-foreground/5 disabled:cursor-not-allowed disabled:bg-transparent disabled:opacity-50 [&_svg]:text-muted aria-[current=page]:font-bold aria-[current=page]:[&_svg]:text-link";

export function Menu({
  label,
  trigger,
  header,
  items = [],
  groups = [items],
  className,
}: MenuProps) {
  const id = useId();
  const menuRef = useRef<HTMLDivElement>(null);

  function getEnabledItems() {
    return Array.from(
      menuRef.current?.querySelectorAll<HTMLElement>(
        "[role=menuitem]:enabled, a",
      ) ?? [],
    );
  }

  function closeMenu() {
    menuRef.current?.hidePopover();
  }

  function handleToggle(event: ToggleEvent) {
    if (event.newState === "open") getEnabledItems()[0]?.focus();
  }

  function handleKeyDown(event: KeyboardEvent) {
    if (event.key === "Tab") {
      closeMenu();
      return;
    }

    const enabledItems = getEnabledItems();
    const last = enabledItems.length - 1;
    const current = enabledItems.findIndex(
      (item) => item === document.activeElement,
    );

    let next: number;
    if (event.key === "ArrowDown") next = current === last ? 0 : current + 1;
    else if (event.key === "ArrowUp") next = current <= 0 ? last : current - 1;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = last;
    else return;

    event.preventDefault();
    enabledItems[next]?.focus();
  }

  function renderItem(item: MenuItem) {
    const icon = item.icon && <item.icon className="size-5" aria-hidden />;

    if ("to" in item)
      return (
        <NavLink
          key={item.label}
          to={item.to}
          role="menuitem"
          tabIndex={-1}
          onClick={closeMenu}
          className={itemClass}
        >
          {icon}
          {item.label}
        </NavLink>
      );

    const { disabled, onSelect } = item;
    return (
      <button
        key={item.label}
        type="button"
        role="menuitem"
        tabIndex={-1}
        disabled={disabled}
        onClick={() => {
          closeMenu();
          onSelect();
        }}
        className={itemClass}
      >
        {icon}
        {item.label}
      </button>
    );
  }

  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={label}
        aria-haspopup="menu"
        className={cn(
          "inline-flex size-11 cursor-pointer items-center justify-center rounded-lg hover:bg-foreground/5",
          className,
        )}
      >
        {trigger}
      </button>
      <div
        ref={menuRef}
        id={id}
        popover="auto"
        role="menu"
        aria-label={label}
        tabIndex={-1}
        onToggle={handleToggle}
        onKeyDown={handleKeyDown}
        className={cn(
          popoverClass,
          "min-w-48 divide-y divide-border overflow-hidden",
        )}
      >
        {header}
        {groups.map((group, index) => (
          <div key={index} className="p-1">
            {group.map(renderItem)}
          </div>
        ))}
      </div>
    </>
  );
}
