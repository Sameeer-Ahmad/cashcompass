import { Search, SlidersHorizontal } from "lucide-react";
import { useId, useState } from "react";
import { AmountField } from "@/components/ui/amount-field";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Segments } from "@/components/ui/segments";
import { SelectField } from "@/components/ui/select-field";
import { noFilters, type Filters } from "@/features/transactions/filters";
import { useUserData } from "@/hooks/use-user-data";
import { getAmountError } from "@/lib/money";

const types = { all: "All", expense: "Expenses", income: "Income" };
const typesWithTransfers = { ...types, transfer: "Moved" };

type TransactionFiltersProps = {
  filters: Filters;
  // The page itself says that only the ones without an account are shown.
  isPicking: boolean;
  onChange: (filters: Filters) => void;
};

export function TransactionFilters({
  filters,
  isPicking,
  onChange,
}: TransactionFiltersProps) {
  const { categories, paymentMethods, accounts } = useUserData();
  const panelId = useId();
  const [isOpen, setIsOpen] = useState(
    Boolean(filters.accountId) && !isPicking,
  );
  const activeCount = [
    filters.categoryId,
    filters.paymentMethodId,
    !isPicking && filters.accountId,
    filters.minAmount || filters.maxAmount,
  ].filter(Boolean).length;

  function change(newFilters: Partial<Filters>) {
    onChange({ ...filters, ...newFilters });
  }

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-40 flex-1">
          <Search
            className="pointer-events-none absolute top-3 left-3 size-5 text-muted"
            aria-hidden
          />
          <input
            type="search"
            aria-label="Search by note or category"
            placeholder="Search"
            value={filters.search}
            onChange={(event) => change({ search: event.target.value })}
            className="min-h-11 w-full rounded-lg border border-muted/70 bg-card pr-3 pl-10"
          />
        </div>
        <Button
          variant="secondary"
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={() => setIsOpen(!isOpen)}
        >
          <SlidersHorizontal className="size-4" aria-hidden />
          Filters{activeCount > 0 && ` (${activeCount})`}
        </Button>
        <Segments
          label="Show"
          options={accounts.length > 0 ? typesWithTransfers : types}
          value={filters.type}
          onChange={(type) => change({ type })}
          className="max-sm:w-full"
        />
      </div>

      <Card id={panelId} hidden={!isOpen}>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField
            label="Category"
            value={filters.categoryId}
            onChange={(event) => change({ categoryId: event.target.value })}
          >
            <option value="">Any category</option>
            {categories.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </SelectField>
          <SelectField
            label="Paid with"
            value={filters.paymentMethodId}
            onChange={(event) =>
              change({ paymentMethodId: event.target.value })
            }
          >
            <option value="">Any payment method</option>
            {paymentMethods.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </SelectField>
          {accounts.length > 0 && (
            <SelectField
              label="Account"
              value={filters.accountId}
              onChange={(event) => change({ accountId: event.target.value })}
            >
              <option value="">Any account</option>
              <option value="none">Account not chosen</option>
              {accounts.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
            </SelectField>
          )}
          <AmountField
            label="From amount"
            placeholder="Any"
            value={filters.minAmount}
            onValueChange={(minAmount) => change({ minAmount })}
            error={filters.minAmount && getAmountError(filters.minAmount)}
          />
          <AmountField
            label="Up to amount"
            placeholder="Any"
            value={filters.maxAmount}
            onValueChange={(maxAmount) => change({ maxAmount })}
            error={filters.maxAmount && getAmountError(filters.maxAmount)}
          />
          {activeCount > 0 && (
            <Button
              variant="link"
              className="justify-self-start px-0"
              onClick={() =>
                onChange({
                  ...noFilters,
                  search: filters.search,
                  type: filters.type,
                })
              }
            >
              Clear these filters
            </Button>
          )}
        </div>
      </Card>
    </div>
  );
}
