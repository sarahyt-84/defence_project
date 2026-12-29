export function EmptyState({ title = "موردی یافت نشد", description, icon }) {
  return (
    <div className="my-4 rounded-2xl border border-dashed border-slate-300/90 bg-white px-6 py-12 text-center shadow-xs">
      {icon && (
        <div className="mx-auto mb-3.5 flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
          {icon}
        </div>
      )}
      <p className="font-semibold text-slate-800">{title}</p>
      {description && (
        <p className="mx-auto mt-1.5 max-w-md text-sm text-slate-500">{description}</p>
      )}
    </div>
  );
}
