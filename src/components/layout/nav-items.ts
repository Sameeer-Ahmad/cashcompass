import {
  CalendarCheck,
  ChartColumn,
  LayoutDashboard,
  ReceiptText,
  Settings,
  Target,
  Wallet,
} from "lucide-react";

export const navItems = [
  {
    to: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    inTabBar: true,
    hasMonth: true,
  },
  {
    to: "/transactions",
    label: "Transactions",
    icon: ReceiptText,
    inTabBar: true,
    hasMonth: true,
  },
  {
    to: "/budgets",
    label: "Budgets",
    icon: Wallet,
    inTabBar: true,
    hasMonth: true,
  },
  { to: "/goals", label: "Goals", icon: Target, inTabBar: false },
  {
    to: "/bills",
    label: "Bills",
    icon: CalendarCheck,
    inTabBar: false,
    hasMonth: true,
  },
  {
    to: "/reports",
    label: "Reports",
    icon: ChartColumn,
    inTabBar: true,
    hasMonth: true,
  },
  { to: "/settings", label: "Settings", icon: Settings, inTabBar: false },
];
