import { useAmounts } from "@/hooks/use-amounts";
import { useUser } from "@/hooks/use-auth";
import { useMonth } from "@/hooks/use-month";
import { useSave } from "@/hooks/use-save";
import { useToast } from "@/hooks/use-toast";
import { useUserData } from "@/hooks/use-user-data";
import { formatMonth } from "@/lib/dates";
import { createItem, deleteItem, getNewId, updateItem } from "@/lib/firestore";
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
  const { categories, goals } = useUserData();
  const { month } = useMonth();
  const showToast = useToast();
  const save = useSave();
  const { isHidden, formatExactAmount } = useAmounts();

  function create(id: string, details: TransactionDetails) {
    save(
      createItem(uid, "transactions", id, details),
      "We couldn't save that transaction",
    );
  }

  function update(id: string, details: TransactionDetails) {
    save(
      updateItem(uid, "transactions", id, details),
      "We couldn't save your changes",
    );
  }

  function remove(id: string) {
    save(
      deleteItem(uid, "transactions", id),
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
    addTransaction(details: TransactionDetails) {
      const id = getNewId(uid, "transactions");
      create(id, details);
      return {
        message: `Added: ${describe(details)}`,
        description: getNote(details),
        action: { label: "Undo", onSelect: () => remove(id) },
      };
    },
    changeTransaction(transaction: Transaction, details: TransactionDetails) {
      update(transaction.id, details);
      showToast({
        message: "Changes saved",
        description: getNote(details),
        action: {
          label: "Undo",
          onSelect: () => update(transaction.id, getDetails(transaction)),
        },
      });
    },
    removeTransaction(transaction: Transaction) {
      const details = getDetails(transaction);
      remove(transaction.id);
      showToast({
        message: `Deleted: ${describe(details)}`,
        action: {
          label: "Undo",
          onSelect: () => create(transaction.id, details),
        },
      });
    },
  };
}
