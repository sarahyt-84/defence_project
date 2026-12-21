export function ErrorBox({ message, onRetry }) {
  if (!message) return null;
  return (
    <div
      role="alert"
      className="my-4 rounded-2xl border border-rose-200/90 bg-rose-50 px-5 py-4 text-rose-800 shadow-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-medium">{message}</p>
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-rose-700"
          >
            تلاش دوباره
          </button>
        )}
      </div>
    </div>
  );
}
