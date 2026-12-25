import {
  addDays,
  addMonths,
  formatShortDate,
  getDayInMonth,
  getFirstDay,
  getMonth,
  getWeekEnd,
  type WeekStart,
} from "@/lib/dates";
import type { ExpenseDetails, Transaction } from "@/lib/transactions";

export type BillDetails = {
  name: string;
  categoryId: string;
  amountInPaise: number;
  // The day the bill comes, such as a card statement. null when it has none.
  billDay: number | null;
  dueDay: number;
  isActive: boolean;
  addedOn: string;
};

export type Bill = BillDetails & { id: string };

type Payment = Transaction & ExpenseDetails;

// One month of a bill. A payment from `from` until the day before `until` pays it.
type BillRound = {
  bill: Bill;
  billDate?: string;
  dueDate: string;
  from: string;
  until: string;
};

export type BillStatus = BillRound & {
  state: "paid" | "due" | "overdue";
  payment?: Payment;
};

type BillDays = Pick<Bill, "billDay" | "dueDay">;

function getRoundDates({ billDay, dueDay }: BillDays, dueMonth: string) {
  const dueDate = getDayInMonth(dueMonth, dueDay);
  if (billDay === null)
    return {
      dueDate,
      from: getFirstDay(dueMonth),
      until: getFirstDay(addMonths(dueMonth, 1)),
    };

  // A bill that comes on the 15th and is due on the 5th came the month before.
  const billMonth = dueDay >= billDay ? dueMonth : addMonths(dueMonth, -1);
  const billDate = getDayInMonth(billMonth, billDay);
  const nextBillDate = getDayInMonth(addMonths(billMonth, 1), billDay);
  return {
    billDate,
    dueDate,
    from: billDate,
    until: nextBillDate > dueDate ? nextBillDate : addDays(dueDate, 1),
  };
}

export function getNextRoundDates(days: BillDays, today: string) {
  const month = getMonth(today);
  const dates = getRoundDates(days, month);
  return dates.dueDate >= today
    ? dates
    : getRoundDates(days, addMonths(month, 1));
}

// Two cards share a category, so the bill named in the note goes first.
function getNamedBillId({ note, categoryId }: Payment, bills: Bill[]) {
  return bills
    .filter(
      (bill) =>
        bill.categoryId === categoryId &&
        note.toLowerCase().includes(bill.name.toLowerCase()),
    )
    .toSorted((a, b) => b.name.length - a.name.length)[0]?.id;
}

// Each round gets the payment that names it, then the one closest in amount.
// A payment is used once, so one expense never pays two bills.
function matchPayments(
  rounds: BillRound[],
  bills: Bill[],
  payments: Payment[],
) {
  const matches = payments
    .flatMap((payment) => {
      const namedId = getNamedBillId(payment, bills);
      return rounds
        .filter(
          ({ bill, from, until }) =>
            bill.categoryId === payment.categoryId &&
            payment.date >= from &&
            payment.date < until &&
            (!namedId || namedId === bill.id),
        )
        .map((round) => ({
          round,
          payment,
          rank: namedId ? 0 : 1,
          difference: Math.abs(
            payment.amountInPaise - round.bill.amountInPaise,
          ),
        }));
    })
    .toSorted(
      (a, b) =>
        a.rank - b.rank ||
        a.difference - b.difference ||
        a.round.dueDate.localeCompare(b.round.dueDate),
    );

  const paidBy = new Map<BillRound, Payment>();
  const usedIds = new Set<string>();
  for (const { round, payment } of matches) {
    if (paidBy.has(round) || usedIds.has(payment.id)) continue;
    paidBy.set(round, payment);
    usedIds.add(payment.id);
  }
  return paidBy;
}

// `transactions` need the months just before and after `month` too, because a
// bill can be paid in another month than the one it's due in.
function getStatuses(
  allBills: Bill[],
  transactions: Transaction[],
  month: string,
  today: string,
): BillStatus[] {
  const bills = allBills.filter(({ isActive }) => isActive);
  const rounds: BillRound[] = [-1, 0, 1, 2].flatMap((months) =>
    bills.map((bill) => ({
      bill,
      ...getRoundDates(bill, addMonths(month, months)),
    })),
  );
  const payments = transactions.filter(
    (transaction) => transaction.type === "expense",
  );
  const paidBy = matchPayments(rounds, bills, payments);

  return rounds
    .map((round): BillStatus => {
      const payment = paidBy.get(round);
      if (payment) return { ...round, payment, state: "paid" };
      return { ...round, state: round.dueDate < today ? "overdue" : "due" };
    })
    .filter(({ bill, billDate, dueDate, state }) => {
      // Months from before the bill was added aren't overdue.
      const isSinceAdded =
        dueDate >= bill.addedOn ||
        getMonth(billDate ?? dueDate) >= getMonth(bill.addedOn);
      return state === "paid" || isSinceAdded;
    })
    .toSorted(
      (a, b) =>
        Number(a.state === "paid") - Number(b.state === "paid") ||
        a.dueDate.localeCompare(b.dueDate) ||
        a.bill.name.localeCompare(b.bill.name),
    );
}

export function getBillsDue(
  bills: Bill[],
  transactions: Transaction[],
  month: string,
  today: string,
) {
  return getStatuses(bills, transactions, month, today).filter(
    ({ dueDate }) => getMonth(dueDate) === month,
  );
}

export function getBillsDueNextMonth(
  bills: Bill[],
  transactions: Transaction[],
  month: string,
  today: string,
) {
  return getStatuses(bills, transactions, month, today).filter(
    ({ billDate, dueDate }) =>
      billDate !== undefined &&
      getMonth(billDate) === month &&
      getMonth(dueDate) > month,
  );
}

export function getBillsToRemind(
  bills: Bill[],
  transactions: Transaction[],
  today: string,
  weekStart: WeekStart,
) {
  const month = getMonth(today);
  const weekEnd = getWeekEnd(today, weekStart);
  const statuses = getStatuses(bills, transactions, month, today).filter(
    ({ dueDate, state }) =>
      state !== "paid" && dueDate >= getFirstDay(month) && dueDate <= weekEnd,
  );
  return {
    overdue: statuses.filter(({ state }) => state === "overdue"),
    dueThisWeek: statuses.filter(({ state }) => state === "due"),
  };
}

// Today when that pays this round, otherwise the day it was due.
export function getPayDate({ from, until, dueDate }: BillRound, today: string) {
  return today >= from && today < until ? today : dueDate;
}

export function getDueLabel(dueDate: string, today: string) {
  if (dueDate === today) return "Due today";
  if (dueDate === addDays(today, 1)) return "Due tomorrow";
  return `${dueDate < today ? "Was due" : "Due"} on ${formatShortDate(dueDate)}`;
}
