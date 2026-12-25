import { useAmounts } from "@/hooks/use-amounts";
import { useUser } from "@/hooks/use-auth";
import { useMonth } from "@/hooks/use-month";
import { useSave } from "@/hooks/use-save";
import { useToast } from "@/hooks/use-toast";
import { useUserData } from "@/hooks/use-user-data";
import { getBillPayment, type BillLink } from "@/lib/bill-payments";
import { isActive, type Account } from "@/lib/accounts";
import { formatMonth } from "@/lib/dates";
import {
  createItems,
  deleteItems,
  getNewId,
  updateItem,
  updateItems,
} from "@/lib/firestore";
import { formatCount } from "@/lib/text";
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
  const { categories, goals, billPayments, accounts } = useUserData();
  const { month } = useMonth();
  const showToast = useToast();
  const save = useSave();
  const { isHidden, formatExactAmount } = useAmounts();

  function create(
    id: string,
    details: TransactionDetails,
    links: BillLink[] = [],
  ) {
    const change = createItems(uid, [
      { name: "transactions", id, details },
      ...links.map((link) => getBillPayment(link, id)),
    ]);
    save(
      change,
      links.length > 0
        ? "We couldn't save that payment. The bill may already be paid."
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

  function remove(id: string, links: BillLink[] = []) {
    save(
      deleteItems(uid, [
        { name: "transactions", id },
        ...links.map((link) => getBillPayment(link, id)),
      ]),
      "We couldn't delete that transaction",
    );
  }

  // firestore.rules doesn't let a transfer start using an archived account.
  function canPutBack(transaction: Transaction) {
    if (transaction.type !== "transfer") return true;
    const { accountId, toAccountId } = transaction;
    return [accountId, toAccountId].every((id) =>
      accounts.some((account) => account.id === id && isActive(account)),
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
    canPutBack,
    addTransaction(details: TransactionDetails, billLink?: BillLink) {
      const id = getNewId(uid, "transactions");
      const links = billLink && [billLink];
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
        action: canPutBack(transaction)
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
      const links = billPayments
        .filter(({ transactionId }) => transactionId === transaction.id)
        .map(({ billId, billMonth }) => ({ billId, billMonth }));
      remove(transaction.id, links);
      showToast({
        message: `Deleted: ${describe(details)}`,
        action: canPutBack(transaction)
          ? {
              label: "Undo",
              onSelect: () => void create(transaction.id, details, links),
            }
          : undefined,
      });
    },
  };
}
