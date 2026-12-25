import {
  CalendarCheck,
  CalendarSync,
  ChartColumn,
  Landmark,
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
  { to: "/accounts", label: "Bank & cash", icon: Landmark, inTabBar: false },
  {
    to: "/budgets",
    label: "Budget",
    icon: Wallet,
    inTabBar: true,
    hasMonth: true,
  },
  { to: "/goals", label: "Savings goals", icon: Target, inTabBar: false },
  {
    to: "/bills",
    label: "Monthly bills",
    icon: CalendarCheck,
    inTabBar: false,
    hasMonth: true,
  },
  {
    to: "/scheduled",
    label: "Repeating transactions",
    icon: CalendarSync,
    inTabBar: false,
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
