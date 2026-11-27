"use client";
import type { VivaController } from "@/lib/vivaController";
import type { ViewState } from "@/lib/viewState";
import { FeedbackCard } from "./FeedbackCard";
import { LiveCaptions } from "./LiveCaptions";
import { MicButton } from "./MicButton";
import { ScoreBars } from "./ScoreBars";
import { StudioControls } from "./StudioControls";
import { Waveform } from "./Waveform";

export function StudioScreen({ state, controller }: { state: ViewState; controller: VivaController }) {
  return (
    <section aria-labelledby="studio-title" className="flex flex-col gap-5 rounded-2xl bg-white p-6 shadow-sm">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="studio-title" className="text-xl font-semibold">Live Viva Studio</h2>
        <span className="rounded-full bg-indigo-50 px-3 py-1 text-sm font-medium text-indigo-900">
          Q {state.questionNumber} / {state.total}
          {state.lastStatus === "follow_up" ? " · follow-up" : ""}
        </span>
      </div>
      <p className="text-sm text-slate-500">{state.title}</p>
      <blockquote className="rounded-xl border-l-4 border-brand-500 bg-brand-50 p-4 text-lg font-medium">{state.question}</blockquote>
      <Waveform engine={controller.engine} mode={state.mode} />
      <MicButton mode={state.mode} onPress={() => void controller.toggleMic()} />
      <LiveCaptions captions={state.captions} transcript={state.transcript} mode={state.mode} />
      <FeedbackCard feedback={state.feedback} missing={state.missing} status={state.lastStatus} />
      {state.scores ? <ScoreBars scores={state.scores} heading="Last answer" /> : null}
      <StudioControls state={state} controller={controller} />
    </section>
  );
}
