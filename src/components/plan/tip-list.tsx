import { CircleCheck, Lightbulb, TriangleAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconBadge } from "@/components/ui/icon-badge";
import { useAddToMonth } from "@/hooks/use-add-to-month";
import type { Tip } from "@/lib/plan";

const tones = {
  good: { icon: CircleCheck, className: "bg-success/15 text-success" },
  warning: { icon: TriangleAlert, className: "bg-warning/15 text-warning" },
  todo: { icon: Lightbulb, className: "bg-primary/10 text-link" },
};

export function TipList({ tips }: { tips: Tip[] }) {
  const { add, addSalary } = useAddToMonth();
  const actions = {
    addSalary: { label: "Add salary", run: addSalary },
    addSaving: { label: "Add savings", run: () => add("saved") },
  };

  if (tips.length === 0)
    return (
      <p className="text-muted">
        You're on track. Nothing needs your attention right now.
      </p>
    );

  return (
    <ul className="grid gap-5 tabular-nums">
      {tips.map(({ id, tone, title, text, action }) => {
        const { icon, className } = tones[tone];
        return (
          <li key={id} className="flex gap-3">
            <IconBadge icon={icon} className={className} />
            <div className="min-w-0 wrap-anywhere">
              <h3 className="font-semibold">{title}</h3>
              <p className="mt-0.5 text-sm text-muted">{text}</p>
              {action && (
                <Button
                  variant="secondary"
                  onClick={actions[action].run}
                  className="mt-3"
                >
                  {actions[action].label}
                </Button>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}
