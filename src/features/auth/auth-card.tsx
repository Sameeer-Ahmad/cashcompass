import type { ReactNode } from "react";
import { Card } from "@/components/ui/card";

export function AuthCard({ children }: { children: ReactNode }) {
  return (
    <Card className="p-5 md:p-7 [&_h1]:text-xl [&>header]:text-center">
      {children}
    </Card>
  );
}
