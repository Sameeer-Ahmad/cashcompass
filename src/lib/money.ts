// Money is kept as whole paise, because decimals such as 0.1 + 0.2 aren't exact.
export function rupeesToPaise(text: string) {
  const rupees = text.replace(/[₹,\s]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(rupees)) return undefined;
  return Math.round(Number(rupees) * 100);
}
