import type { TurnStatus } from "@/types/viva";

export function FeedbackCard({ feedback, missing, status }: { feedback: string; missing: string[]; status: TurnStatus | null }) {
  if (!feedback) return null;
  return (
    <div className={`rounded-xl p-4 ${status === "retry" ? "bg-amber-50" : "bg-indigo-50"}`}>
      <h3 className="mb-1 text-xs font-semibold uppercase tracking-wide text-indigo-700">Examiner</h3>
      <p role="status" aria-live="polite">{feedback}</p>
      {missing.length > 0 && status !== "retry" ? (
        <p className="mt-2 text-sm text-slate-600">
          <strong>Add next time:</strong> {missing.join(", ")}
        </p>
      ) : null}
    </div>
  );
}
