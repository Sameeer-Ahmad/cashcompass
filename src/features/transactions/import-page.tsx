import { doc, serverTimestamp, writeBatch } from "firebase/firestore";
import { CircleCheck, FileUp } from "lucide-react";
import { useState } from "react";
import { CategoryOptions } from "@/components/category-options";
import { PageHeader } from "@/components/layout/page-header";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormMessage } from "@/components/ui/form-message";
import { SelectField } from "@/components/ui/select-field";
import { Sheet, SheetSection } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { TextLink } from "@/components/ui/text-link";
import {
  decodeFile,
  fieldNames,
  fields,
  matchRefunds,
  maxFileSize,
  maxRows,
  readTable,
  readTransactions,
  removeDuplicates,
  type Columns,
  type Field,
  type MatchedRefund,
  type Table,
} from "@/features/transactions/import-file";
import { createRefund, deleteRefund } from "@/features/refunds/refund-data";
import { useUser } from "@/hooks/use-auth";
import { useMonth } from "@/hooks/use-month";
import { useTransactions } from "@/hooks/use-transactions";
import { useUserData } from "@/hooks/use-user-data";
import { isActive } from "@/lib/accounts";
import { cn } from "@/lib/cn";
import { formatDate, isMonth } from "@/lib/dates";
import { db, getNewId, getUserCollection } from "@/lib/firestore";
import { formatCount, getTryAgainText } from "@/lib/text";
import {
  getSign,
  getToAccountId,
  getTransactionTitle,
  type FormDetails,
  type Refund,
} from "@/lib/transactions";

const batchSize = 250;
// firestore.rules looks up every account in a batch, and may do only 20 lookups.
const accountsPerBatch = 8;
const previewCount = 8;
const problemCount = 20;

type SavedRefund = Pick<Refund, "id" | "refundOf" | "amountInPaise">;

type Progress =
  | { status: "choosing" }
  | { status: "saving"; added: number; total: number }
  | { status: "done"; ids: string[]; refunds: SavedRefund[]; month: string }
  | { status: "undoing" }
  | { status: "undone" };

function splitIntoBatches<Item extends { details: FormDetails }>(
  items: Item[],
) {
  const batches: Item[][] = [];
  let accounts = new Set<string | null>();
  for (const item of items) {
    const batch = batches.at(-1);
    accounts.add(item.details.accountId).add(getToAccountId(item.details));
    if (
      !batch ||
      batch.length === batchSize ||
      accounts.size > accountsPerBatch
    ) {
      batches.push([item]);
      accounts = new Set([
        item.details.accountId,
        getToAccountId(item.details),
      ]);
    } else batch.push(item);
  }
  return batches;
}

function checkOnline() {
  if (!navigator.onLine) throw new Error("offline");
}

async function readFile(file: File): Promise<Table | string> {
  if (file.size > maxFileSize) return "That file is too big. Use up to 5 MB.";
  const text = decodeFile(new Uint8Array(await file.arrayBuffer()));
  if (text === undefined)
    return "That isn't a CSV file. In Excel or Google Sheets, save it as CSV first.";
  const table = readTable(text);
  if (!table) return "We couldn't find any transactions in that file.";
  if (table.rows.length > maxRows)
    return `That file has more than ${maxRows} rows. Split it into smaller files.`;
  return table;
}

