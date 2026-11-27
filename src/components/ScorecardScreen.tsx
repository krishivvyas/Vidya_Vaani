"use client";
import type { VivaController } from "@/lib/vivaController";
import type { ViewState } from "@/lib/viewState";
import { ScoreBars } from "./ScoreBars";

const BADGE = { ready: "Viva ready", almost: "Almost ready", practice: "Needs practice" } as const;

export function ScorecardScreen({ state, controller }: { state: ViewState; controller: VivaController }) {
  const card = state.scorecard;
  if (!card) return null;
  return (
    <section aria-labelledby="score-title" className="flex flex-col gap-5 rounded-2xl bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 id="score-title" className="text-xl font-semibold">Your viva scorecard</h2>
        <span className="rounded-full bg-brand-100 px-3 py-1 text-sm font-semibold text-brand-700">{BADGE[card.readiness]}</span>
      </div>
      <p role="status" aria-live="polite" className="text-4xl font-bold">
        {card.overall}% <span className="text-base font-medium text-slate-500">overall readiness</span>
      </p>
      <ScoreBars scores={card.scores} heading="Across all questions" />
      <p className="rounded-xl bg-indigo-50 p-4">{card.summary_speech}</p>
      <p className="text-sm text-slate-600">Weakest topic: <strong>{card.weakest_topic}</strong></p>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void controller.practiceWeak()} className="rounded-xl bg-brand-600 px-5 py-3 font-semibold text-white hover:bg-brand-700">
          Practice Weak Topic
        </button>
        <button type="button" onClick={() => controller.listenForCommand()} className="rounded-xl border-2 border-brand-500 px-5 py-3 font-semibold text-brand-700 hover:bg-brand-50">
          🎙 Say “practice”
        </button>
        <button type="button" onClick={() => controller.restart()} className="rounded-xl px-5 py-3 font-medium text-slate-600 hover:bg-slate-50">
          New chapter
        </button>
      </div>
      {state.captions.interim || state.captions.finalText ? (
        <p role="status" aria-live="polite" className="text-sm text-slate-500">Heard: {state.captions.finalText} {state.captions.interim}</p>
      ) : null}
    </section>
  );
}
