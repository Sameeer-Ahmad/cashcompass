import type { LucideIcon } from "lucide-react";
import {
  useId,
  useRef,
  type KeyboardEvent,
  type ReactNode,
  type ToggleEvent,
} from "react";
import { NavLink } from "react-router";
import { cn } from "@/lib/cn";

type MenuItem = { label: string; icon?: LucideIcon } & (
  { to: string } | { onSelect: () => void; disabled?: boolean }
);

type MenuProps = {
  label: string;
  trigger: ReactNode;
  items: MenuItem[];
  className?: string;
};

const itemClass =
  "flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-lg px-3 text-left text-sm font-medium -outline-offset-2 hover:bg-border focus:bg-border disabled:cursor-not-allowed disabled:bg-transparent disabled:opacity-50 aria-[current=page]:font-bold aria-[current=page]:[&_svg]:text-link";

export function Menu({ label, trigger, items, className }: MenuProps) {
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

  return (
    <>
      <button
        type="button"
        popoverTarget={id}
        aria-label={label}
        aria-haspopup="menu"
        className={cn(
          "inline-flex size-11 cursor-pointer items-center justify-center rounded-lg hover:bg-border",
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
        className="m-auto min-w-48 rounded-xl border border-border bg-card p-1 text-foreground shadow-lg supports-[position-area:bottom]:mx-0 supports-[position-area:bottom]:my-1 [position-area:bottom_span-left] [position-try-fallbacks:flip-block,flip-inline,flip-block_flip-inline]"
      >
        {items.map((item) => {
          const content = (
            <>
              {item.icon && <item.icon className="size-5" aria-hidden />}
              {item.label}
            </>
          );

          return "to" in item ? (
            <NavLink
              key={item.label}
              to={item.to}
              role="menuitem"
              tabIndex={-1}
              onClick={closeMenu}
              className={itemClass}
            >
              {content}
            </NavLink>
          ) : (
            <button
              key={item.label}
              type="button"
              role="menuitem"
              tabIndex={-1}
              disabled={item.disabled}
              onClick={() => {
                closeMenu();
                item.onSelect();
              }}
              className={itemClass}
            >
              {content}
            </button>
          );
        })}
      </div>
    </>
  );
}
