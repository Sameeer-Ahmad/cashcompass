import {
  ArrowLeftRight,
  EyeOff,
  Eye,
  ChevronLeft,
  Ellipsis,
  Landmark,
  Pencil,
  Trash2,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router";
import { AccountBadge } from "@/components/account-badge";
import { PageHeader } from "@/components/layout/page-header";
import { TransactionsError } from "@/components/transactions/month-messages";
import { TransactionColumns } from "@/components/transactions/transaction-row";
import { Amount } from "@/components/ui/amount";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Menu } from "@/components/ui/menu";
import { Sheet, SheetSection } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { TextLink } from "@/components/ui/text-link";
import { AccountBalance } from "@/features/accounts/account-balance";
import { AccountForm } from "@/features/accounts/account-form";
import { useAccountActions } from "@/features/accounts/use-account-actions";
import { TransactionDay } from "@/features/transactions/transaction-days";
import { useAccountTransactions } from "@/hooks/use-account-transactions";
import { useMonth } from "@/hooks/use-month";
import { useTransactionDialog } from "@/hooks/use-transaction-dialog";
import { useUserData } from "@/hooks/use-user-data";
import {
  accountTypes,
  getBalance,
  getBalanceChange,
  getStatement,
  isActive,
  type Account,
} from "@/lib/accounts";
import {
  formatDate,
  formatMonth,
  formatMonthName,
  formatShortDate,
  getFirstDay,
  getLastDay,
} from "@/lib/dates";
import { groupByDay, type Transaction } from "@/lib/transactions";

function AccountPage() {
  const { accountId } = useParams();
  const { month, today, monthSearch } = useMonth();
  const { accounts } = useUserData();
  const navigate = useNavigate();
  const list = useAccountTransactions(month);
  const { saveAccount, renderArchiving, startArchiving, restore, remove } =
    useAccountActions();
  const { openNew } = useTransactionDialog();
  const [isEditing, setIsEditing] = useState(false);
  const account = accounts.find(({ id }) => id === accountId);

  if (!account)
    return (
      <>
        <PageHeader title="Account not found" />
        <Card>
          <EmptyState
            icon={Landmark}
            title="This account isn't here any more"
            description="It may have been deleted."
            action={<TextLink to="/accounts">See your accounts</TextLink>}
          />
        </Card>
      </>
    );

  function renderContent(account: Account) {
    if (list.status === "error") return <TransactionsError />;
    if (list.status === "loading")
      return (
        <output className="grid gap-6">
          <span className="sr-only">Loading this account</span>
          <Skeleton className="h-64" />
          <Skeleton className="h-80" />
        </output>
      );

    const own = list.transactions.filter(
      (transaction) => getBalanceChange(transaction, account.id) !== 0,
    );
    return (
      <>
        <Sheet>
          <SheetSection className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 tabular-nums">
            <div className="flex min-w-0 items-center gap-4">
              <AccountBadge account={account} />
              <AccountBalance
                type={account.type}
                balance={getBalance(account, own, today)}
                className="text-2xl proportional-nums md:text-3xl"
              />
            </div>
            <p className="text-xs text-muted">
              {account.type === "card" ? "Owed" : "Had"}{" "}
              <span className="font-semibold text-foreground">
                <Amount
                  paise={toShown(account, account.openingBalanceInPaise)}
                  exact
                />
              </span>
              <br />
              at the start of {formatDate(account.openingDate)}
            </p>
          </SheetSection>
          <SheetSection>
            <Statement
              account={account}
              transactions={own}
              month={month}
              today={today}
            />
          </SheetSection>
        </Sheet>
        <History
          account={account}
          transactions={own}
          month={month}
          today={today}
        />
      </>
    );
  }

  const isCard = account.type === "card";
  const canTransfer = isActive(account) && accounts.filter(isActive).length > 1;
  const balance =
    list.status === "ready" ? getBalance(account, list.transactions, today) : 0;

  return (
    <>
      <div className="grid gap-1">
        <TextLink to="/accounts" className="-ml-1 justify-self-start gap-1">
          <ChevronLeft className="size-4" aria-hidden />
          Bank & Cash
        </TextLink>
        <PageHeader
          title={account.name}
          description={account.description || accountTypes[account.type].label}
          action={
            <Menu
              label={`More for ${account.name}`}
              trigger={<Ellipsis className="size-5 text-muted" aria-hidden />}
              items={[
                ...(canTransfer
                  ? [
                      {
                        label: isCard ? "Pay it back" : "Move money from here",
                        icon: ArrowLeftRight,
                        onSelect: () =>
                          openNew({
                            kind: "transfer",
                            [isCard ? "toAccountId" : "accountId"]: account.id,
                          }),
                      },
                    ]
                  : []),
                {
                  label: "Edit",
                  icon: Pencil,
                  onSelect: () => setIsEditing(true),
                },
                isActive(account)
                  ? {
                      label: "Hide",
                      icon: EyeOff,
                      disabled: list.status !== "ready",
                      onSelect: () => startArchiving(account, balance),
                    }
                  : {
                      label: "Bring back",
                      icon: Eye,
                      onSelect: () => restore(account),
                    },
                {
                  label: "Delete",
                  icon: Trash2,
                  onSelect: async () => {
                    if (await remove(account, balance))
                      await navigate(`/accounts${monthSearch}`);
                  },
                },
              ]}
            />
          }
        />
      </div>
      {renderContent(account)}
      {isEditing && (
        <AccountForm
          account={account}
          onSave={(details) => saveAccount(details, account)}
          onClose={() => setIsEditing(false)}
        />
      )}
      {renderArchiving()}
    </>
  );
}

