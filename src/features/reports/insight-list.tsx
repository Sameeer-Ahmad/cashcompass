import {
  CalendarCheck,
  CalendarDays,
  ChartPie,
  Gauge,
  Landmark,
  PiggyBank,
  Receipt,
  type LucideIcon,
} from "lucide-react";
import { IconBadge } from "@/components/ui/icon-badge";
import type { Insight } from "@/lib/insights";

const icons: Record<Insight["id"], LucideIcon> = {
  kept: PiggyBank,
  average: Gauge,
  category: ChartPie,
  largest: Receipt,
  weekday: CalendarDays,
  quietDays: CalendarCheck,
  account: Landmark,
};

export function InsightList({ insights }: { insights: Insight[] }) {
  return (
    <ul className="grid grid-cols-1 gap-x-12 gap-y-5 tabular-nums sm:grid-cols-2">
      {insights.map(({ id, title, text }) => (
        <li key={id} className="flex gap-3">
          <IconBadge icon={icons[id]} className="bg-primary/10 text-link" />
          <div className="min-w-0 wrap-anywhere">
            <h3 className="font-semibold">{title}</h3>
            <p className="text-sm text-muted">{text}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}
