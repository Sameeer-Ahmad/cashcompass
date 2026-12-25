import {
  addDays,
  addMonths,
  getDayInMonth,
  getDayOfMonth,
  getMonth,
} from "@/lib/dates";
import type { TransactionDetails } from "@/lib/transactions";

export const frequencies = {
  daily: "Every day",
  weekly: "Every week",
  monthly: "Every month",
  yearly: "Every year",
};

export type Frequency = keyof typeof frequencies;

type WithoutDate<Details> = Details extends unknown
  ? Omit<Details, "date" | "month">
  : never;

export type ScheduleDetails = WithoutDate<TransactionDetails> & {
  name: string;
  frequency: Frequency;
  startDate: string;
  endDate: string | null;
  // Dates before this were paused or changed, so they aren't waiting.
  activeFrom: string;
  isActive: boolean;
};

export type Schedule = ScheduleDetails & { id: string };

export type OccurrenceLink = { scheduleId: string; date: string };

// A date that is confirmed or skipped. The other dates are worked out.
export type OccurrenceRecord = OccurrenceLink & {
  id: string;
  status: "done" | "skipped";
  transactionId: string | null;
};

export type Occurrence = { schedule: Schedule; date: string };

function getOccurrenceId({ scheduleId, date }: OccurrenceLink) {
  return `${scheduleId}_${date}`;
}

// One for each schedule and date. firestore.rules never lets it be replaced, so
// two tabs can't confirm the same date.
export function getOccurrenceRecord(
  link: OccurrenceLink,
  transactionId: string | null,
) {
  const { scheduleId, date } = link;
  return {
    name: "occurrences" as const,
    id: getOccurrenceId(link),
    details: {
      scheduleId,
      date,
      status: transactionId ? "done" : "skipped",
      transactionId,
    },
  };
}

// Older dates are left alone.
export function getEarliestDate(today: string) {
  return getDayInMonth(addMonths(getMonth(today), -12), getDayOfMonth(today));
}

type Timing = Pick<ScheduleDetails, "frequency" | "startDate" | "endDate">;

// Counted from the start each time, so the 31st comes back after a short month.
function getNthDate({ frequency, startDate }: Timing, n: number) {
  if (frequency === "daily") return addDays(startDate, n);
  if (frequency === "weekly") return addDays(startDate, n * 7);
  const months = frequency === "monthly" ? n : n * 12;
  return getDayInMonth(
    addMonths(getMonth(startDate), months),
    getDayOfMonth(startDate),
  );
}

function listDates(timing: Timing, from: string, to: string) {
  const until = timing.endDate && timing.endDate < to ? timing.endDate : to;
  const dates: string[] = [];
  let date = timing.startDate;
  for (let n = 1; date <= until; n++) {
    if (date >= from) dates.push(date);
    date = getNthDate(timing, n);
  }
  return dates;
}

export function isClosed(records: OccurrenceRecord[], link: OccurrenceLink) {
  return records.some(({ id }) => id === getOccurrenceId(link));
}

export function getOpenOccurrences(
  schedules: Schedule[],
  records: OccurrenceRecord[],
  today: string,
  until: string,
): Occurrence[] {
  const earliest = getEarliestDate(today);
  const closedIds = new Set(records.map(({ id }) => id));
  return schedules
    .filter(({ isActive }) => isActive)
    .flatMap((schedule) =>
      listDates(
        schedule,
        schedule.activeFrom > earliest ? schedule.activeFrom : earliest,
        until,
      )
        .filter(
          (date) =>
            !closedIds.has(getOccurrenceId({ scheduleId: schedule.id, date })),
        )
        .map((date) => ({ schedule, date })),
    )
    .toSorted(
      (a, b) =>
        a.date.localeCompare(b.date) ||
        a.schedule.name.localeCompare(b.schedule.name),
    );
}

export function getNextDate(
  schedule: Schedule,
  records: OccurrenceRecord[],
  today: string,
) {
  // Far enough for a yearly one, even when the next dates are skipped.
  const until = `${Number(today.slice(0, 4)) + 5}-12-31`;
  return getOpenOccurrences([schedule], records, today, until).find(
    ({ date }) => date >= today,
  )?.date;
}
