import type { ProviderStatus } from "@/types/providers";

const ROWS: { key: keyof ProviderStatus; label: string; fallback: string; env: string }[] = [
  { key: "stt", label: "Speech-to-text", fallback: "browser live captions", env: "STT_API_KEY or SARVAM_API_KEY" },
  { key: "llm", label: "AI examiner (LLM)", fallback: "offline rubric grader", env: "LLM_API_KEY" },
  { key: "tts", label: "Indic voice (TTS)", fallback: "browser voice", env: "SARVAM_API_KEY" },
];

export function ProviderStatusPanel({ providers, captionsSupported }: { providers: ProviderStatus | null; captionsSupported: boolean }) {
  return (
    <details className="rounded-xl bg-slate-50 p-3 text-sm">
      <summary className="cursor-pointer font-medium">AI services status</summary>
      <ul className="mt-2 flex flex-col gap-1" role="status" aria-live="polite">
        {ROWS.map((row) => {
          const status = providers?.[row.key];
          return (
            <li key={row.key}>
              <strong>{row.label}:</strong>{" "}
              {status?.keySet ? (
                <span className="text-green-700">key set ({status.name})</span>
              ) : (
                <span className="text-amber-700">key not set ({row.env}) · using free {row.fallback}</span>
              )}
            </li>
          );
        })}
        {!captionsSupported ? <li className="text-amber-700">Live captions need Chrome or Edge in this browser.</li> : null}
      </ul>
    </details>
  );
}
