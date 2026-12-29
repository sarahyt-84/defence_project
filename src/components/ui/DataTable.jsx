/**
 * جدول ساده و عمومی.
 * columns: [{ key, header, render?(row), className? }]  (بدون render، مقدار row[key] نمایش داده می‌شود)
 */
export function DataTable({ columns, rows, rowKey = "id", caption }) {
    return (
      <div className="overflow-x-auto rounded-2xl border border-slate-200/90 bg-white shadow-xs">
        <table className="w-full min-w-[720px] text-right text-sm tabular-nums">
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead className="border-b border-slate-200/80 bg-slate-50/90 text-xs text-slate-600">
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col" className={`px-4 py-3.5 font-semibold tracking-tight ${c.className ?? ""}`}>
                  {c.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((row) => (
              <tr key={row[rowKey]} className="transition-colors hover:bg-brand-50/40">
                {columns.map((c) => (
                  <td key={c.key} className={`px-4 py-3.5 text-slate-700 ${c.className ?? ""}`}>
                    {c.render ? c.render(row) : row[c.key] || "—"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }