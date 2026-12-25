import { DateField } from "@/components/date-picker";
import { SelectField } from "@/components/ui/select-field";
import { useMonth } from "@/hooks/use-month";
import type { PeriodChoice } from "@/hooks/use-period";
import { useUserData } from "@/hooks/use-user-data";
import { formatMonth, formatShortMonth, getMonth } from "@/lib/dates";
import { getMonthPeriods, getYearLabel, type PeriodId } from "@/lib/period";

export function PeriodPicker({ choice }: { choice: PeriodChoice }) {
  const { month } = useMonth();
  const { weekStart } = useUserData().profile;
  const { periodId, setPeriodId, customDates, setCustomDates } = choice;
  const labels = {
    month: formatMonth(month),
    last3: "Last 3 months",
    last6: "Last 6 months",
    last9: "Last 9 months",
    q1: "Q1",
    q2: "Q2",
    q3: "Q3",
    q4: "Q4",
    year: getYearLabel(month),
  };
  const periods = getMonthPeriods(month);

  return (
    <div className="flex flex-wrap items-end gap-3 max-sm:w-full">
      <div className="w-full sm:w-72">
        <SelectField
          label="Which dates"
          hideLabel
          className="text-sm font-medium"
          value={periodId}
          onChange={(event) => setPeriodId(event.target.value as PeriodId)}
        >
          {Object.entries(periods).map(([id, period]) => {
            const label = labels[id as keyof typeof labels];
            const from = formatShortMonth(getMonth(period.from));
            const to = formatShortMonth(getMonth(period.to));
            return (
              <option key={id} value={id}>
                {id === "month"
                  ? label
                  : `${label} (${from} to ${to} ${period.to.slice(0, 4)})`}
              </option>
            );
          })}
          <option value="custom">Pick dates</option>
        </SelectField>
      </div>
      {periodId === "custom" && (
        <>
          <DateField
            label="From"
            value={customDates.from}
            weekStart={weekStart}
            onChange={(from) => setCustomDates({ ...customDates, from })}
          />
          <DateField
            label="To"
            value={customDates.to}
            weekStart={weekStart}
            onChange={(to) => setCustomDates({ ...customDates, to })}
          />
        </>
      )}
    </div>
  );
}
