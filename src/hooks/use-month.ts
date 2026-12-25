import { useSearchParams } from "react-router";
import { getMonth, getToday, isMonth } from "@/lib/dates";

// The month on screen is kept in the address, so it survives a refresh.
export function useMonth() {
  const [params, setParams] = useSearchParams();
  const today = getToday();
  const thisMonth = getMonth(today);
  const wanted = params.get("month") ?? "";
  const month = isMonth(wanted) ? wanted : thisMonth;

  function changeMonth(newMonth: string) {
    setParams(
      (params) => {
        if (newMonth === thisMonth) params.delete("month");
        else params.set("month", newMonth);
        return params;
      },
      { replace: true, preventScrollReset: true },
    );
  }

  return {
    month,
    today,
    thisMonth,
    changeMonth,
    // Added to links, so other pages open on the same month.
    monthSearch: month === thisMonth ? "" : `?month=${month}`,
  };
}
