import { useTransactions } from "@/hooks/use-transactions";
import { useUserData } from "@/hooks/use-user-data";
import { getMonth } from "@/lib/dates";

// The last month a date can be picked in.
const lastMonth = "2099-12";

// Everything that can change a balance. Pass a month to also get the ones
// before the first opening balance.
export function useAccountTransactions(month?: string) {
  const { accounts } = useUserData();
  const [from] = accounts
    .map(({ openingDate }) => getMonth(openingDate))
    .concat(month ?? [])
    .toSorted();
  return useTransactions(from ? { from, to: lastMonth } : null);
}
