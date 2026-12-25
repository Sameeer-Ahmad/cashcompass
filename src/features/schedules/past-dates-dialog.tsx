import { CircleCheck, SkipForward } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { useScheduleActions } from "@/features/schedules/use-schedule-actions";
import { useUserData } from "@/hooks/use-user-data";
import { formatDate } from "@/lib/dates";
import type { Schedule } from "@/lib/schedules";

type PastDatesDialogProps = { schedule: Schedule; onClose: () => void };

export function PastDatesDialog({ schedule, onClose }: PastDatesDialogProps) {
  const { occurrences } = useUserData();
  const { unskip } = useScheduleActions();
  const own = occurrences
    .filter(({ scheduleId }) => scheduleId === schedule.id)
    .toSorted((a, b) => b.date.localeCompare(a.date));

  return (
    <Dialog title={`Past dates of ${schedule.name}`} onClose={onClose}>
      <div className="min-h-0 flex-1 overflow-y-auto p-4 md:p-6">
        {own.length === 0 ? (
          <p className="text-muted">
            Nothing yet. The dates you add or skip show up here.
          </p>
        ) : (
          <>
            <p className="text-sm text-muted">
              To take back a date you added, delete its transaction. We'll ask
              you about it again.
            </p>
            <ul className="mt-2 divide-y divide-border">
              {own.map(({ id, date, status }) => (
                <li key={id} className="flex min-h-14 items-center gap-3">
                  {status === "done" ? (
                    <CircleCheck className="size-5 text-success" aria-hidden />
                  ) : (
                    <SkipForward className="size-5 text-muted" aria-hidden />
                  )}
                  <p className="flex-1">
                    <span className="font-medium">{formatDate(date)}</span>{" "}
                    <span className="text-sm text-muted">
                      {status === "done" ? "Added" : "Skipped"}
                    </span>
                  </p>
                  {status === "skipped" && (
                    <Button
                      variant="link"
                      aria-label={`Bring back ${formatDate(date)}`}
                      onClick={() => unskip(id)}
                      className="px-0"
                    >
                      Bring back
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </Dialog>
  );
}
