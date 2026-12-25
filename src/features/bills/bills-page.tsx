import {
  CalendarCheck,
  Pause,
  Pencil,
  Play,
  Plus,
  Trash2,
  Undo2,
} from "lucide-react";
import { useState } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { TransactionsError } from "@/components/transactions/month-messages";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ProgressBar } from "@/components/ui/progress-bar";
import { SectionTitle } from "@/components/ui/section-title";
import { Sheet, SheetSection } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { BillForm } from "@/features/bills/bill-form";
import { BillRow, BillStatusRow } from "@/features/bills/bill-row";
import { useUser } from "@/hooks/use-auth";
import { useMonth } from "@/hooks/use-month";
import { useSave } from "@/hooks/use-save";
import { useToast } from "@/hooks/use-toast";
import { useTransactions } from "@/hooks/use-transactions";
import { useUserData } from "@/hooks/use-user-data";
import {
  getBillPayment,
  type BillLink,
  type BillPayment,
} from "@/lib/bill-payments";
import {
  getBillsDue,
  getBillsDueNextMonth,
  getPossiblePayments,
  type Bill,
  type BillDetails,
  type BillStatus,
} from "@/lib/bills";
import { addMonths, formatMonth, formatMonthName, getMonth } from "@/lib/dates";
import { createItem, deleteItem, getNewId, updateItem } from "@/lib/firestore";
import { formatCount } from "@/lib/text";
import type { Transaction } from "@/lib/transactions";

