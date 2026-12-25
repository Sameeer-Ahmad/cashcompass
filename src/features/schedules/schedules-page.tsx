import {
  CalendarCheck2,
  CalendarSync,
  Check,
  Ellipsis,
  History,
  Pause,
  Pencil,
  Play,
  Plus,
  SkipForward,
  Trash2,
  type LucideIcon,
} from "lucide-react";
import { Fragment, useState, type ReactNode } from "react";
import { PageHeader } from "@/components/layout/page-header";
import { TransactionBadge } from "@/components/transactions/transaction-badge";
import { Amount } from "@/components/ui/amount";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Menu } from "@/components/ui/menu";
import { SectionTitle } from "@/components/ui/section-title";
import { Sheet, SheetSection } from "@/components/ui/sheet";
import { PastDatesDialog } from "@/features/schedules/past-dates-dialog";
import { ScheduleForm } from "@/features/schedules/schedule-form";
import { useScheduleActions } from "@/features/schedules/use-schedule-actions";
import { useUserData } from "@/hooks/use-user-data";
import { getDueLabel } from "@/lib/bills";
import { cn } from "@/lib/cn";
import { addDays, formatDate, formatDay, getToday } from "@/lib/dates";
import {
  frequencies,
  getNextDate,
  getOpenOccurrences,
  type Occurrence,
  type Schedule,
} from "@/lib/schedules";
import { getSign } from "@/lib/transactions";

const daysAhead = 30;
const shortListLength = 5;

function SchedulesPage() {
  const { schedules, occurrences } = useUserData();
  const { saveSchedule, setActive, remove, confirm, skip } =
    useScheduleActions();
  const [form, setForm] = useState<{ schedule?: Schedule }>();
  const [pastDatesOf, setPastDatesOf] = useState<Schedule>();
  const today = getToday();

  function renderContent() {
    if (schedules.length === 0)
      return (
        <Card>
          <EmptyState
            icon={CalendarSync}
            title="Stop typing the same things again"
            description="Add what repeats, such as your salary or a subscription. When a date comes, you just say if it happened."
            action={
              <Button onClick={() => setForm({})}>
                Add repeating transaction
              </Button>
            }
          />
        </Card>
      );

    const open = getOpenOccurrences(
      schedules,
      occurrences,
      today,
      addDays(today, daysAhead),
    );
    const waiting = open.filter(({ date }) => date <= today);
    const comingUp = open.filter(({ date }) => date > today);
    const firstOfEach = comingUp.filter(
      ({ schedule }, index) =>
        comingUp.findIndex((other) => other.schedule.id === schedule.id) ===
        index,
    );

    return (
      <Sheet>
        {waiting.length > 0 && (
          <SheetSection>
            <h2 className="text-lg font-semibold">Did these happen?</h2>
            <p className="text-sm text-muted">
              Add the ones that happened. You can change the amount and date
              first.
            </p>
            <OccurrenceList
              occurrences={waiting}
              shortList={waiting.slice(0, shortListLength)}
              renderRow={(occurrence) => (
                <Row
                  schedule={occurrence.schedule}
                  detail={
                    <span
                      className={cn(
                        "font-semibold",
                        occurrence.date < today
                          ? "text-danger"
                          : "text-warning",
                      )}
                    >
                      {getDueLabel(occurrence.date, today)}
                    </span>
                  }
                  action={
                    <div className="flex gap-2 max-sm:grid max-sm:grid-cols-2">
                      <Button
                        variant="secondary"
                        aria-label={`Skip ${occurrence.schedule.name} on ${formatDate(occurrence.date)}`}
                        onClick={() => skip(occurrence)}
                      >
                        Skip
                      </Button>
                      <Button
                        aria-label={`Add ${occurrence.schedule.name} on ${formatDate(occurrence.date)}`}
                        onClick={() => confirm(occurrence)}
                      >
                        Add
                      </Button>
                    </div>
                  }
                />
              )}
            />
          </SheetSection>
        )}
        <SheetSection>
          <SectionTitle>{`Next ${daysAhead} days`}</SectionTitle>
          {comingUp.length === 0 ? (
            <p className="text-muted">Nothing is coming up.</p>
          ) : (
            <>
              <Expected occurrences={comingUp} />
              <OccurrenceList
                occurrences={comingUp}
                shortList={firstOfEach.slice(0, shortListLength)}
                renderRow={(occurrence) => (
                  <Row
                    schedule={occurrence.schedule}
                    detail={formatDay(occurrence.date, today)}
                    menuItems={[
                      {
                        label: "Add it now",
                        icon: Check,
                        onSelect: () => confirm(occurrence),
                      },
                      {
                        label: "Skip this one",
                        icon: SkipForward,
                        onSelect: () => skip(occurrence),
                      },
                    ]}
                  />
                )}
              />
            </>
          )}
        </SheetSection>
        <SheetSection>
          <SectionTitle>Everything that repeats</SectionTitle>
          <ul className="-mt-2 divide-y divide-border">
            {schedules.map((schedule) => (
              <Row
                key={schedule.id}
                schedule={schedule}
                detail={`${frequencies[schedule.frequency]} · ${getStatus(schedule)}`}
                isMuted={!schedule.isActive}
                menuItems={[
                  {
                    label: "Edit",
                    icon: Pencil,
                    onSelect: () => setForm({ schedule }),
                  },
                  {
                    label: "Past dates",
                    icon: History,
                    onSelect: () => setPastDatesOf(schedule),
                  },
                  schedule.isActive
                    ? {
                        label: "Pause",
                        icon: Pause,
                        onSelect: () => setActive(schedule, false),
                      }
                    : {
                        label: "Start again",
                        icon: Play,
                        onSelect: () => setActive(schedule, true),
                      },
                  {
                    label: "Delete",
                    icon: Trash2,
                    onSelect: () => remove(schedule),
                  },
                ]}
              />
            ))}
          </ul>
        </SheetSection>
      </Sheet>
    );
  }

  function getStatus(schedule: Schedule) {
    if (!schedule.isActive) return "Paused";
    const next = getNextDate(schedule, occurrences, today);
    if (next) return `Next on ${formatDate(next)}`;
    return schedule.endDate
      ? `Ended on ${formatDate(schedule.endDate)}`
      : "No more dates";
  }

  return (
    <>
      <PageHeader
        title="Repeating transactions"
        description="Things that repeat, like your salary or an SIP. We ask you on the day, so you don't type them again."
        action={
          schedules.length > 0 && (
            <Button variant="secondary" onClick={() => setForm({})}>
              <Plus className="size-4" aria-hidden />
              Add
            </Button>
          )
        }
      />
      {renderContent()}
      {form && (
        <ScheduleForm
          {...form}
          onSave={(details) => saveSchedule(details, form.schedule)}
          onClose={() => setForm(undefined)}
        />
      )}
      {pastDatesOf && (
        <PastDatesDialog
          schedule={pastDatesOf}
          onClose={() => setPastDatesOf(undefined)}
        />
      )}
    </>
  );
}