function ImportPage() {
  const { uid } = useUser();
  const { thisMonth } = useMonth();
  const { profile, categories, paymentMethods, goals, accounts } =
    useUserData();
  const [table, setTable] = useState<Table>();
  const [error, setError] = useState<string>();
  const [progress, setProgress] = useState<Progress>({ status: "choosing" });
  const [pickedCategories, setPickedCategories] = useState<
    Record<string, string>
  >({});
  const [paymentMethodId, setPaymentMethodId] = useState(paymentMethods[0].id);
  const [accountId, setAccountId] = useState("");

  const result =
    table &&
    readTransactions(table, {
      categories,
      paymentMethods,
      goals,
      accounts,
      payday: profile.payday,
      paymentMethodId,
      accountId: accountId || null,
      pickedCategories,
    });

  // Every month in the file, to find what was already added. A refund can be for
  // an expense from before that.
  const months =
    result &&
    [
      ...result.transactions.map(({ month }) => month),
      ...result.refunds.flatMap(({ month, refundFor }) => [
        month,
        refundFor.slice(0, 7),
      ]),
    ]
      .filter(isMonth)
      .toSorted();
  const existing = useTransactions(
    months?.length ? { from: months[0], to: months[months.length - 1] } : null,
  );
  const newTransactions =
    result && existing.status === "ready"
      ? removeDuplicates(result.transactions, existing.transactions)
      : undefined;
  const newRefunds =
    result && existing.status === "ready"
      ? removeDuplicates(result.refunds, existing.transactions)
      : [];
  const matchedRefunds =
    existing.status === "ready" && newTransactions
      ? matchRefunds(newRefunds, [...newTransactions, ...existing.transactions])
      : [];

  async function chooseFile(file?: File) {
    if (!file) return;
    setError(undefined);
    setTable(undefined);
    setPickedCategories({});
    setProgress({ status: "choosing" });
    const found = await readFile(file).catch(
      () => "We couldn't open that file. Please try again.",
    );
    if (typeof found === "string") setError(found);
    else setTable(found);
  }

  async function addAll(transactions: FormDetails[], refunds: MatchedRefund[]) {
    const collection = getUserCollection(uid, "transactions");
    const items = transactions.map((details) => ({
      details,
      id: getNewId(uid, "transactions"),
    }));
    const total = items.length + refunds.length;
    let added = 0;
    setError(undefined);
    setProgress({ status: "saving", added, total });

    function countAdded(count: number) {
      added += count;
      setProgress({ status: "saving", added, total });
    }

    try {
      for (const part of splitIntoBatches(items)) {
        checkOnline();
        const batch = writeBatch(db);
        for (const { id, details } of part)
          batch.set(doc(collection, id), {
            ...details,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        await batch.commit();
        countAdded(part.length);
      }

      const savedRefunds: SavedRefund[] = [];
      for (const { refund, expense } of refunds) {
        checkOnline();
        const { refundFor: _refundFor, ...details } = refund;
        const refundOf =
          "id" in expense
            ? expense.id
            : items.find((item) => item.details === expense)!.id;
        const id = getNewId(uid, "transactions");
        await createRefund(uid, id, {
          ...details,
          refundOf,
          categoryId: expense.categoryId,
        });
        savedRefunds.push({
          id,
          refundOf,
          amountInPaise: refund.amountInPaise,
        });
        countAdded(1);
      }

      const lastMonth = [
        ...transactions,
        ...refunds.map(({ refund }) => refund),
      ]
        .map(({ month }) => month)
        .toSorted()
        .at(-1);
      setProgress({
        status: "done",
        ids: items.map(({ id }) => id),
        refunds: savedRefunds,
        month: lastMonth ?? thisMonth,
      });
    } catch {
      setProgress({ status: "choosing" });
      setError(
        `${added} of ${formatCount(total, "transaction")} added. ${getTryAgainText()} Nothing is added twice.`,
      );
    }
  }

  async function undo(ids: string[], refunds: SavedRefund[], month: string) {
    const collection = getUserCollection(uid, "transactions");
    let left = refunds;
    setError(undefined);
    setProgress({ status: "undoing" });
    try {
      for (const refund of refunds) {
        checkOnline();
        await deleteRefund(uid, refund);
        left = left.slice(1);
      }
      for (let start = 0; start < ids.length; start += batchSize) {
        checkOnline();
        const batch = writeBatch(db);
        for (const id of ids.slice(start, start + batchSize))
          batch.delete(doc(collection, id));
        await batch.commit();
      }
      setProgress({ status: "undone" });
    } catch {
      setProgress({ status: "done", ids, refunds: left, month });
      setError("We couldn't undo all of it. Please try again.");
    }
  }

  function renderResult() {
    if (progress.status === "done")
      return (
        <Card className="grid justify-items-center gap-4 py-12 text-center">
          <CircleCheck className="size-8 text-success" aria-hidden />
          <output className="text-xl font-semibold">
            {formatCount(
              progress.ids.length + progress.refunds.length,
              "transaction",
            )}{" "}
            added
          </output>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <TextLink
              to={`/transactions${progress.month === thisMonth ? "" : `?month=${progress.month}`}`}
            >
              See your transactions
            </TextLink>
            <Button
              variant="secondary"
              onClick={() =>
                void undo(progress.ids, progress.refunds, progress.month)
              }
            >
              Undo
            </Button>
          </div>
        </Card>
      );
    if (progress.status === "saving" || progress.status === "undoing")
      return (
        <Card>
          <output>
            {progress.status === "undoing"
              ? "Removing them again…"
              : `Adding… ${progress.added} of ${progress.total}. Keep this page open.`}
          </output>
        </Card>
      );
    if (progress.status === "undone")
      return (
        <Card>
          <output>Undone. Nothing from that file is left.</output>
        </Card>
      );
    if (!table || !result) return null;

    return (
      <Sheet>
        <ColumnPicker
          table={table}
          onChange={(columns) => setTable({ ...table, columns })}
        />
        {(result.unknownCategories.length > 0 ||
          accounts.length > 0 ||
          result.transactions.some(({ type }) => type === "expense")) && (
          <SheetSection>
            <h2 className="text-lg font-semibold">Fill in what's missing</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <SelectField
                label="Paid with, when the file doesn't say"
                value={paymentMethodId}
                onChange={(event) => setPaymentMethodId(event.target.value)}
              >
                {paymentMethods.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </SelectField>
              {accounts.length > 0 && (
                <SelectField
                  label="Account, when the file doesn't say"
                  value={accountId}
                  onChange={(event) => setAccountId(event.target.value)}
                >
                  <option value="">No account</option>
                  {accounts.filter(isActive).map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </SelectField>
              )}
              {result.unknownCategories.map(
                ({ key, name, count, suggestedId }) => (
                  <SelectField
                    key={key}
                    label={`${name ? `Category for "${name}"` : "Category for rows without one"} (${count})`}
                    value={pickedCategories[key] ?? suggestedId}
                    onChange={(event) =>
                      setPickedCategories({
                        ...pickedCategories,
                        [key]: event.target.value,
                      })
                    }
                  >
                    <CategoryOptions
                      categories={categories.filter(
                        ({ isArchived }) => !isArchived,
                      )}
                    />
                  </SelectField>
                ),
              )}
            </div>
          </SheetSection>
        )}
        {result.unknownAccounts.length > 0 && (
          <SheetSection>
            <h2 className="text-lg font-semibold">
              Some accounts aren't in CashCompass
            </h2>
            <p className="mt-1 text-muted wrap-anywhere">
              {result.unknownAccounts.join(", ")}. Their transactions are added
              without an account. To keep the account, add it in{" "}
              <TextLink to="/accounts">Bank &amp; cash</TextLink> with the same
              name first.
            </p>
          </SheetSection>
        )}
        {result.problems.length > 0 && (
          <SheetSection>
            <h2 className="text-lg font-semibold">
              {formatCount(result.problems.length, "row")} will be left out
            </h2>
            <ul className="mt-2 divide-y divide-border text-sm">
              {result.problems
                .slice(0, problemCount)
                .map(({ row, reason }, index) => (
                  <li key={index} className="py-2.5 wrap-anywhere">
                    <span className="font-medium">{reason}</span>
                    <span className="block text-muted">{row}</span>
                  </li>
                ))}
            </ul>
            {result.problems.length > problemCount && (
              <p className="mt-2 text-sm text-muted">
                And {result.problems.length - problemCount} more.
              </p>
            )}
          </SheetSection>
        )}
        <SheetSection>{renderConfirmation()}</SheetSection>
      </Sheet>
    );
  }

  function renderConfirmation() {
    if (!result || result.transactions.length + result.refunds.length === 0)
      return (
        <p className="text-muted">
          There's nothing to add yet. Check that the right columns are picked.
        </p>
      );
    if (existing.status === "error")
      return (
        <div role="alert">
          <p>We couldn't check what you already have, so nothing was added.</p>
          <Button
            variant="secondary"
            onClick={() => window.location.reload()}
            className="mt-4"
          >
            Try again
          </Button>
        </div>
      );
    if (!newTransactions) return <Skeleton className="h-40" />;

    const newItems = [
      ...newTransactions,
      ...matchedRefunds.map(({ refund, expense: { categoryId } }) => ({
        ...refund,
        categoryId,
        refundOf: "",
      })),
    ];
    const duplicateCount =
      result.transactions.length -
      newTransactions.length +
      result.refunds.length -
      newRefunds.length;
    const unmatchedCount = newRefunds.length - matchedRefunds.length;
    return (
      <>
        <h2 className="text-lg font-semibold">
          {newItems.length > 0 &&
            `${formatCount(newItems.length, "transaction")} to add`}
          {newItems.length === 0 &&
            (unmatchedCount > 0
              ? "Nothing to add"
              : "You already have all of these")}
        </h2>
        {duplicateCount > 0 && newItems.length > 0 && (
          <p className="mt-1 text-sm text-muted">
            {duplicateCount} already there, so{" "}
            {duplicateCount === 1 ? "it" : "they"} won't be added again.
          </p>
        )}
        {unmatchedCount > 0 && (
          <p className="mt-1 text-sm text-muted">
            {formatCount(unmatchedCount, "refund")} will be left out, because we
            can't find the expense{" "}
            {unmatchedCount === 1 ? "it's for" : "they're for"}, or it's already
            refunded.
          </p>
        )}
        {newItems.length > 0 && (
          <>
            <ul className="mt-3 divide-y divide-border tabular-nums">
              {newItems.slice(0, previewCount).map((transaction, index) => (
                <li key={index} className="flex items-center gap-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block wrap-anywhere font-medium">
                      {getTransactionTitle(transaction, categories)}
                    </span>
                    <span className="block wrap-anywhere text-sm text-muted">
                      {[formatDate(transaction.date), transaction.note]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  <span
                    className={cn(
                      "font-semibold",
                      getSign(transaction, categories) === "+" &&
                        "text-success",
                    )}
                  >
                    {getSign(transaction, categories)}
                    <Amount paise={transaction.amountInPaise} exact />
                  </span>
                </li>
              ))}
            </ul>
            {newItems.length > previewCount && (
              <p className="mt-2 text-sm text-muted">
                And {newItems.length - previewCount} more.
              </p>
            )}
            <Button
              onClick={() => void addAll(newTransactions, matchedRefunds)}
              className="mt-5"
            >
              Add {formatCount(newItems.length, "transaction")}
            </Button>
          </>
        )}
      </>
    );
  }

  const isBusy = progress.status === "saving" || progress.status === "undoing";

  return (
    <>
      <PageHeader
        title="Add from a file"
        description="Add a bank statement or a file you downloaded from CashCompass."
      />
      <Card>
        <label className="flex min-h-32 cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-border-strong p-4 text-center hover:bg-foreground/5 has-disabled:cursor-not-allowed has-disabled:opacity-50 has-focus-visible:outline-2 has-focus-visible:-outline-offset-2 has-focus-visible:outline-brand">
          <FileUp className="size-6 text-muted" aria-hidden />
          <span className="font-semibold">
            {table ? "Choose another file" : "Choose a CSV file"}
          </span>
          <span className="text-sm text-muted">
            It's read on this device. Nothing is added until you confirm.
          </span>
          <input
            type="file"
            accept=".csv,.tsv,.txt,text/csv"
            disabled={isBusy}
            onChange={(event) => {
              void chooseFile(event.target.files?.[0]);
              // Lets them pick the same file again after changing it.
              event.target.value = "";
            }}
            className="sr-only"
          />
        </label>
      </Card>
      {error && <FormMessage>{error}</FormMessage>}
      {renderResult()}
    </>
  );
}

function ColumnPicker({
  table,
  onChange,
}: {
  table: Table;
  onChange: (columns: Columns) => void;
}) {
  const { headers, rows, columns } = table;

  function changeColumn(field: Field, text: string) {
    onChange({ ...columns, [field]: text === "" ? undefined : Number(text) });
  }

  return (
    <SheetSection>
      <h2 className="text-lg font-semibold">Check the columns</h2>
      <p className="mt-1 text-sm text-muted">
        We found {formatCount(rows.length, "row")}. Change a column if we
        guessed it wrong.
      </p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {fieldNames.map((field) => (
          <SelectField
            key={field}
            label={fields[field].label}
            value={columns[field] ?? ""}
            onChange={(event) => changeColumn(field, event.target.value)}
          >
            <option value="">Not in the file</option>
            {headers.map((header, index) => (
              <option key={index} value={index}>
                {header || `Column ${index + 1}`}
              </option>
            ))}
          </SelectField>
        ))}
      </div>
    </SheetSection>
  );
}

export { ImportPage as Component };
