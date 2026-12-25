import { useState } from "react";
import { Amount } from "@/components/ui/amount";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { deleteUnusedAccount } from "@/features/accounts/account-data";
import { useUser } from "@/hooks/use-auth";
import { useSave } from "@/hooks/use-save";
import { useToast } from "@/hooks/use-toast";
import { useUserData } from "@/hooks/use-user-data";
import type { Account, AccountDetails } from "@/lib/accounts";
import { getToday } from "@/lib/dates";
import { createItem, getNewId, updateItem } from "@/lib/firestore";
import { updateProfile } from "@/lib/profile";
import { getTryAgainText } from "@/lib/text";

export function useAccountActions() {
  const { uid } = useUser();
  const { profile } = useUserData();
  const save = useSave();
  const showToast = useToast();
  const [archiving, setArchiving] = useState<{
    account: Account;
    balance: number;
  }>();

  function saveAccount(details: AccountDetails, account?: Account) {
    if (account) {
      save(
        updateItem(uid, "accounts", account.id, details),
        "We couldn't save your changes",
      );
      showToast({ message: "Account saved" });
      return;
    }

    save(
      createItem(uid, "accounts", getNewId(uid, "accounts"), details),
      "We couldn't add that account",
    );
    showToast({ message: `${details.name} added` });
    // A tracked card counts what they buy, so its bill can't count as well.
    if (details.type === "card" && profile.cardMode === "bill")
      save(
        updateProfile(uid, { cardMode: "purchases" }),
        "We couldn't change your credit card setting",
      );
  }

  function setArchivedOn({ id }: Account, archivedOn: string | null) {
    save(
      updateItem(uid, "accounts", id, { archivedOn }),
      "We couldn't save that change",
    );
  }

  function archive(account: Account) {
    setArchivedOn(account, getToday());
    showToast({
      message: `${account.name} hidden`,
      action: { label: "Undo", onSelect: () => setArchivedOn(account, null) },
    });
  }

  function restore(account: Account) {
    setArchivedOn(account, null);
    showToast({
      message: `${account.name} is back`,
      action: {
        label: "Undo",
        onSelect: () => setArchivedOn(account, account.archivedOn),
      },
    });
  }

  function startArchiving(account: Account, balance: number) {
    if (balance === 0) archive(account);
    else setArchiving({ account, balance });
  }

  async function remove(account: Account, balance: number) {
    const { id, ...details } = account;
    try {
      const isDeleted = await deleteUnusedAccount(uid, id);
      showToast(
        isDeleted
          ? {
              message: `${account.name} deleted`,
              action: {
                label: "Undo",
                onSelect: () =>
                  save(
                    createItem(uid, "accounts", id, details),
                    "We couldn't bring that account back",
                  ),
              },
            }
          : {
              tone: "error",
              message: `${account.name} can't be deleted`,
              description: "Some transactions use it. You can hide it instead.",
              action: {
                label: "Hide",
                onSelect: () => startArchiving(account, balance),
              },
            },
      );
      return isDeleted;
    } catch {
      showToast({
        tone: "error",
        message: `We couldn't delete ${account.name}`,
        description: getTryAgainText(),
      });
    }
  }

  function renderArchiving() {
    if (!archiving) return null;
    const { account, balance } = archiving;
    return (
      <ConfirmDialog
        title={`Hide ${account.name}?`}
        confirmLabel="Hide"
        onClose={() => setArchiving(undefined)}
        onConfirm={() => archive(account)}
      >
        {account.type === "card" && balance < 0 ? (
          <>
            You still owe <Amount paise={-balance} exact /> on it.
          </>
        ) : (
          <>
            It still has <Amount paise={balance} exact />.
          </>
        )}{" "}
        Hidden accounts aren't counted in your totals, so those will change.
      </ConfirmDialog>
    );
  }

  return { saveAccount, startArchiving, restore, remove, renderArchiving };
}
