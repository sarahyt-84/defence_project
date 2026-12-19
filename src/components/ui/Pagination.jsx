import { toPersianDigits } from "../../lib/digits.js";

export function Pagination({ page, pageSize, total, onPageChange }) {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  if (totalPages <= 1) return null;

  const pages = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);
  for (let i = start; i <= end; i++) pages.push(i);

  const btn = "rounded-lg border border-slate-300 px-3 py-1.5 text-sm disabled:opacity-40";
  return (
    <div className="mt-4 flex items-center justify-center gap-2">
      <button type="button" className={btn} disabled={page <= 1} onClick={() => onPageChange(page - 1)}>
        قبلی
      </button>
      {pages.map((p) => (
        <button
          key={p}
          type="button"
          onClick={() => onPageChange(p)}
          className={`rounded-lg px-3 py-1.5 text-sm ${
            p === page ? "bg-brand-600 font-semibold text-white" : "border border-slate-300"
          }`}
        >
          {toPersianDigits(p)}
        </button>
      ))}
      <button type="button" className={btn} disabled={page >= totalPages} onClick={() => onPageChange(page + 1)}>
        بعدی
      </button>
    </div>
  );
}