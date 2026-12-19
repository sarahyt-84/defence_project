/**
 * بخشی از اطلاعات فقط‌خواندنی.
 * items: [{ label, value, ltr? }]  (value می‌تواند متن یا JSX باشد؛ ltr برای کد، ایمیل و شماره)
 */
export function InfoGrid({ title, items }) {
    return (
      <section>
        <h3 className="mb-4 text-sm font-bold text-slate-700">{title}</h3>
        <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          {items.map(({ label, value, ltr }) => (
            <div key={label}>
              <dt className="text-xs text-slate-400">{label}</dt>
              <dd
                dir={ltr ? "ltr" : undefined}
                className={`mt-1 text-sm font-medium text-slate-800 ${ltr ? "text-right" : ""}`}
              >
                {value || "—"}
              </dd>
            </div>
          ))}
        </dl>
      </section>
    );
  }