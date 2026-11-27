import type { Mode } from "@/lib/viewState";

interface Props {
  captions: { finalText: string; interim: string };
  transcript: string;
  mode: Mode;
}

export function LiveCaptions({ captions, transcript, mode }: Props) {
  const live = mode === "listening";
  const text = live ? `${captions.finalText} ${captions.interim}`.trim() : transcript;
  return (
    <div className="rounded-xl border border-slate-200 p-4">
      <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-slate-500">{live ? "Live captions" : "You said"}</h3>
      <p role="status" aria-live="polite" className="min-h-6 text-slate-800">
        {text || <span className="text-slate-400">{live ? "Speak now..." : "Your answer will appear here."}</span>}
      </p>
    </div>
  );
}
