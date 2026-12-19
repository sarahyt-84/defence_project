export function EmptyState({ title = "موردی یافت نشد", description, icon }) {
  return (
    <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-10 text-center my-4">
      {icon && (
        <div className="mb-3 flex justify-center text-slate-400">{icon}</div>
      )}
      <p className="font-semibold text-slate-700">{title}</p>
      {description && (
        <p className="mt-1 text-sm text-slate-500">{description}</p>
      )}
    </div>
  );
}
