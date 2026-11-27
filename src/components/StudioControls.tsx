"use client";
import type { VivaController } from "@/lib/vivaController";
import type { ViewState } from "@/lib/viewState";

export function StudioControls({ state, controller }: { state: ViewState; controller: VivaController }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={state.autoListen} onChange={(e) => controller.setAutoListen(e.target.checked)} className="h-4 w-4 accent-brand-600" />
        Auto-listen (voice activity detection)
      </label>
      <div className="flex gap-2">
        <button type="button" disabled={state.mode === "thinking"} onClick={() => void controller.submit("skip")} className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium hover:bg-slate-50 disabled:opacity-50">
          Skip question
        </button>
        <button type="button" onClick={() => controller.restart()} className="rounded-lg px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50">
          End viva
        </button>
      </div>
      {state.notices.length > 0 ? <p className="w-full text-xs text-slate-500">{state.notices.join(" · ")}</p> : null}
    </div>
  );
}
