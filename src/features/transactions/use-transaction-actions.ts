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
import { formatCount } from "@/lib/text";
import { getLinkRecord, type TransactionLink } from "@/lib/transaction-links";
import {
  getTransactionTitle,
  type Transaction,
  type TransactionDetails,
} from "@/lib/transactions";

function getDetails(transaction: Transaction): TransactionDetails {
  const { id: _id, createdAt: _createdAt, ...details } = transaction;
  return details;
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

  function update(id: string, details: TransactionDetails) {
    save(
      updateItem(uid, "transactions", id, details),
      "We couldn't save your changes",
    );
  }

  function remove(id: string, links: TransactionLink[] = []) {
    save(
      deleteItems(uid, [
        { name: "transactions", id },
        ...links.map((link) => getLinkRecord(link, id)),
      ]),
      "We couldn't delete that transaction",
    );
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
      update(transaction.id, details);
      showToast({
        message: "Changes saved",
        description: getNote(details),
        action: hasOpenAccounts(transaction, accounts)
          ? {
              label: "Undo",
              onSelect: () => update(transaction.id, getDetails(transaction)),
            }
          : undefined,
      });
    },
    // For transactions that don't have an account yet.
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
    removeTransaction(transaction: Transaction) {
      const details = getDetails(transaction);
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
      remove(transaction.id, links);
      showToast({
        message: `Deleted: ${describe(details)}`,
        action: hasOpenAccounts(transaction, accounts)
          ? {
              label: "Undo",
              onSelect: () => void create(transaction.id, details, links),
            }
          : undefined,
      });
    },
  };
}
