import {
  ArrowLeftRight,
  EyeOff,
  Eye,
  Ellipsis,
  Landmark,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { AccountBadge } from "@/components/account-badge";
import { PageHeader } from "@/components/layout/page-header";
import { TransactionsError } from "@/components/transactions/month-messages";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Menu } from "@/components/ui/menu";
import { Skeleton } from "@/components/ui/skeleton";
import { AccountBalance } from "@/features/accounts/account-balance";
import { AccountForm } from "@/features/accounts/account-form";
import { useAccountActions } from "@/features/accounts/use-account-actions";
import { useAccountTransactions } from "@/hooks/use-account-transactions";
import { useTransactionDialog } from "@/hooks/use-transaction-dialog";
import { useUserData } from "@/hooks/use-user-data";
import {
  accountTypes,
  getAccountTotals,
  getBalance,
  isActive,
  type Account,
  type AccountDetails,
} from "@/lib/accounts";
import { formatDate, getToday } from "@/lib/dates";
import { formatCount } from "@/lib/text";
import { getToAccountId, type Transaction } from "@/lib/transactions";

function AccountsPage() {
  const { accounts } = useUserData();
  const list = useAccountTransactions();
  const { saveAccount, renderArchiving, startArchiving, restore, remove } =
    useAccountActions();
  const { openNew } = useTransactionDialog();
  const [form, setForm] = useState<{ account?: Account }>();
  const today = getToday();
  const active = accounts.filter(isActive);
  const archived = accounts.filter((account) => !isActive(account));

  function renderContent() {
    if (accounts.length === 0)
      return (
        <Card>
          <EmptyState
            icon={Landmark}
            title="See all your money in one place"
            description="Add your bank accounts, cash, wallets and credit cards. You enter the balances yourself, so nothing connects to your bank."
            action={<Button onClick={() => setForm({})}>Add account</Button>}
          />
        </Card>
      );
    if (list.status === "error") return <TransactionsError />;
    if (list.status === "loading")
      return (
        <output className="grid gap-6">
          <span className="sr-only">Loading your accounts</span>
          <Skeleton className="h-44" />
          <Skeleton className="h-60" />
        </output>
      );

    const { transactions } = list;
    return (
      <>
        {active.length > 0 && (
          <Summary {...getAccountTotals(active, transactions, today)} />
        )}
        {[false, true].map((isCard) => {
          const group = active.filter(
            ({ type }) => (type === "card") === isCard,
          );
          if (group.length === 0) return null;
          return (
            <section key={String(isCard)}>
              <h2 className="mb-3 text-lg font-semibold">
                {isCard ? "Credit cards" : "Bank, cash and wallets"}
              </h2>
              <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2 xl:grid-cols-3">
                {group.map((account) => {
                  const balance = getBalance(account, transactions, today);
                  return (
                    <AccountCard
                      key={account.id}
                      account={account}
                      balance={balance}
                      onPay={
                        isCard && balance < 0 && active.length > 1
                          ? () =>
                              openNew({
                                kind: "transfer",
                                toAccountId: account.id,
                                amountInPaise: -balance,
                              })
                          : undefined
                      }
                      onEdit={() => setForm({ account })}
                      onArchive={() => startArchiving(account, balance)}
                      onDelete={() => void remove(account, balance)}
                    />
                  );
                })}
              </ul>
              {isCard && group.length === active.length && (
                <p className="mt-3 text-sm text-muted">
                  Add the account you pay your card from, so you can record
                  paying it back.
                </p>
              )}
            </section>
          );
        })}
        <WithoutAccount accounts={active} transactions={transactions} />
        {archived.length > 0 && (
          <Card>
            <h2 className="text-lg font-semibold">Hidden</h2>
            <p className="mb-2 text-sm text-muted">
              Not counted in your totals. Their transactions are still here.
            </p>
            <ul>
              {archived.map((account) => (
                <li
                  key={account.id}
                  className="flex min-h-14 items-center gap-3"
                >
                  <Link
                    to={`/accounts/${account.id}`}
                    className="-ml-2 flex min-w-0 flex-1 items-center gap-3 rounded-lg px-2 py-2 hover:bg-foreground/5"
                  >
                    <AccountBadge account={account} />
                    <span className="wrap-anywhere font-medium">
                      {account.name}
                    </span>
                  </Link>
                  <Button
                    variant="secondary"
                    aria-label={`Bring back ${account.name}`}
                    onClick={() => restore(account)}
                  >
                    <Eye className="size-4" aria-hidden />
                    Bring back
                  </Button>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </>
    );
  }

  return (
    <>
      <PageHeader
        title="Bank & cash"
        description="How much is in your bank, wallet and cash, and what you owe on cards."
        action={
          accounts.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {active.length > 1 && (
                <Button
                  variant="secondary"
                  onClick={() => openNew({ kind: "transfer" })}
                >
                  <ArrowLeftRight className="size-4" aria-hidden />
                  Move money
                </Button>
              )}
              <Button variant="secondary" onClick={() => setForm({})}>
                <Plus className="size-4" aria-hidden />
                Add account
              </Button>
            </div>
          )
        }
      />
      {renderContent()}
      {form && (
        <AccountForm
          {...form}
          onSave={(details: AccountDetails) =>
            saveAccount(details, form.account)
          }
          onClose={() => setForm(undefined)}
        />
      )}
      {renderArchiving()}
    </>
  );
}

function Summary({
  assets,
  owed,
  net,
}: {
  assets: number;
  owed: number;
  net: number;
}) {
  return (
    <section className="grid animate-rise gap-6 rounded-2xl bg-linear-to-br from-hero to-hero-end p-4 text-hero-foreground shadow-xs md:p-8 lg:grid-cols-[1fr_auto] lg:items-end lg:gap-12">
      <div className="min-w-0">
        <h2 className="text-hero-muted">Your money after paying cards</h2>
        <p className="mt-1 text-4xl font-bold tracking-tight wrap-anywhere md:text-5xl">
          <Amount paise={net} />
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-6 md:gap-10">
        <div className="min-w-0">
          <dt className="text-sm text-hero-muted">You have</dt>
          <dd className="text-lg font-semibold wrap-anywhere md:text-xl">
            <Amount paise={assets} />
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="text-sm text-hero-muted">You owe on cards</dt>
          <dd className="text-lg font-semibold wrap-anywhere md:text-xl">
            <Amount paise={owed} />
          </dd>
        </div>
      </dl>
    </section>
  );
}

function AccountCard({
  account,
  balance,
  onPay,
  onEdit,
  onArchive,
  onDelete,
}: {
  account: Account;
  balance: number;
  onPay?: () => void;
  onEdit: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const { id, name, type, description } = account;

  return (
    <li className="relative animate-rise rounded-2xl border border-border bg-card shadow-xs transition-colors hover:border-border-strong">
      <Link
        to={`/accounts/${id}`}
        className="grid h-full grid-cols-1 content-between gap-6 rounded-2xl p-4 md:p-5"
      >
        <span className="flex min-w-0 items-center gap-3 pr-10">
          <AccountBadge account={account} />
          <span className="min-w-0">
            <span className="block wrap-anywhere font-semibold">{name}</span>
            <span className="block wrap-anywhere text-sm text-muted">
              {description || accountTypes[type].label}
            </span>
          </span>
        </span>
        <AccountBalance type={type} balance={balance} className="text-2xl" />
      </Link>
      <div className="absolute top-2 right-2 md:top-3 md:right-3">
        <Menu
          label={`More for ${name}`}
          trigger={<Ellipsis className="size-5 text-muted" aria-hidden />}
          items={[
            ...(onPay
              ? [
                  {
                    label: "Pay it back",
                    icon: ArrowLeftRight,
                    onSelect: onPay,
                  },
                ]
              : []),
            { label: "Edit", icon: Pencil, onSelect: onEdit },
            { label: "Hide", icon: EyeOff, onSelect: onArchive },
            { label: "Delete", icon: Trash2, onSelect: onDelete },
          ]}
        />
      </div>
    </li>
  );
}

function WithoutAccount({
  accounts,
  transactions,
}: {
  accounts: Account[];
  transactions: Transaction[];
}) {
  const [from] = accounts.map(({ openingDate }) => openingDate).toSorted();
  const found = transactions.filter(
    (transaction) =>
      transaction.accountId === null &&
      getToAccountId(transaction) === null &&
      transaction.date >= from,
  );
  if (!from || found.length === 0) return null;

  const dates = found.map(({ date }) => date);
  const to = dates.toSorted().at(-1);
  return (
    <Card className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
      <div className="min-w-0">
        <h2 className="font-semibold">
          {formatCount(found.length, "transaction")} without an account
        </h2>
        <p className="text-sm text-muted">
          They're from {formatDate(from)} or later, and don't change any balance
          yet.
        </p>
      </div>
      <Link
        to="/transactions"
        state={{ accountId: "none", dates: { from, to } }}
        className="inline-flex min-h-11 items-center rounded-lg bg-primary/10 px-4 text-sm font-semibold text-link transition hover:bg-primary/15"
      >
        Set their account
      </Link>
    </Card>
  );
}

export { AccountsPage as Component };
