export function TextArea({ label, error, isSubmitted, ...props }) {
    return (
      <div>
        {label && <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>}
        <textarea
          {...props}
          className={`w-full rounded-lg border px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-brand-500 ${
            error && isSubmitted ? "border-red-400" : "border-slate-300 focus:border-brand-500"
          }`}
        />
        {error && isSubmitted && <p className="mt-1 text-xs text-red-600">{error}</p>}
      </div>
    );
  }