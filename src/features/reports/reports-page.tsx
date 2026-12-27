import { useSearchParams } from "react-router";
import { PageHeader } from "@/components/layout/page-header";
import { PeriodPicker } from "@/components/period-picker";
import { Segments } from "@/components/ui/segments";
import { SelectField } from "@/components/ui/select-field";
import { AccountReports } from "@/features/reports/account-reports";
import { OverTime } from "@/features/reports/over-time";
import { Overview } from "@/features/reports/overview";
import { usePeriod } from "@/hooks/use-period";
import { useUserData } from "@/hooks/use-user-data";

const views = {
  overview: "Summary",
  accounts: "Bank & cash",
  time: "Month by month",
};

type View = keyof typeof views;

function ReportsPage() {
  const [params, setParams] = useSearchParams();
  const { accounts } = useUserData();
  const choice = usePeriod();
  const wantedView = params.get("view") ?? "";
  const view = Object.hasOwn(views, wantedView)
    ? (wantedView as View)
    : "overview";
  const wantedAccount = params.get("account") ?? "";
  const accountId =
    wantedAccount === "none" || accounts.some(({ id }) => id === wantedAccount)
      ? wantedAccount
      : "";

  function changeParam(name: string, value: string) {
    setParams(
      (params) => {
        if (value) params.set(name, value);
        else params.delete(name);
        return params;
      },
      { replace: true, preventScrollReset: true },
    );
  }

  return (
    <>
      <PageHeader
        title="Reports"
        description="Where your money went, and how it compares with before."
        action={view !== "time" && <PeriodPicker choice={choice} />}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segments
          label="What to show"
          options={views}
          value={view}
          onChange={(view) =>
            changeParam("view", view === "overview" ? "" : view)
          }
          className="max-sm:w-full max-sm:[&>button]:px-1"
        />
        {accounts.length > 0 && (
          <div className="w-full sm:w-72">
            <SelectField
              label="Account"
              hideLabel
              className="text-sm font-medium"
              value={accountId}
              onChange={(event) => changeParam("account", event.target.value)}
            >
              <option value="">All accounts</option>
              {accounts.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
              <option value="none">Account not chosen</option>
            </SelectField>
          </div>
        )}
      </div>
      {view === "overview" && (
        <Overview choice={choice} accountId={accountId} />
      )}
      {view === "accounts" && (
        <AccountReports choice={choice} accountId={accountId} />
      )}
      {view === "time" && <OverTime accountId={accountId} />}
    </>
  );
}

export { ReportsPage as Component };
