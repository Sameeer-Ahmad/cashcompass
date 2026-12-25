import { useToast } from "@/hooks/use-toast";

// Unsaved changes are lost when the tab closes, so the browser asks first.
let unsavedCount = 0;
window.addEventListener("beforeunload", (event) => {
  if (unsavedCount > 0) event.preventDefault();
});

// The page changes straight away and Firestore saves in the background. If that
// fails, Firestore puts the old values back.
export function useSave() {
  const showToast = useToast();

  return (change: Promise<unknown>, errorMessage: string) => {
    unsavedCount++;
    change
      .catch(() =>
        showToast({
          tone: "error",
          message: errorMessage,
          description: "Your change was undone. Please try again.",
        }),
      )
      .finally(() => unsavedCount--);
  };
}
