"use client";
import { useVivaController } from "@/hooks/useVivaController";
import { ErrorBanner } from "./ErrorBanner";
import { LoadingCard } from "./LoadingCard";
import { ScorecardScreen } from "./ScorecardScreen";
import { SetupScreen } from "./SetupScreen";
import { StudioScreen } from "./StudioScreen";

export function VivaApp() {
  const { state, controller } = useVivaController();
  if (!controller) return <LoadingCard label="Starting studio..." />;
  return (
    <div className="flex flex-col gap-4">
      {state.error ? <ErrorBanner message={state.error} onRetry={() => controller.retry()} onReset={() => controller.restart()} /> : null}
      {state.phase === "setup" ? <SetupScreen state={state} controller={controller} /> : null}
      {state.phase === "loading" ? <LoadingCard label="Reading your chapter and preparing viva questions..." /> : null}
      {state.phase === "studio" ? <StudioScreen state={state} controller={controller} /> : null}
      {state.phase === "scorecard" ? <ScorecardScreen state={state} controller={controller} /> : null}
    </div>
  );
}
