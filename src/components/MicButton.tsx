import type { Mode } from "@/lib/viewState";

export function MicButton({ mode, onPress }: { mode: Mode; onPress: () => void }) {
  const listening = mode === "listening";
  const busy = mode === "thinking";
  return (
    <div className="flex justify-center">
      <button
        type="button"
        onClick={onPress}
        disabled={busy}
        aria-pressed={listening}
        aria-label={listening ? "Stop and submit answer" : "Start speaking your answer"}
        className={`flex h-28 w-28 items-center justify-center rounded-full text-white shadow-lg transition focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-500/50 disabled:opacity-50 ${
          listening ? "animate-pulse bg-green-600" : "bg-brand-600 hover:bg-brand-700"
        }`}
      >
        <svg viewBox="0 0 24 24" className="h-12 w-12" fill="currentColor" aria-hidden="true">
          <path d="M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z" />
        </svg>
      </button>
    </div>
  );
}
