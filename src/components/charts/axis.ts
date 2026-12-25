// A round number for the top line, just above the highest amount.
export function getAxisTop(highest: number) {
  const size = 10 ** Math.floor(Math.log10(highest));
  return [1, 2, 3, 4, 5, 6, 8, 10]
    .map((step) => step * size)
    .find((top) => top >= highest)!;
}
