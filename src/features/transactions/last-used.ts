// What the form starts with: the last payment method, and the last account for
// each payment method.
export function readLastUsed(name: string, uid: string) {
  try {
    return localStorage.getItem(`last-${name}:${uid}`);
  } catch {
    return null;
  }
}

export function saveLastUsed(name: string, uid: string, id: string | null) {
  try {
    localStorage.setItem(`last-${name}:${uid}`, id ?? "");
  } catch {
    // The browser blocks storage, so the form starts with the first one.
  }
}