function Expected({ occurrences }: { occurrences: Occurrence[] }) {
  const sum = (type: Schedule["type"]) =>
    occurrences
      .filter(({ schedule }) => schedule.type === type)
      .reduce((total, { schedule }) => total + schedule.amountInPaise, 0);

  return (
    <div className="-mt-2 mb-2 flex flex-wrap items-end justify-between gap-x-10 gap-y-3 border-b border-border pb-4 tabular-nums">
      <dl className="flex gap-10">
        <div>
          <dt className="text-sm text-muted">Coming in</dt>
          <dd className="text-xl font-bold tracking-tight">
            <Amount paise={sum("income")} />
          </dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Going out</dt>
          <dd className="text-xl font-bold tracking-tight">
            <Amount paise={sum("expense")} />
          </dd>
        </div>
      </dl>
      <p className="flex items-center gap-2 text-sm text-muted">
        <CalendarCheck2 className="size-4 shrink-0" aria-hidden />
        Not in your totals until you add them
      </p>
    </div>
  );
}

function OccurrenceList({
  occurrences,
  shortList,
  renderRow,
}: {
  occurrences: Occurrence[];
  shortList: Occurrence[];
  renderRow: (occurrence: Occurrence) => ReactNode;
}) {
  const [showAll, setShowAll] = useState(false);
  const shown = showAll ? occurrences : shortList;

  return (
    <>
      <ul className="divide-y divide-border">
        {shown.map((occurrence) => (
          <Fragment key={`${occurrence.schedule.id} ${occurrence.date}`}>
            {renderRow(occurrence)}
          </Fragment>
        ))}
      </ul>
      {occurrences.length > shown.length && (
        <Button
          variant="link"
          className="px-0"
          onClick={() => setShowAll(true)}
        >
          Show all {occurrences.length}
        </Button>
      )}
    </>
  );
}

type RowProps = {
  schedule: Schedule;
  detail: ReactNode;
  isMuted?: boolean;
  action?: ReactNode;
  menuItems?: { label: string; icon: LucideIcon; onSelect: () => void }[];
};

function Row({ schedule, detail, isMuted, action, menuItems }: RowProps) {
  const { categories, accounts } = useUserData();
  const sign = getSign(schedule, categories);
  const getAccountName = (id: string | null) =>
    accounts.find((account) => account.id === id)?.name;
  const from = getAccountName(schedule.accountId);
  const place =
    schedule.type === "transfer"
      ? `${from} to ${getAccountName(schedule.toAccountId)}`
      : from;

  return (
    <li
      className={cn(
        "flex flex-wrap items-center gap-x-3 py-3 tabular-nums",
        isMuted && "opacity-70",
      )}
    >
      <TransactionBadge transaction={schedule} />
      <div className="min-w-0 flex-1">
        <p className="wrap-anywhere font-medium">{schedule.name}</p>
        <p className="text-sm text-muted wrap-anywhere">
          {detail}
          {place && ` · ${place}`}
        </p>
      </div>
      <p className={cn("font-semibold", sign === "+" && "text-success")}>
        {sign}
        <Amount paise={schedule.amountInPaise} exact />
      </p>
      {action && (
        <div className="max-sm:w-full max-sm:pt-2 max-sm:pl-13">{action}</div>
      )}
      {menuItems && (
        <Menu
          label={`More for ${schedule.name}`}
          trigger={<Ellipsis className="size-5 text-muted" aria-hidden />}
          items={menuItems}
          className="-mr-3"
        />
      )}
    </li>
  );
}

export { SchedulesPage as Component };
