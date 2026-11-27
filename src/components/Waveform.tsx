"use client";
import { useAudioStudio } from "@/hooks/useAudioStudio";
import type { AudioEngine } from "@/lib/audioEngine";
import type { Mode } from "@/lib/viewState";

const LABELS: Record<Mode, string> = {
  idle: "Ready",
  speaking: "Examiner is speaking...",
  listening: "Listening... take your time",
  thinking: "Checking your answer...",
};

export function Waveform({ engine, mode }: { engine: AudioEngine; mode: Mode }) {
  const { canvasRef } = useAudioStudio(engine, mode);
  return (
    <figure className="flex flex-col items-center gap-2">
      <canvas ref={canvasRef} width={600} height={140} className="h-32 w-full rounded-2xl bg-slate-50" aria-hidden="true" />
      <figcaption role="status" aria-live="polite" className="text-sm font-medium text-slate-600">
        {LABELS[mode]}
      </figcaption>
    </figure>
  );
}
