import { createBrowserRouter, redirect } from "react-router";
import { AppLayout } from "@/app/layouts/app-layout";
import { AuthLayout } from "@/app/layouts/auth-layout";
import { RouteErrorPage } from "@/app/route-error-page";

export const router = createBrowserRouter([
  {
    ErrorBoundary: RouteErrorPage,
    HydrateFallback: () => null,
    children: [
      { path: "/", element: null, loader: () => redirect("/dashboard") },
      {
        Component: AuthLayout,
        children: [
          {
            path: "/login",
            lazy: () => import("@/features/auth/login-page"),
          },
          {
            path: "/signup",
            lazy: () => import("@/features/auth/signup-page"),
          },
          {
            path: "/forgot-password",
            lazy: () => import("@/features/auth/forgot-password-page"),
          },
          {
            path: "/onboarding",
            lazy: () => import("@/features/auth/onboarding-page"),
          },
        ],
      },
      {
        Component: AppLayout,
        children: [
          {
            path: "/dashboard",
            lazy: () => import("@/features/dashboard/dashboard-page"),
          },
          {
            path: "/transactions",
            lazy: () => import("@/features/transactions/transactions-page"),
          },
          {
            path: "/budgets",
            lazy: () => import("@/features/budgets/budgets-page"),
          },
          {
            path: "/goals",
            lazy: () => import("@/features/goals/goals-page"),
          },
          {
            path: "/bills",
            lazy: () => import("@/features/bills/bills-page"),
          },
          {
            path: "/reports",
            lazy: () => import("@/features/reports/reports-page"),
          },
          {
            path: "/settings",
            lazy: () => import("@/features/settings/settings-page"),
          },
          {
            path: "/settings/categories",
            lazy: () => import("@/features/categories/categories-page"),
          },
          {
            path: "/settings/import",
            lazy: () => import("@/features/transactions/import-page"),
          },
        ],
      },
      { path: "*", lazy: () => import("@/app/not-found-page") },
    ],
  },
]);
