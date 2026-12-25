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
import type { BillPayment } from "@/lib/bill-payments";
import { getTrackedCards, type Account } from "@/lib/accounts";
import { cardBillCategoryId } from "@/lib/categories";
import type { Transaction } from "@/lib/transactions";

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

export type BillStatus = {
  bill: Bill;
  billDate?: string;
  dueDate: string;
  state: "paid" | "due" | "overdue";
  payment?: BillPayment;
};

type BillDays = Pick<Bill, "billDay" | "dueDay">;

function getRoundDates({ billDay, dueDay }: BillDays, dueMonth: string) {
  const dueDate = getDayInMonth(dueMonth, dueDay);
  if (billDay === null) return { dueDate };

  // A bill that comes on the 15th and is due on the 5th came the month before.
  const comesIn = dueDay >= billDay ? dueMonth : addMonths(dueMonth, -1);
  return { dueDate, billDate: getDayInMonth(comesIn, billDay) };
}

export function getNextRoundDates(days: BillDays, today: string) {
  const month = getMonth(today);
  const dates = getRoundDates(days, month);
  return dates.dueDate >= today
    ? dates
    : getRoundDates(days, addMonths(month, 1));
}

function getStatuses(
  bills: Bill[],
  payments: BillPayment[],
  month: string,
  today: string,
): BillStatus[] {
  return [month, addMonths(month, 1)]
    .flatMap((dueMonth) =>
      bills
        .filter(({ isActive }) => isActive)
        .map((bill): BillStatus => {
          const dates = getRoundDates(bill, dueMonth);
          const payment = payments.find(
            ({ billId, billMonth }) =>
              billId === bill.id && billMonth === dueMonth,
          );
          if (payment) return { bill, ...dates, payment, state: "paid" };
          const state = dates.dueDate < today ? "overdue" : "due";
          return { bill, ...dates, state };
        }),
    )
    .filter(
      ({ bill, dueDate, state }) => state === "paid" || dueDate >= bill.addedOn,
    )
    .toSorted(
      (a, b) =>
        Number(a.state === "paid") - Number(b.state === "paid") ||
        a.dueDate.localeCompare(b.dueDate) ||
        a.bill.name.localeCompare(b.bill.name),
    );
}

export function getBillsDue(
  bills: Bill[],
  payments: BillPayment[],
  month: string,
  today: string,
) {
  return getStatuses(bills, payments, month, today).filter(
    ({ dueDate }) => getMonth(dueDate) === month,
  );
}

export function getBillsDueNextMonth(
  bills: Bill[],
  payments: BillPayment[],
  month: string,
  today: string,
) {
  return getStatuses(bills, payments, month, today).filter(
    ({ billDate, dueDate }) =>
      billDate !== undefined &&
      getMonth(billDate) === month &&
      getMonth(dueDate) > month,
  );
}

export function getBillsToRemind(
  bills: Bill[],
  payments: BillPayment[],
  today: string,
  weekStart: WeekStart,
) {
  const month = getMonth(today);
  const weekEnd = getWeekEnd(today, weekStart);
  const statuses = getStatuses(bills, payments, month, today).filter(
    ({ dueDate, state }) =>
      state !== "paid" && dueDate >= getFirstDay(month) && dueDate <= weekEnd,
  );
  return {
    overdue: statuses.filter(({ state }) => state === "overdue"),
    dueThisWeek: statuses.filter(({ state }) => state === "due"),
  };
}

export function getCardsToPay({ categoryId }: Bill, accounts: Account[]) {
  return categoryId === cardBillCategoryId ? getTrackedCards(accounts) : [];
}

const maxPossiblePayments = 5;

export function getPossiblePayments(
  { bill, dueDate }: BillStatus,
  bills: Bill[],
  billPayments: BillPayment[],
  transactions: Transaction[],
  accounts: Account[],
) {
  const isLinked = (transactionId: string) =>
    billPayments.some(
      (payment) =>
        payment.transactionId === transactionId &&
        bills.some(({ id }) => id === payment.billId),
    );
  const cardIds = getCardsToPay(bill, accounts).map(({ id }) => id);
  const canPayBill = (transaction: Transaction) =>
    transaction.type === "transfer"
      ? cardIds.includes(transaction.toAccountId)
      : transaction.type === "expense" &&
        transaction.categoryId === bill.categoryId;
  const getAmountGap = ({ amountInPaise }: Transaction) =>
    Math.abs(amountInPaise - bill.amountInPaise);
  const getDateGap = ({ date }: Transaction) =>
    Math.abs(Date.parse(date) - Date.parse(dueDate));

  return transactions
    .filter(
      (transaction) => canPayBill(transaction) && !isLinked(transaction.id),
    )
    .toSorted(
      (a, b) =>
        getAmountGap(a) - getAmountGap(b) || getDateGap(a) - getDateGap(b),
    )
    .slice(0, maxPossiblePayments);
}

export function getPayDate(dueDate: string, today: string) {
  return getMonth(dueDate) < getMonth(today) ? dueDate : today;
}

export function getDueLabel(dueDate: string, today: string) {
  if (dueDate === today) return "Due today";
  if (dueDate === addDays(today, 1)) return "Due tomorrow";
  return `${dueDate < today ? "Was due" : "Due"} on ${formatShortDate(dueDate)}`;
}
