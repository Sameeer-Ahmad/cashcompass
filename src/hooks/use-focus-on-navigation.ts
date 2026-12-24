import { useEffect, useRef } from "react";
import { useLocation } from "react-router";

// Screen readers don't notice page changes on their own, so focus the new page.
export function useFocusOnNavigation() {
  const { pathname } = useLocation();
  const previousPathname = useRef(pathname);
  const pageRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (previousPathname.current === pathname) return;
    previousPathname.current = pathname;
    pageRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  return pageRef;
}
