import { useEffect, type RefObject } from "react";

// Boxes that come into view together rise one after another.
export function useRiseOnScroll(pageRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries
          .filter(({ isIntersecting }) => isIntersecting)
          .forEach(({ target }, index) => {
            const box = target as HTMLElement;
            box.style.animationDelay = `${index * 0.12}s`;
            box.dataset.shown = "";
            observer.unobserve(box);
          });
      },
      { rootMargin: "0px 0px -80px" },
    );

    pageRef.current
      ?.querySelectorAll(".rise-on-scroll")
      .forEach((box) => observer.observe(box));

    return () => observer.disconnect();
  }, [pageRef]);
}
