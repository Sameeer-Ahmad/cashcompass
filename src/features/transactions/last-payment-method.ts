function getKey(uid: string) {
  return `last-payment-method:${uid}`;
}

export function readLastPaymentMethod(uid: string) {
  try {
    return localStorage.getItem(getKey(uid));
  } catch {
    return null;
  }
}

export function saveLastPaymentMethod(uid: string, id: string) {
  try {
    localStorage.setItem(getKey(uid), id);
  } catch {
    // The browser blocks storage, so the form starts with the first one.
  }
}
