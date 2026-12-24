import { Outlet } from "react-router";
import { Logo } from "@/components/layout/logo";
import { Card } from "@/components/ui/card";
import { useFocusOnNavigation } from "@/hooks/use-focus-on-navigation";

export function AuthLayout() {
  const mainRef = useFocusOnNavigation();

  return (
    <main
      ref={mainRef}
      tabIndex={-1}
      className="flex min-h-dvh flex-col items-center justify-center gap-8 px-4 py-8 outline-none"
    >
      <Logo />
      <Card className="w-full max-w-sm">
        <Outlet />
      </Card>
    </main>
  );
}
