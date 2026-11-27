import type { Scores } from "@/types/viva";

const METRICS: { key: keyof Scores; label: string }[] = [
  { key: "conceptual_accuracy", label: "Conceptual Accuracy" },
  { key: "technical_vocabulary", label: "Technical Vocabulary" },
  { key: "clarity", label: "Clarity" },
];

export function ScoreBars({ scores, heading }: { scores: Scores; heading: string }) {
  return (
    <div role="status" aria-live="polite" className="flex flex-col gap-2">
      <h3 className="text-sm font-semibold text-slate-700">{heading}</h3>
      {METRICS.map((m) => (
        <div key={m.key}>
          <div className="flex justify-between text-sm">
            <span>{m.label}</span>
            <span className="font-semibold">{scores[m.key]}%</span>
          </div>
          <div className="h-2.5 rounded-full bg-slate-100" role="progressbar" aria-label={m.label} aria-valuenow={scores[m.key]} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-2.5 rounded-full bg-brand-500" style={{ width: `${scores[m.key]}%` }} />
          </div>
        </div>
      ))}
    </div>
  );
}
