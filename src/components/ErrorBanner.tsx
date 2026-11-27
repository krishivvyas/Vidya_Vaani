export function ErrorBanner({ message, onRetry, onReset }: { message: string; onRetry: () => void; onReset: () => void }) {
  return (
    <div role="alert" className="flex flex-col gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-red-900 sm:flex-row sm:items-center">
      <p className="flex-1">{message}</p>
      <div className="flex gap-2">
        <button type="button" onClick={onRetry} className="rounded-lg bg-red-700 px-4 py-2 font-medium text-white hover:bg-red-800">
          Retry
        </button>
        <button type="button" onClick={onReset} className="rounded-lg border border-red-300 px-4 py-2 font-medium hover:bg-red-100">
          Start over
        </button>
      </div>
    </div>
  );
}
