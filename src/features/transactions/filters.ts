import type { Category } from "@/lib/categories";
import { rupeesToPaise } from "@/lib/money";
import {
  getToAccountId,
  getTransactionTitle,
  type Transaction,
} from "@/lib/transactions";

export const noFilters = {
  search: "",
  type: "all" as "all" | "expense" | "income" | "transfer",
  categoryId: "",
  paymentMethodId: "",
  accountId: "",
  minAmount: "",
  maxAmount: "",
};

export type Filters = typeof noFilters;

export function filterTransactions(
  transactions: Transaction[],
  filters: Filters,
  categories: Category[],
) {
  const search = filters.search.trim().toLowerCase();
  const min = rupeesToPaise(filters.minAmount) ?? 0;
  const max = rupeesToPaise(filters.maxAmount) || Infinity;

  return transactions.filter((transaction) => {
    const { amountInPaise, note } = transaction;
    const type = transaction.type === "refund" ? "expense" : transaction.type;
    if (filters.type !== "all" && filters.type !== type) return false;
    if (amountInPaise < min || amountInPaise > max) return false;

    const categoryId = "categoryId" in transaction && transaction.categoryId;
    const paymentMethodId =
      transaction.type === "expense" && transaction.paymentMethodId;
    if (filters.categoryId && filters.categoryId !== categoryId) return false;
    if (filters.paymentMethodId && filters.paymentMethodId !== paymentMethodId)
      return false;

    const { accountId } = transaction;
    const toAccountId = getToAccountId(transaction);
    if (filters.accountId === "none" && (accountId ?? toAccountId))
      return false;
    if (
      filters.accountId &&
      filters.accountId !== "none" &&
      ![accountId, toAccountId].includes(filters.accountId)
    )
      return false;

    const text = `${getTransactionTitle(transaction, categories)}\n${note}`;
    return text.toLowerCase().includes(search);
  });
}
