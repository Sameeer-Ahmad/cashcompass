// firestore.rules checks the same limit.
export const maxNameLength = 60;

export function formatCount(count: number, noun: string) {
  return `${count} ${noun}${count === 1 ? "" : "s"}`;
}

export function getTryAgainText() {
  return navigator.onLine
    ? "Please try again in a few minutes."
    : "You're offline. Connect to the internet, then try again.";
}
