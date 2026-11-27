"use client";
import type { VivaController } from "@/lib/vivaController";
import type { ViewState } from "@/lib/viewState";
import { ChapterSource } from "./ChapterSource";
import { LanguagePicker } from "./LanguagePicker";
import { ProviderStatusPanel } from "./ProviderStatusPanel";

export function SetupScreen({ state, controller }: { state: ViewState; controller: VivaController }) {
  return (
    <section aria-labelledby="setup-title" className="flex flex-col gap-5 rounded-2xl bg-white p-6 shadow-sm">
      <div>
        <h2 id="setup-title" className="text-xl font-semibold">Step 1 · Setup your viva</h2>
        <p className="text-sm text-slate-600">Choose how you like to speak, then give us your chapter.</p>
      </div>
      <LanguagePicker value={state.language} onChange={(l) => controller.setLanguage(l)} />
      <ChapterSource onSample={(id) => void controller.startSample(id)} onFile={(f) => void controller.startFile(f)} />
      <ProviderStatusPanel providers={state.providers} captionsSupported={state.captionsSupported} />
    </section>
  );
}
