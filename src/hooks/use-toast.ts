import { createContext, useContext } from "react";

export type Toast = {
  message: string;
  description?: string;
  tone?: "error";
  action?: { label: string; onSelect: () => void };
};

export const ToastContext = createContext<((toast: Toast) => void) | null>(
  null,
);

export function useToast() {
  const showToast = useContext(ToastContext);
  if (!showToast) throw new Error("useToast must be used inside ToastProvider");
  return showToast;
}
