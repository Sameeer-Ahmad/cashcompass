import { createBrowserRouter, Navigate } from "react-router";
import { AuthGuard } from "@/app/auth-guard";
import { AuthLayout } from "@/app/layouts/auth-layout";
import { LoadingPage } from "@/app/loading-page";
import { RouteErrorPage } from "@/app/route-error-page";

export const router = createBrowserRouter([
  {
    ErrorBoundary: RouteErrorPage,
    HydrateFallback: LoadingPage,
    children: [
      { path: "/", element: <Navigate to="/dashboard" replace /> },
      {
        element: <AuthGuard allow="signedOut" />,
        children: [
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
            ],
          },
        ],
      },
      {
        element: <AuthGuard allow="unverified" />,
        children: [
          {
            Component: AuthLayout,
            children: [
              {
                path: "/verify-email",
                lazy: () => import("@/features/auth/verify-email-page"),
              },
            ],
          },
        ],
      },
      {
        element: <AuthGuard allow="onboarding" />,
        children: [
          {
            Component: AuthLayout,
            children: [
              {
                path: "/onboarding",
                lazy: () => import("@/features/profile/onboarding-page"),
              },
            ],
          },
        ],
      },
      {
        element: <AuthGuard allow="ready" />,
        children: [
          {
            lazy: () => import("@/app/layouts/app-layout"),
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
                path: "/accounts",
                lazy: () => import("@/features/accounts/accounts-page"),
              },
              {
                path: "/accounts/:accountId",
                lazy: () => import("@/features/accounts/account-page"),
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
                path: "/scheduled",
                lazy: () => import("@/features/schedules/schedules-page"),
              },
              {
                path: "/reports",
                lazy: () => import("@/features/reports/reports-page"),
              },
              {
                path: "/guide",
                lazy: () => import("@/features/ai/guide-layout"),
                children: [
                  {
                    index: true,
                    lazy: () => import("@/features/ai/insights/insights-page"),
                  },
                  {
                    path: "budget-planner",
                    lazy: () =>
                      import("@/features/ai/budget/budget-planner-page"),
                  },
                  {
                    path: "savings-coach",
                    lazy: () =>
                      import("@/features/ai/coach/savings-coach-page"),
                  },
                ],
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
                path: "/settings/payment-methods",
                lazy: () =>
                  import("@/features/payment-methods/payment-methods-page"),
              },
              {
                path: "/settings/import",
                lazy: () => import("@/features/transactions/import-page"),
              },
            ],
          },
        ],
      },
      {
        Component: AuthLayout,
        children: [
          {
            path: "/forgot-password",
            lazy: () => import("@/features/auth/forgot-password-page"),
          },
          // Not behind a guard, so it can still say that the account is gone.
          {
            path: "/settings/delete-account",
            lazy: () => import("@/features/auth/delete-account-page"),
          },
        ],
      },
      { path: "*", lazy: () => import("@/app/not-found-page") },
    ],
  },
]);
