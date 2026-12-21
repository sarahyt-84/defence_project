export function Loading({ label = "در حال بارگذاری…" }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-3 py-10 text-slate-500"
    >
      <span className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-brand-100 border-t-brand-600" />
      <span className="text-sm font-medium text-slate-600">{label}</span>
    </div>
  );
}