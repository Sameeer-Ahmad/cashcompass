import {
  createRefund,
  deleteRefund,
  getRefunds,
  updateExpense,
  updateRefund,
} from "@/features/refunds/refund-data";
import { useAmounts } from "@/hooks/use-amounts";
import { useUser } from "@/hooks/use-auth";
import { useMonth } from "@/hooks/use-month";
import { useSave } from "@/hooks/use-save";
import { useToast } from "@/hooks/use-toast";
import { useUserData } from "@/hooks/use-user-data";
import { hasOpenAccounts, type Account } from "@/lib/accounts";
import { formatMonth } from "@/lib/dates";
import {
  createItems,
  deleteItems,
  getNewId,
  updateItem,
  updateItems,
} from "@/lib/firestore";
import { formatCount, getTryAgainText } from "@/lib/text";
import { getLinkRecord, type TransactionLink } from "@/lib/transaction-links";
import {
  getTransactionTitle,
  type Refund,
  type RefundDetails,
  type Transaction,
  type TransactionDetails,
} from "@/lib/transactions";

function getDetails(transaction: Transaction): TransactionDetails {
  const { id: _id, createdAt: _createdAt, ...details } = transaction;
  if (details.type !== "expense") return details;
  const {
    refundedInPaise: _refundedInPaise,
    lastRefundId: _lastRefundId,
    ...expense
  } = details;
  return expense;
}

export function useTransactionActions() {
  const { uid } = useUser();
  const { categories, goals, billPayments, accounts, occurrences } =
    useUserData();
  const { month } = useMonth();
  const showToast = useToast();
  const save = useSave();
  const { isHidden, formatExactAmount } = useAmounts();

  function create(
    id: string,
    details: TransactionDetails,
    links: TransactionLink[] = [],
  ) {
    const change = createItems(uid, [
      { name: "transactions", id, details },
      ...links.map((link) => getLinkRecord(link, id)),
    ]);
    save(
      change,
      links.length > 0
        ? "We couldn't save that. It may already be paid or added."
        : "We couldn't save that transaction",
    );
    return change;
  }

  function update(transaction: Transaction, details: TransactionDetails) {
    save(
      transaction.type === "expense" && details.type === "expense"
        ? updateExpense(uid, transaction, details)
        : updateItem(uid, "transactions", transaction.id, details),
      "We couldn't save your changes",
    );
  }

  // The refunds go first, because firestore.rules keeps an expense that has some.
  function remove(
    id: string,
    links: TransactionLink[] = [],
    refunds: Refund[] = [],
  ) {
    save(
      Promise.all([
        ...refunds.map((refund) => deleteRefund(uid, refund)),
        deleteItems(uid, [
          { name: "transactions", id },
          ...links.map((link) => getLinkRecord(link, id)),
        ]),
      ]),
      "We couldn't delete that transaction",
    );
  }

  function addRefund(id: string, details: RefundDetails) {
    const change = createRefund(uid, id, details);
    save(
      change,
      "We couldn't save that refund. It may be more than what's left.",
    );
    return change;
  }

  function changeRefund(refund: Refund, details: RefundDetails) {
    save(updateRefund(uid, refund, details), "We couldn't save your changes");
  }

  function removeRefund(refund: Pick<Refund, "id" | keyof RefundDetails>) {
    save(deleteRefund(uid, refund), "We couldn't delete that refund");
  }

  function describe(details: TransactionDetails) {
    const goal =
      details.type === "expense" &&
      goals.find(({ id }) => id === details.goalId);
    const title = goal ? goal.name : getTransactionTitle(details, categories);
    return isHidden
      ? title
      : `${title}, ${formatExactAmount(details.amountInPaise)}`;
  }

  function getNote(details: TransactionDetails) {
    if (!navigator.onLine)
      return "You're offline. Keep this page open until you're connected.";
    if (details.month !== month)
      return `Counts in ${formatMonth(details.month)}`;
  }

  return {
    addTransaction(details: TransactionDetails, link?: TransactionLink) {
      const id = getNewId(uid, "transactions");
      const links = link && [link];
      let isSaved = true;
      create(id, details, links).catch(() => {
        isSaved = false;
      });
      return {
        message: `Added: ${describe(details)}`,
        description: getNote(details),
        action: {
          label: "Undo",
          onSelect: () => {
            if (isSaved) remove(id, links);
          },
        },
      };
    },
    changeTransaction(transaction: Transaction, details: TransactionDetails) {
      update(transaction, details);
      showToast({
        message: "Changes saved",
        description: getNote(details),
        action: hasOpenAccounts(transaction, accounts)
          ? {
              label: "Undo",
              onSelect: () => update(transaction, getDetails(transaction)),
            }
          : undefined,
      });
    },
    saveRefund(details: RefundDetails, refund?: Refund) {
      if (refund) {
        const { id: _id, createdAt: _createdAt, ...before } = refund;
        changeRefund(refund, details);
        showToast({
          message: "Changes saved",
          description: getNote(details),
          action: {
            label: "Undo",
            onSelect: () => changeRefund({ ...refund, ...details }, before),
          },
        });
        return;
      }

      const id = getNewId(uid, "transactions");
      let isSaved = true;
      addRefund(id, details).catch(() => {
        isSaved = false;
      });
      showToast({
        message: `Added: ${describe(details)}`,
        description: getNote(details),
        action: {
          label: "Undo",
          onSelect: () => {
            if (isSaved) removeRefund({ ...details, id });
          },
        },
      });
    },
    setAccount(transactions: Transaction[], account: Account) {
      const ids = transactions.map(({ id }) => id);
      const change = (accountId: string | null) =>
        save(
          updateItems(uid, "transactions", ids, { accountId }),
          "We couldn't set the account for all of them",
        );
      change(account.id);
      showToast({
        message: `${account.name} set for ${formatCount(ids.length, "transaction")}`,
        action: { label: "Undo", onSelect: () => change(null) },
      });
    },
    async removeTransaction(transaction: Transaction) {
      if (transaction.type === "refund") {
        const { id, createdAt: _createdAt, ...details } = transaction;
        removeRefund(transaction);
        showToast({
          message: `Deleted: ${describe(details)}`,
          action: {
            label: "Undo",
            onSelect: () => void addRefund(id, details),
          },
        });
        return;
      }

      const details = getDetails(transaction);
      let refunds: Refund[] = [];
      if (transaction.type === "expense" && transaction.refundedInPaise > 0)
        try {
          refunds = await getRefunds(uid, transaction.id);
        } catch {
          showToast({
            tone: "error",
            message: "We couldn't delete that transaction",
            description: getTryAgainText(),
          });
          return;
        }
      const isLinked = (link: { transactionId: string | null }) =>
        link.transactionId === transaction.id;
      const links = [
        ...billPayments
          .filter(isLinked)
          .map(({ billId, billMonth }) => ({ billId, billMonth })),
        ...occurrences
          .filter(isLinked)
          .map(({ scheduleId, date }) => ({ scheduleId, date })),
      ];
      remove(transaction.id, links, refunds);
      showToast({
        message: `Deleted: ${describe(details)}`,
        action: hasOpenAccounts(transaction, accounts)
          ? {
              label: "Undo",
              onSelect: () => {
                void create(transaction.id, details, links);
                for (const { id, createdAt: _createdAt, ...refund } of refunds)
                  void addRefund(id, refund);
              },
            }
          : undefined,
      });
    },
  };
}
