export function Select({ options, error, className = "", ...props }) {
  const state = error
    ? "border-rose-400 bg-rose-50/30 focus:border-rose-500 focus:ring-rose-500/20"
    : "border-slate-200 hover:border-slate-300 focus:border-brand-500 focus:ring-brand-500/15";

  return (
    <div className="relative">
      <select
        aria-invalid={error ? true : undefined}
        className={`w-full appearance-none rounded-xl border bg-slate-50/60 px-4 py-2.5 text-sm text-slate-800 outline-none transition-all focus:bg-white focus:ring-2 ${state} ${className}`}
        {...props}
      >
        <option value="" disabled>
          انتخاب کنید...
        </option>
        {options.map((opt) => (
          <option key={opt.id} value={opt.id}>
            {opt.name}
          </option>
        ))}
      </select>
      <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
        <svg
          className="h-4 w-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2"
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </div>
    </div>
  );
}
