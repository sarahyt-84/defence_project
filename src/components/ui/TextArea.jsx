export function TextArea({ label, error, isSubmitted, ...props }) {
    return (
      <div>
        {label && <label className="mb-1.5 block text-sm font-medium text-slate-700">{label}</label>}
        <textarea
          {...props}
          className={`w-full rounded-xl border bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition-all focus:bg-white focus:ring-2 ${
            error && isSubmitted
              ? "border-rose-400 bg-rose-50/30 focus:border-rose-500 focus:ring-rose-500/20"
              : "border-slate-200 hover:border-slate-300 focus:border-brand-500 focus:ring-brand-500/15"
          }`}
        />
        {error && isSubmitted && <p className="mt-1.5 text-xs font-medium text-rose-600">{error}</p>}
      </div>
    );
  }