// What's owed on a card is shown without a minus.
function toShown({ type }: Account, balance: number) {
  return type === "card" ? 0 - balance : balance;
}

type MonthProps = {
  account: Account;
  transactions: Transaction[];
  month: string;
  today: string;
};

function Statement({ account, transactions, month, today }: MonthProps) {
  const statement = getStatement(account, transactions, month, today);
  if (!statement)
    return (
      <p className="text-muted">
        {getFirstDay(month) > today
          ? `${formatMonth(month)} hasn't started yet.`
          : `The balance isn't known before ${formatDate(account.openingDate)}, when this account starts.`}
      </p>
    );

  const { from, start, moneyIn, moneyOut, end } = statement;
  const monthName = formatMonthName(month);
  const isCard = account.type === "card";
  const prefix = isCard ? "Owed at the start of" : "Start of";
  const isOver = getLastDay(month) <= today;
  const endLabel = isCard ? "Owed at the end" : `End of ${monthName}`;
  return (
    <dl className="flex flex-wrap gap-x-4 gap-y-5 tabular-nums">
      <Stat
        label={
          from === getFirstDay(month)
            ? `${prefix} ${monthName}`
            : `${prefix} ${formatShortDate(from)}`
        }
      >
        <Amount paise={toShown(account, start)} exact />
      </Stat>
      <Stat label={isCard ? "Paid back" : "Money in"}>
        <Amount paise={moneyIn} exact />
      </Stat>
      <Stat label={isCard ? "Bought" : "Money out"}>
        <Amount paise={moneyOut} exact />
      </Stat>
      <Stat label={isOver ? endLabel : "Now"}>
        <Amount paise={toShown(account, end)} exact />
      </Stat>
    </dl>
  );
}

function Stat({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex-1 basis-2/5 lg:basis-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="text-base font-semibold whitespace-nowrap">{children}</dd>
    </div>
  );
}

function History({ account, transactions, month, today }: MonthProps) {
  const from = getFirstDay(month);
  const to = getLastDay(month);
  const shown = transactions.filter(({ date }) => date >= from && date <= to);
  const { openingDate } = account;
  const hasEarlier = shown.some(({ date }) => date < openingDate);
  const hasLater = shown.some(({ date }) => date > today);

  if (shown.length === 0)
    return (
      <Card className="py-12 text-center text-muted">
        Nothing in {formatMonth(month)}
      </Card>
    );
  return (
    <Card className="grid grid-cols-1 px-2 py-2 md:px-4 md:py-3">
      {(hasEarlier || hasLater) && (
        <p className="px-2 py-2 text-xs text-muted">
          {hasEarlier &&
            `Transactions before ${formatDate(openingDate)} are already counted in the starting balance. `}
          {hasLater && "Later ones change the balance once their day comes."}
        </p>
      )}
      <TransactionColumns />
      {groupByDay(shown).map(([date, transactions]) => (
        <TransactionDay
          key={date}
          date={date}
          today={today}
          transactions={transactions}
          accountId={account.id}
        />
      ))}
    </Card>
  );
}

export { AccountPage as Component };
