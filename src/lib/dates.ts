// Dates are kept as "2026-12-25" and months as "2026-12", so they never shift
// with the time zone.

const indiaOffsetInMs = 5.5 * 60 * 60 * 1000;

export function getToday() {
  return new Date(Date.now() + indiaOffsetInMs).toISOString().slice(0, 10);
}

export function isDate(text: string) {
  if (!/^20\d\d-\d\d-\d\d$/.test(text)) return false;
  const date = new Date(text);
  // 31 February becomes a day in March, so it isn't the same date any more.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

export function isMonth(text: string) {
  return /^20\d{2}-(0[1-9]|1[0-2])$/.test(text);
}

export function getMonth(date: string) {
  return date.slice(0, 7);
}

export function getDayOfMonth(date: string) {
  return Number(date.slice(8));
}

export function addDays(date: string, days: number) {
  const time = new Date(date);
  time.setUTCDate(time.getUTCDate() + days);
  return time.toISOString().slice(0, 10);
}

export function addMonths(month: string, months: number) {
  const time = new Date(month);
  time.setUTCMonth(time.getUTCMonth() + months);
  return time.toISOString().slice(0, 7);
}

export function getFirstDay(month: string) {
  return `${month}-01`;
}

export function getLastDay(month: string) {
  return addDays(getFirstDay(addMonths(month, 1)), -1);
}

// 0 is Sunday.
export function getWeekday(date: string) {
  return new Date(date).getUTCDay();
}

export function isWeekend(date: string) {
  return [0, 6].includes(getWeekday(date));
}

export function getFirstWorkingDay(month: string) {
  let date = getFirstDay(month);
  while (isWeekend(date)) date = addDays(date, 1);
  return date;
}

export function getLastWorkingDay(month: string) {
  let date = getLastDay(month);
  while (isWeekend(date)) date = addDays(date, -1);
  return date;
}

export type WeekStart = "monday" | "sunday";

export function getWeekEnd(date: string, weekStart: WeekStart) {
  const lastWeekday = weekStart === "monday" ? 0 : 6;
  return addDays(date, (lastWeekday - getWeekday(date) + 7) % 7);
}

export function getWeekdayName(weekday: number) {
  const names =
    "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" ");
  return names[weekday];
}

// Day 31 becomes the last day of a shorter month.
export function getDayInMonth(month: string, day: number) {
  const date = `${month}-${String(day).padStart(2, "0")}`;
  const lastDay = getLastDay(month);
  return date < lastDay ? date : lastDay;
}

export function listMonths(from: string, to: string) {
  const months = [];
  for (let month = from; month <= to; month = addMonths(month, 1))
    months.push(month);
  return months;
}

export function countDays(from: string, to: string) {
  const dayInMs = 24 * 60 * 60 * 1000;
  return (Date.parse(to) - Date.parse(from)) / dayInMs + 1;
}

function createFormatter(options: Intl.DateTimeFormatOptions) {
  const format = new Intl.DateTimeFormat("en-IN", {
    timeZone: "UTC",
    ...options,
  });
  return (dateOrMonth: string) => format.format(new Date(dateOrMonth));
}

export const formatDate = createFormatter({
  day: "numeric",
  month: "short",
  year: "numeric",
});
export const formatShortDate = createFormatter({
  day: "numeric",
  month: "short",
});
export const formatMonth = createFormatter({ month: "long", year: "numeric" });
export const formatMonthName = createFormatter({ month: "long" });
export const formatShortMonth = createFormatter({ month: "short" });

const formatWeekday = createFormatter({ weekday: "short" });

export function formatDay(date: string, today: string) {
  if (date === today) return "Today";
  if (date === addDays(today, -1)) return "Yesterday";
  const isThisYear = date.slice(0, 4) === today.slice(0, 4);
  return `${formatWeekday(date)}, ${isThisYear ? formatShortDate(date) : formatDate(date)}`;
}
