import {
  getDocsFromServer,
  query,
  where,
  type QueryConstraint,
} from "firebase/firestore";
import { useState } from "react";
import { useUser } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";
import { useUserData } from "@/hooks/use-user-data";
import { escapeFormula, toCsv } from "@/lib/csv";
import { getToday } from "@/lib/dates";
import { getUserCollection } from "@/lib/firestore";
import { formatCount, getTryAgainText } from "@/lib/text";
import {
  getExpenseLabel,
  getTransactionTitle,
  readTransaction,
  type Transaction,
} from "@/lib/transactions";

const headers = [
  "Date",
  "Type",
  "Category",
  "Amount",
  "Paid with",
  "Note",
  "Month",
  "Goal",
  "Account",
  "To account",
  "Refund for",
];

function download(text: string, fileName: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

export function useExport() {
  const { uid } = useUser();
  const { categories, paymentMethods, goals, accounts } = useUserData();
  const showToast = useToast();
  const [isExporting, setIsExporting] = useState(false);

  function toRow(transaction: Transaction, expenses: Transaction[]) {
    const { date, amountInPaise, note, month, accountId } = transaction;
    const title = getTransactionTitle(transaction, categories);
    const amount = (amountInPaise / 100).toFixed(2);
    const getAccountName = (accountId: string | null) =>
      accounts.find(({ id }) => id === accountId)?.name ?? "";
    const account = getAccountName(accountId);
    if (transaction.type === "income")
      return [
        date,
        "Received",
        title,
        amount,
        "",
        note,
        month,
        "",
        account,
        "",
        "",
      ];

    if (transaction.type === "transfer")
      return [
        date,
        "Transferred",
        "",
        amount,
        "",
        note,
        month,
        "",
        account,
        getAccountName(transaction.toAccountId),
        "",
      ];

    if (transaction.type === "refund") {
      const { categoryId, refundOf } = transaction;
      const expense = expenses.find(({ id }) => id === refundOf);
      return [
        date,
        "Refund",
        categories.find(({ id }) => id === categoryId)?.name ?? "",
        amount,
        "",
        note,
        month,
        "",
        account,
        "",
        expense ? getExpenseLabel(expense) : "",
      ];
    }

    const { categoryId, paymentMethodId, goalId, toAccountId } = transaction;
    const category = categories.find(({ id }) => id === categoryId);
    const method = paymentMethods.find(({ id }) => id === paymentMethodId);
    const goal = goals.find(({ id }) => id === goalId);
    return [
      date,
      category?.type === "savings" ? "Saved" : "Spent",
      title,
      amount,
      method?.name ?? "",
      note,
      month,
      goal?.name ?? "",
      account,
      getAccountName(toAccountId),
      "",
    ];
  }

  async function load(...filters: QueryConstraint[]) {
    const found = await getDocsFromServer(
      query(getUserCollection(uid, "transactions"), ...filters),
    );
    return found.docs.map((item) =>
      readTransaction({ ...item.data(), id: item.id } as Transaction),
    );
  }

  function save(transactions: Transaction[], expenses: Transaction[]) {
    if (transactions.length === 0) {
      showToast({ message: "There's nothing to download yet" });
      return;
    }
    const rows = transactions
      .toSorted((a, b) => a.date.localeCompare(b.date))
      .map((transaction) => toRow(transaction, expenses).map(escapeFormula));
    download(toCsv([headers, ...rows]), `cashcompass-${getToday()}.csv`);
    showToast({
      message: `${formatCount(rows.length, "transaction")} downloaded`,
    });
  }

  function showError() {
    showToast({
      tone: "error",
      message: "We couldn't get your transactions",
      description: getTryAgainText(),
    });
  }

  async function exportTransactions(transactions: Transaction[]) {
    try {
      // What a refund is for can be from an earlier month.
      const hasRefunds = transactions.some(({ type }) => type === "refund");
      const expenses = hasRefunds
        ? await load(where("refundedInPaise", ">", 0))
        : [];
      save(transactions, expenses);
    } catch {
      showError();
    }
  }

  async function exportEverything() {
    setIsExporting(true);
    try {
      const all = await load();
      save(all, all);
    } catch {
      showError();
    }
    setIsExporting(false);
  }

  return { exportTransactions, exportEverything, isExporting };
}
