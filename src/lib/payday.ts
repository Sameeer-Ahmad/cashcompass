import {
  addMonths,
  getDayOfMonth,
  getFirstWorkingDay,
  getLastWorkingDay,
  getMonth,
} from "@/lib/dates";

// "start" is paid on the first working day and spent that month.
// "end" is paid on the last working day and spent the month after.
export type Payday = "start" | "end";

// From this day a salary can count in the next month. firestore.rules checks it too.
export const lateSalaryDay = 20;

export function getPayday(month: string, payday: Payday) {
  return payday === "start"
    ? getFirstWorkingDay(month)
    : getLastWorkingDay(addMonths(month, -1));
}

export function getLatestPayday(today: string, payday: Payday) {
  const month = getMonth(today);
  if (payday === "start") {
    const date = getFirstWorkingDay(month);
    return date < today ? date : today;
  }
  const date = getLastWorkingDay(month);
  return date <= today ? date : getPayday(month, "end");
}

export function getSalaryMonth(date: string, payday: Payday) {
  const month = getMonth(date);
  const isForNextMonth =
    payday === "end" && getDayOfMonth(date) >= lateSalaryDay;
  return isForNextMonth ? addMonths(month, 1) : month;
}
