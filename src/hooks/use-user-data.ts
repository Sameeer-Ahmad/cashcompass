import { createContext, useContext } from "react";
import type { Account } from "@/lib/accounts";
import type { BillPayment } from "@/lib/bill-payments";
import type { Bill } from "@/lib/bills";
import type { Category } from "@/lib/categories";
import type { Goal } from "@/lib/goals";
import type { Profile } from "@/lib/profile";
import type { PaymentMethod } from "@/lib/transactions";

export type UserData = {
  profile: Profile;
  categories: Category[];
  paymentMethods: PaymentMethod[];
  goals: Goal[];
  bills: Bill[];
  billPayments: BillPayment[];
  accounts: Account[];
};

export const UserDataContext = createContext<UserData | null>(null);

export function useUserData() {
  const context = useContext(UserDataContext);
  if (!context)
    throw new Error("useUserData must be used inside UserDataProvider");
  return context;
}