function BillsPage() {
  const { uid } = useUser();
  const { month, today } = useMonth();
  const { bills, billPayments, accounts } = useUserData();
  const nearby = useTransactions({
    from: addMonths(month, -1),
    to: addMonths(month, 1),
  });
  const save = useSave();
  const showToast = useToast();
  const [form, setForm] = useState<{ bill?: Bill }>();
  const pausedBills = bills.filter(({ isActive }) => !isActive);

  function saveBill(details: BillDetails) {
    if (form?.bill)
      save(
        updateItem(uid, "bills", form.bill.id, details),
        "We couldn't save your changes",
      );
    else
      save(
        createItem(uid, "bills", getNewId(uid, "bills"), details),
        "We couldn't add that bill",
      );
    showToast({ message: form?.bill ? "Bill saved" : `${details.name} added` });
  }

  function setActive({ id, name, addedOn }: Bill, isActive: boolean) {
    const change = (changes: Partial<Bill>) =>
      save(
        updateItem(uid, "bills", id, changes),
        "We couldn't save that change",
      );
    // Months it was paused for shouldn't show up as overdue.
    change(isActive ? { isActive, addedOn: today } : { isActive });
    showToast({
      message: isActive ? `${name} is back on` : `${name} paused`,
      action: {
        label: "Undo",
        onSelect: () => change({ isActive: !isActive, addedOn }),
      },
    });
  }

  function deleteBill({ id, ...details }: Bill) {
    save(deleteItem(uid, "bills", id), "We couldn't delete that bill");
    showToast({
      message: `${details.name} deleted`,
      description: "What you already paid stays in your transactions.",
      action: {
        label: "Undo",
        onSelect: () =>
          save(
            createItem(uid, "bills", id, details),
            "We couldn't bring that bill back",
          ),
      },
    });
  }

  function pay(link: BillLink, transactionId: string) {
    const { name, id, details } = getBillPayment(link, transactionId);
    const change = createItem(uid, name, id, details);
    save(change, "We couldn't mark that bill as paid");
    return change;
  }

  function unpay({ id }: { id: string }) {
    save(
      deleteItem(uid, "billPayments", id),
      "We couldn't mark that bill as unpaid",
    );
  }

  function markAsPaid({ bill, dueDate }: BillStatus, transactionId: string) {
    const link = { billId: bill.id, billMonth: getMonth(dueDate) };
    let isSaved = true;
    pay(link, transactionId).catch(() => {
      isSaved = false;
    });
    showToast({
      message: `${bill.name} marked as paid`,
      action: {
        label: "Undo",
        onSelect: () => {
          if (isSaved) unpay(getBillPayment(link, transactionId));
        },
      },
    });
  }

  function markAsUnpaid({ name }: Bill, payment: BillPayment) {
    const { billId, billMonth, transactionId } = payment;
    unpay(payment);
    showToast({
      message: `${name} marked as unpaid`,
      description: "The payment stays in your transactions.",
      action: {
        label: "Undo",
        onSelect: () => void pay({ billId, billMonth }, transactionId),
      },
    });
  }

  function getMenuItems(bill: Bill, payment?: BillPayment) {
    return [
      ...(payment
        ? [
            {
              label: "Mark as unpaid",
              icon: Undo2,
              onSelect: () => markAsUnpaid(bill, payment),
            },
          ]
        : []),
      { label: "Edit", icon: Pencil, onSelect: () => setForm({ bill }) },
      bill.isActive
        ? {
            label: "Pause",
            icon: Pause,
            onSelect: () => setActive(bill, false),
          }
        : {
            label: "Start again",
            icon: Play,
            onSelect: () => setActive(bill, true),
          },
      { label: "Delete", icon: Trash2, onSelect: () => deleteBill(bill) },
    ];
  }

  function renderStatuses(statuses: BillStatus[], transactions: Transaction[]) {
    return (
      <ul className="divide-y divide-border">
        {statuses.map((status) => (
          <BillStatusRow
            key={status.bill.id}
            status={status}
            payment={transactions.find(
              ({ id }) => id === status.payment?.transactionId,
            )}
            possiblePayments={getPossiblePayments(
              status,
              bills,
              billPayments,
              transactions,
              accounts,
            )}
            onPickPayment={({ id }) => markAsPaid(status, id)}
            menuItems={getMenuItems(status.bill, status.payment)}
          />
        ))}
      </ul>
    );
  }

  function renderContent() {
    if (bills.length === 0)
      return (
        <Card>
          <EmptyState
            icon={CalendarCheck}
            title="Never miss a bill"
            description="Add the bills you pay every month, and see what's due and what's paid."
            action={<Button onClick={() => setForm({})}>Add bill</Button>}
          />
        </Card>
      );
    if (nearby.status === "error") return <TransactionsError />;
    if (nearby.status === "loading")
      return (
        <output>
          <span className="sr-only">Loading your bills</span>
          <Skeleton className="h-80" />
        </output>
      );

    const due = getBillsDue(bills, billPayments, month, today);
    const dueNextMonth = getBillsDueNextMonth(
      bills,
      billPayments,
      month,
      today,
    );
    const unpaid = due.filter(({ state }) => state !== "paid");
    const paidCount = due.length - unpaid.length;
    const toPay = unpaid.reduce((sum, { bill }) => sum + bill.amountInPaise, 0);

    return (
      <Sheet>
        <SheetSection>
          {due.length === 0 ? (
            <p className="text-muted">
              No bills are due in {formatMonth(month)}.
            </p>
          ) : (
            <>
              <h2 className="text-sm text-muted">
                {unpaid.length > 0 ? "Still to pay" : "All paid"} in{" "}
                {formatMonthName(month)}
              </h2>
              <p className="mt-1 text-3xl font-bold tracking-tight md:text-4xl">
                <Amount paise={toPay} />
              </p>
              <p className="mt-3 mb-1.5 text-sm text-muted">
                {paidCount} of {formatCount(due.length, "bill")} paid
              </p>
              <ProgressBar
                fraction={paidCount / due.length}
                className="bg-success"
              />
              <div className="mt-3">
                {renderStatuses(due, nearby.transactions)}
              </div>
            </>
          )}
        </SheetSection>
        {dueNextMonth.length > 0 && (
          <SheetSection>
            <SectionTitle>
              {`Comes this month, due in ${formatMonthName(addMonths(month, 1))}`}
            </SectionTitle>
            {renderStatuses(dueNextMonth, nearby.transactions)}
          </SheetSection>
        )}
        {pausedBills.length > 0 && (
          <SheetSection>
            <SectionTitle>Paused</SectionTitle>
            <ul className="divide-y divide-border">
              {pausedBills.map((bill) => (
                <BillRow
                  key={bill.id}
                  bill={bill}
                  detail="Not counted until you start it again"
                  menuItems={getMenuItems(bill)}
                />
              ))}
            </ul>
          </SheetSection>
        )}
      </Sheet>
    );
  }

  return (
    <>
      <PageHeader
        title="Monthly bills"
        description="Rent, electricity and other bills. See what's due, and mark it when you pay."
        action={
          bills.length > 0 && (
            <Button variant="secondary" onClick={() => setForm({})}>
              <Plus className="size-4" aria-hidden />
              Add bill
            </Button>
          )
        }
      />
      {renderContent()}
      {form && (
        <BillForm
          {...form}
          onSave={saveBill}
          onClose={() => setForm(undefined)}
        />
      )}
    </>
  );
}

export { BillsPage as Component };
