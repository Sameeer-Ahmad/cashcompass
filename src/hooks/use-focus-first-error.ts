import { useEffect, useRef } from "react";

export function useFocusFirstError(errors: object) {
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    formRef.current?.querySelector<HTMLElement>("[aria-invalid]")?.focus();
  }, [errors]);

  return formRef;
}
