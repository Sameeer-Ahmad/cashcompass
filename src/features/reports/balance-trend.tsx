import { LineChart, type Line } from "@/components/charts/line-chart";
import { Amount } from "@/components/ui/amount";
import { useMonth } from "@/hooks/use-month";
import { getBalanceTrend, type Account } from "@/lib/accounts";
import { addDays, formatDate, formatShortDate } from "@/lib/dates";
import { getPeriodLabel, type Period } from "@/lib/period";
import type { Transaction } from "@/lib/transactions";

type BalanceTrendProps = {
  accounts: Account[];
  transactions: Transaction[];
  period: Period;
};

export function BalanceTrend({
  accounts,
  transactions,
  period,
}: BalanceTrendProps) {
  const { today } = useMonth();
  const until = today < period.to ? today : period.to;

  if (until < period.from)
    return (
      <p className="text-muted">{getPeriodLabel(period)} hasn't started yet.</p>
    );

  const points = getBalanceTrend(accounts, transactions, period.from, until);
  const latest = accounts.toSorted((a, b) =>
    b.openingDate.localeCompare(a.openingDate),
  )[0];
  if (points.length === 0)
    return (
      <p className="text-muted">
        {latest.name} is only known from {formatDate(latest.openingDate)}, so
        there's no balance to show here.
        {accounts.length > 1 && " Pick another account to see its own balance."}
      </p>
    );

  // The first point is what was there before this day.
  const start = addDays(points[0].date, 1);
  const lines = getLines();

  function getLines(): Line[] {
    const isCard = ({ type }: Account) => type === "card";
    const owed = {
      label: "You owe on cards",
      values: points.map((point) => point.owed),
      strokeClass: "stroke-chart-received",
      dotClass: "bg-chart-received",
      isDashed: true,
    };
    if (accounts.every(isCard)) return [{ ...owed, isDashed: false }];
    const net = {
      label: "Your money after paying cards",
      values: points.map((point) => point.net),
      strokeClass: "stroke-brand",
      dotClass: "bg-brand",
    };
    if (!accounts.some(isCard)) return [{ ...net, label: "Balance" }];
    return [
      net,
      {
        label: "You have",
        values: points.map((point) => point.assets),
        strokeClass: "stroke-chart-needs",
        dotClass: "bg-chart-needs",
      },
      owed,
    ];
  }

  return (
    <div className="grid grid-cols-1 gap-5">
      {start > period.from && (
        <p className="-mt-3 text-sm text-muted">
          Starts on {formatDate(start)}, because {latest.name}'s balance isn't
          known before that.
          {accounts.length > 1 && " Pick one account to see more of it."}
        </p>
      )}
      <LineChart
        lines={lines}
        pointCount={points.length}
        startPoint={points.length - 1}
        getPointLabel={(index) =>
          index === 0
            ? `Before ${formatShortDate(start)}`
            : formatShortDate(points[index].date)
        }
        axisLabels={[
          ...new Set([
            formatShortDate(start),
            formatShortDate(points[Math.floor(points.length / 2)].date),
            formatShortDate(until),
          ]),
        ]}
      />
      <div className="overflow-x-auto">
        <table className="w-full text-right text-sm tabular-nums">
          <thead className="text-muted">
            <tr>
              <th scope="col">
                <span className="sr-only">Balance</span>
              </th>
              <th scope="col" className="pb-2 pl-2 font-normal">
                Before {formatShortDate(start)}
              </th>
              <th scope="col" className="pb-2 pl-2 font-normal">
                {until === today ? "Today" : `After ${formatShortDate(until)}`}
              </th>
              <th scope="col" className="pb-2 pl-2 font-normal">
                Change
              </th>
            </tr>
          </thead>
          <tbody>
            {lines.map(({ label, values }) => {
              const change = values[values.length - 1] - values[0];
              return (
                <tr key={label} className="border-t border-border">
                  <th
                    scope="row"
                    className="min-w-28 py-2.5 text-left font-medium"
                  >
                    {label}
                  </th>
                  <td className="pl-2 text-muted">
                    <Amount paise={values[0]} />
                  </td>
                  <td className="pl-2 font-semibold">
                    <Amount paise={values[values.length - 1]} />
                  </td>
                  <td className="pl-2 whitespace-nowrap">
                    {change > 0 && "+"}
                    <Amount paise={change} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
