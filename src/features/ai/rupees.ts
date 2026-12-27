// Gemini gets rounded amounts, so a cup of tea doesn't make its answer old.
export function toRoundRupees(paise: number) {
  return Math.round(paise / 10_000) * 100;
}
