import { useUser } from "@/hooks/use-auth";
import { useSave } from "@/hooks/use-save";
import { useToast } from "@/hooks/use-toast";
import { useTransactionDialog } from "@/hooks/use-transaction-dialog";
import { useUserData } from "@/hooks/use-user-data";
import { hasOpenAccounts } from "@/lib/accounts";
import { formatShortDate, getToday } from "@/lib/dates";
import { createItem, deleteItem, getNewId, updateItem } from "@/lib/firestore";
import {
  getOccurrenceRecord,
  type Occurrence,
  type Schedule,
  type ScheduleDetails,
} from "@/lib/schedules";

const collectionName = "scheduledTransactions";

export function useScheduleActions() {
  const { uid } = useUser();
  const { categories, accounts } = useUserData();
  const { openNew } = useTransactionDialog();
  const save = useSave();
  const showToast = useToast();

  function skipDate(id: string, details: object) {
    const change = createItem(uid, "occurrences", id, details);
    save(change, "We couldn't skip that. It may already be added.");
    return change;
  }

  function unskip(id: string) {
    save(
      deleteItem(uid, "occurrences", id),
      "We couldn't bring that date back",
    );
  }

  return {
    saveSchedule(details: ScheduleDetails, schedule?: Schedule) {
      if (schedule)
        save(
          updateItem(uid, collectionName, schedule.id, details),
          "We couldn't save your changes",
        );
      else
        save(
          createItem(
            uid,
            collectionName,
            getNewId(uid, collectionName),
            details,
          ),
          "We couldn't add that repeating transaction",
        );
      showToast({
        message: schedule ? "Changes saved" : `${details.name} added`,
      });
    },

    setActive({ id, name, activeFrom }: Schedule, isActive: boolean) {
      const change = (changes: Partial<Schedule>) =>
        save(
          updateItem(uid, collectionName, id, changes),
          "We couldn't save that change",
        );
      change(isActive ? { isActive, activeFrom: getToday() } : { isActive });
      showToast({
        message: isActive ? `${name} is back on` : `${name} paused`,
        description: isActive ? "Dates before today are left out." : undefined,
        action: {
          label: "Undo",
          onSelect: () => change({ isActive: !isActive, activeFrom }),
        },
      });
    },

    remove(schedule: Schedule) {
      const { id, ...details } = schedule;
      save(
        deleteItem(uid, collectionName, id),
        "We couldn't delete that repeating transaction",
      );
      showToast({
        message: `${schedule.name} deleted`,
        description: "What you already added stays in your transactions.",
        action: hasOpenAccounts(schedule, accounts)
          ? {
              label: "Undo",
              onSelect: () =>
                save(
                  createItem(uid, collectionName, id, details),
                  "We couldn't bring that back",
                ),
            }
          : undefined,
      });
    },

    // The form shows everything first, so nothing is saved without them.
    confirm({ schedule, date }: Occurrence) {
      const today = getToday();
      const { name, note, amountInPaise, accountId, id } = schedule;
      const start = {
        title: `Add ${name}`,
        link: { scheduleId: id, date },
        amountInPaise,
        date: date < today ? date : today,
        accountId,
      };
      if (schedule.type === "income") {
        openNew({ ...start, kind: "received", source: schedule.source, note });
        return;
      }
      if (schedule.type === "transfer") {
        const { toAccountId } = schedule;
        openNew({ ...start, kind: "transfer", toAccountId, note });
        return;
      }
      const { categoryId, paymentMethodId, goalId, toAccountId } = schedule;
      const category = categories.find(({ id }) => id === categoryId);
      openNew({
        ...start,
        kind: category?.type === "savings" ? "saved" : "spent",
        categoryId,
        paymentMethodId,
        goalId,
        toAccountId,
        note: note || (name === category?.name ? "" : name),
      });
    },

    skip({ schedule, date }: Occurrence) {
      const link = { scheduleId: schedule.id, date };
      const { id, details } = getOccurrenceRecord(link, null);
      let isSaved = true;
      skipDate(id, details).catch(() => {
        isSaved = false;
      });
      showToast({
        message: `${schedule.name} skipped on ${formatShortDate(date)}`,
        action: {
          label: "Undo",
          onSelect: () => {
            if (isSaved) unskip(id);
          },
        },
      });
    },

    unskip,
  };
}
