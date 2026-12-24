import { cn } from "@/lib/cn";

type FormMessageProps = {
  tone?: "error" | "success";
  children: string;
};

function focusWhenShown(element: HTMLElement | null) {
  element?.focus();
}

export function FormMessage({ tone = "error", children }: FormMessageProps) {
  return (
    <p
      ref={focusWhenShown}
      role={tone === "error" ? "alert" : "status"}
      tabIndex={-1}
      className={cn(
        "rounded-lg border px-3 py-2 text-sm wrap-anywhere outline-none",
        tone === "error"
          ? "border-danger bg-danger/10 text-danger"
          : "border-success bg-success/10",
      )}
    >
      {children}
    </p>
  );
}
