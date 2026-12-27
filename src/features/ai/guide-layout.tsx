import { RefreshCw } from "lucide-react";
import { Outlet, useLocation } from "react-router";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { GuideTiles } from "@/features/ai/guide-tiles";
import type { AiState } from "@/features/ai/use-ai-result";
import { useGuideFigures } from "@/features/ai/use-guide";

function GuideLayout() {
  const { pathname } = useLocation();
  const guide = useGuideFigures();

  function getPage() {
    if (pathname.endsWith("/budget-planner"))
      return {
        name: "Budget planner",
        description: "Limits you can really keep, based on what you spend.",
        ...guide.budget,
      };
    if (pathname.endsWith("/savings-coach"))
      return {
        name: "Savings coach",
        description: "Small ways to save, and what they do for your goals.",
        ...guide.coach,
      };
    return {
      name: "Insights",
      description: "What changed in your money this month, and why.",
      ...guide.insights,
    };
  }
  const { name, description, answer, ai } = getPage();

  return (
    <>
      <PageHeader
        title="Your money guide"
        pageName={name}
        description={description}
        action={answer && <CheckAgain ai={ai} />}
      />
      <GuideTiles guide={guide} />
      <Outlet context={guide} />
    </>
  );
}

function CheckAgain({ ai: { status, ask } }: { ai: AiState<unknown> }) {
  const isRunning = status === "running";

  return (
    <Button variant="secondary" disabled={isRunning} onClick={ask}>
      <RefreshCw
        className={isRunning ? "size-4 motion-safe:animate-spin" : "size-4"}
        aria-hidden
      />
      <span className="min-[21rem]:max-sm:sr-only">
        {isRunning ? "Asking Gemini…" : "Check again"}
      </span>
    </Button>
  );
}

export { GuideLayout as Component };
