import { useState } from "react";
import { useMonth } from "@/hooks/use-month";
import { getMonthPeriods, type Period, type PeriodId } from "@/lib/period";

export function usePeriod(dates?: { from: string; to: string }) {
  const { month, today } = useMonth();
  const [periodId, setPeriodId] = useState<PeriodId>(
    dates ? "custom" : "month",
  );
  const [customDates, setCustomDates] = useState(
    dates ?? { from: today, to: today },
  );

  function getCustomPeriod(): Period {
    const [from, to] = Object.values(customDates).toSorted();
    return { from, to, byMonth: false };
  }

  return {
    period:
      periodId === "custom"
        ? getCustomPeriod()
        : getMonthPeriods(month)[periodId],
    isOneMonth: periodId === "month",
    periodId,
    setPeriodId,
    customDates,
    setCustomDates,
  };
}

export type PeriodChoice = ReturnType<typeof usePeriod>;
