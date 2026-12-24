import { useEffect, useRef } from "react";
import { useLocation } from "react-router";

// Kept outside the hook because moving between layouts remounts it.
let previousPathname: string | undefined;

// Screen readers don't notice page changes on their own, so focus the new page.
export function useFocusOnNavigation() {
  const { pathname } = useLocation();
  const pageRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (previousPathname && previousPathname !== pathname)
      pageRef.current?.focus({ preventScroll: true });
    previousPathname = pathname;
  }, [pathname]);

  return pageRef;
}
