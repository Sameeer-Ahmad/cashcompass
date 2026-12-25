import {
  addDays,
  addMonths,
  countDays,
  formatDate,
  formatMonth,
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

function getMonthsPeriod(firstMonth: string, months: number): Period {
  return {
    from: getFirstDay(firstMonth),
    to: getLastDay(addMonths(firstMonth, months - 1)),
    byMonth: true,
  };
}

// The financial year starts in April.
function getYearStart(month: string) {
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

// A period that is still running is compared up to the same day, to be fair.
export function getComparedUntil(period: Period, today: string) {
  if (today < period.from || today >= period.to) return undefined;
  if (!period.byMonth)
    return addDays(today, -countDays(period.from, period.to));

  const months = getPeriodMonths(period).length;
  const month = addMonths(getMonth(today), -months);
  const sameDay = addDays(getFirstDay(month), getDayOfMonth(today) - 1);
  const lastDay = getLastDay(month);
  return sameDay < lastDay ? sameDay : lastDay;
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
