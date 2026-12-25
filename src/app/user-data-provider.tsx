import { signOut } from "firebase/auth";
import { doc, onSnapshot, orderBy, query } from "firebase/firestore";
import { useEffect, useState, type ReactNode } from "react";
import { AccountErrorPage } from "@/app/account-error-page";
import { LoadingPage } from "@/app/loading-page";
import { useUser } from "@/hooks/use-auth";
import { UserDataContext, type UserData } from "@/hooks/use-user-data";
import type { Account } from "@/lib/accounts";
import type { BillPayment } from "@/lib/bill-payments";
import type { Bill } from "@/lib/bills";
import type { Category } from "@/lib/categories";
import { addDefaultData } from "@/lib/default-data";
import { auth } from "@/lib/firebase";
import { db, getUserCollection, listenToList } from "@/lib/firestore";
import type { Goal } from "@/lib/goals";
import { defaultSettings, type Profile } from "@/lib/profile";
import type { PaymentMethod } from "@/lib/transactions";

const lists = [
  "categories",
  "paymentMethods",
  "goals",
  "bills",
  "billPayments",
  "accounts",
] as const;

function isComplete(data: Partial<UserData>): data is UserData {
  return Boolean(data.profile) && lists.every((name) => data[name]);
}

export function UserDataProvider({ children }: { children: ReactNode }) {
  const { uid } = useUser();
  const [data, setData] = useState<Partial<UserData>>({});
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const showError = () => setHasError(true);

    function update(newData: Partial<UserData>) {
      setHasError(false);
      setData((data) => ({ ...data, ...newData }));
    }

    const listeners = [
      onSnapshot(
        doc(db, "users", uid),
        (snapshot) => {
          if (snapshot.exists())
            update({
              profile: { ...defaultSettings, ...snapshot.data() } as Profile,
            });
          // The account was deleted on another device.
          else if (!snapshot.metadata.fromCache) void signOut(auth);
        },
        showError,
      ),
      listenToList<Category>(
        query(getUserCollection(uid, "categories"), orderBy("order")),
        (categories) => {
          if (categories.length > 0) update({ categories });
          else addDefaultData(uid).catch(showError);
        },
        showError,
      ),
      listenToList<PaymentMethod>(
        query(getUserCollection(uid, "paymentMethods"), orderBy("order")),
        (paymentMethods) => {
          if (paymentMethods.length > 0) update({ paymentMethods });
        },
        showError,
      ),
      listenToList<Goal>(
        query(getUserCollection(uid, "goals"), orderBy("endMonth")),
        (goals) => update({ goals }),
        showError,
      ),
      listenToList<Bill>(
        query(getUserCollection(uid, "bills"), orderBy("name")),
        (bills) => update({ bills }),
        showError,
      ),
      listenToList<BillPayment>(
        getUserCollection(uid, "billPayments"),
        (billPayments) => update({ billPayments }),
        showError,
      ),
      listenToList<Account>(
        query(getUserCollection(uid, "accounts"), orderBy("name")),
        (accounts) => update({ accounts }),
        showError,
      ),
    ];

    return () => listeners.forEach((stop) => stop());
  }, [uid]);

  if (isComplete(data))
    return <UserDataContext value={data}>{children}</UserDataContext>;
  return hasError ? <AccountErrorPage /> : <LoadingPage />;
}
