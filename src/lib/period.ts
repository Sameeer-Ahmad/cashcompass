import {
  addDays,
  addMonths,
  countDays,
  formatDate,
  formatMonth,
  getDayInMonth,
  getDayOfMonth,
  getFirstDay,
  getLastDay,
  getMonth,
  listMonths,
} from "@/lib/dates";
import type { Transaction } from "@/lib/transactions";

// Whole months include what counts in those months, such as a salary paid a few
// days early. Picked dates go by the day the money moved.
export type Period = { from: string; to: string; byMonth: boolean };

export type PeriodId = keyof ReturnType<typeof getMonthPeriods> | "custom";

export function getMonthsPeriod(firstMonth: string, months: number): Period {
  return {
    from: getFirstDay(firstMonth),
    to: getLastDay(addMonths(firstMonth, months - 1)),
    byMonth: true,
  };
}

// The financial year starts in April.
export function getYearStart(month: string) {
  const year = Number(month.slice(0, 4));
  return `${month.slice(5) >= "04" ? year : year - 1}-04`;
}

export function getMonthPeriods(month: string) {
  const yearStart = getYearStart(month);
  return {
    month: getMonthsPeriod(month, 1),
    last3: getMonthsPeriod(addMonths(month, -2), 3),
    last6: getMonthsPeriod(addMonths(month, -5), 6),
    last9: getMonthsPeriod(addMonths(month, -8), 9),
    q1: getMonthsPeriod(yearStart, 3),
    q2: getMonthsPeriod(addMonths(yearStart, 3), 3),
    q3: getMonthsPeriod(addMonths(yearStart, 6), 3),
    q4: getMonthsPeriod(addMonths(yearStart, 9), 3),
    year: getMonthsPeriod(yearStart, 12),
  };
}

export function getYearLabel(month: string) {
  const year = Number(getYearStart(month).slice(0, 4));
  return `FY ${year}-${String(year + 1).slice(2)}`;
}

export function getPeriodLabel({ from, to, byMonth }: Period) {
  const [first, last] = byMonth
    ? [formatMonth(from), formatMonth(to)]
    : [formatDate(from), formatDate(to)];
  return first === last ? first : `${first} to ${last}`;
}

export function getPeriodMonths({ from, to }: Period) {
  return listMonths(getMonth(from), getMonth(to));
}

export function getPreviousPeriod(period: Period): Period {
  if (period.byMonth) {
    const months = getPeriodMonths(period).length;
    return getMonthsPeriod(addMonths(getMonth(period.from), -months), months);
  }
  const days = countDays(period.from, period.to);
  return {
    from: addDays(period.from, -days),
    to: addDays(period.from, -1),
    byMonth: false,
  };
}

export function getYearBefore({ from, to, byMonth }: Period): Period {
  if (byMonth)
    return getMonthsPeriod(
      addMonths(getMonth(from), -12),
      listMonths(getMonth(from), getMonth(to)).length,
    );
  const move = (date: string) =>
    getDayInMonth(addMonths(getMonth(date), -12), getDayOfMonth(date));
  return { from: move(from), to: move(to), byMonth };
}

// A period that is still running is compared up to the same day, to be fair.
export function getComparedUntil(
  period: Period,
  earlier: Period,
  today: string,
) {
  if (today < period.from || today >= period.to) return undefined;
  if (!period.byMonth)
    return addDays(earlier.from, countDays(period.from, today) - 1);

  const monthsIn =
    listMonths(getMonth(period.from), getMonth(today)).length - 1;
  return getDayInMonth(
    addMonths(getMonth(earlier.from), monthsIn),
    getDayOfMonth(today),
  );
}

export function getMonthRange(period: Period) {
  const lastMonth = getMonth(period.to);
  return {
    from: getMonth(period.from),
    // A salary paid in the last days can count in the month after.
    to: period.byMonth ? lastMonth : addMonths(lastMonth, 1),
  };
}

export function isInPeriod({ date }: Transaction, period: Period) {
  return period.byMonth || (date >= period.from && date <= period.to);
}

export function filterByPeriod(transactions: Transaction[], period: Period) {
  const { from, to } = getMonthRange(period);
  return transactions.filter(
    (transaction) =>
      transaction.month >= from &&
      transaction.month <= to &&
      isInPeriod(transaction, period),
  );
}
