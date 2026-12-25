import { useToast } from "@/hooks/use-toast";

// The page changes straight away and Firestore saves in the background. If that
// fails, Firestore puts the old values back.
export function useSave() {
  const showToast = useToast();

  return (change: Promise<unknown>, errorMessage: string) => {
    change.catch(() =>
      showToast({
        tone: "error",
        message: errorMessage,
        description: "Your change was undone. Please try again.",
      }),
    );
  };
}
