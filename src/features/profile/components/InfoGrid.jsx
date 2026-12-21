/**
 * بخشی از اطلاعات فقط‌خواندنی.
 * items: [{ label, value, ltr? }]  (value می‌تواند متن یا JSX باشد؛ ltr برای کد، ایمیل و شماره)
 */
export function InfoGrid({ title, items }) {
    return (
      <section>
        <h3 className="mb-3.5 border-r-2 border-brand-600 pr-2.5 text-sm font-bold text-slate-800">{title}</h3>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {items.map(({ label, value, ltr }) => (
            <div key={label} className="rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3">
              <dt className="text-xs font-medium text-slate-500">{label}</dt>
              <dd
                dir={ltr ? "ltr" : undefined}
                className={`mt-1 text-sm font-semibold text-slate-800 tabular-nums ${ltr ? "text-right" : ""}`}
              >
                {value || "—"}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    );
  }