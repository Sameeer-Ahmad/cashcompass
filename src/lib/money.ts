// firestore.rules checks the same limit: ₹100 crore.
const maxAmountInPaise = 100_000_000_000;

const wholeRupees = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const rupeesAndPaise = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
});

// Money is kept as whole paise, because decimals such as 0.1 + 0.2 aren't exact.
export function rupeesToPaise(text: string) {
  const rupees = text.replace(/[₹,\s]/g, "").replace(/^rs\.?/i, "");
  if (!/^(\d+\.?\d{0,2}|\.\d{1,2})$/.test(rupees)) return undefined;
  return Math.round(Number(rupees) * 100);
}

// For amounts that can be left empty. Empty or ₹0 means there is none.
export function getOptionalAmount(text: string) {
  const amount = text.trim() ? rupeesToPaise(text) : 0;
  return amount === 0 ? null : amount;
}

export function getOptionalAmountError(text: string) {
  return getOptionalAmount(text) === null ? undefined : getAmountError(text);
}

export function getAmountError(text: string) {
  if (!text.trim()) return "Enter an amount.";
  const amount = rupeesToPaise(text);
  if (amount === undefined) return "Enter an amount like 1,500 or 149.50.";
  if (amount === 0) return "Enter an amount above ₹0.";
  if (amount > maxAmountInPaise) return "Enter an amount up to ₹100 crore.";
}

// The same minus sign as in the lists, "−₹500".
function format(formatter: Intl.NumberFormat, paise: number) {
  return formatter.format(paise / 100).replace("-", "−");
}

export function formatRupees(paise: number) {
  return format(wholeRupees, paise);
}

export function formatExactRupees(paise: number) {
  return format(paise % 100 === 0 ? wholeRupees : rupeesAndPaise, paise);
}

export const hiddenAmount = "₹ •••••";

// Short enough for the side of a chart, such as ₹50K or ₹1.5L.
export function formatShortRupees(paise: number): string {
  if (paise < 0) return `−${formatShortRupees(-paise)}`;
  const rupees = paise / 100;
  const units = [
    [10_000_000, "Cr"],
    [100_000, "L"],
    [1000, "K"],
  ] as const;
  const [size, unit] = units.find(([size]) => rupees >= size) ?? [1, ""];
  return `₹${Number((rupees / size).toFixed(1))}${unit}`;
}

export function formatChange(now: number, before: number) {
  if (before === 0) return now === 0 ? "Same" : "New";
  // More came back than was spent, so there's no sensible percentage.
  if (before < 0 || now < 0) return "–";
  if (now >= before * 10) return "Much more";
  const percent = formatPercent(Math.abs(now - before), before);
  if (percent === "0%") return "Same";
  return `${percent} ${now > before ? "more" : "less"}`;
}

export function formatPercent(part: number, whole: number) {
  return `${whole ? Math.round((part / whole) * 100) : 0}%`;
}

// "150000" becomes "1,50,000". Text that isn't a number stays as it is.
export function addCommas(text: string) {
  const match = /^(\D*)(\d+)(\.\d*)?$/.exec(text.replaceAll(",", ""));
  if (!match) return text;
  const [, prefix, rupees, paise = ""] = match;
  return prefix + rupees.replace(/\B(?=(\d{2})*\d{3}$)/g, ",") + paise;
}

export function paiseToText(paise: number) {
  return addCommas((paise / 100).toFixed(paise % 100 === 0 ? 0 : 2));
}
