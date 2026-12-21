const COLORS = {
  info: "bg-brand-900 border border-brand-700/50",
  success: "bg-emerald-600 border border-emerald-500/40",
  error: "bg-rose-600 border border-rose-500/40",
  warning: "bg-amber-600 border border-amber-500/40",
};

export function Toast({ kind = "info", message, onClose }) {
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={`flex items-center gap-3 rounded-xl px-4 py-3 text-white shadow-xl ${
        COLORS[kind] || COLORS.info
      }`}
    >
      <span className="text-sm font-medium">{message}</span>
      <button
        type="button"
        onClick={onClose}
        aria-label="بستن"
        className="text-xs opacity-70 hover:opacity-100 transition"
      >
        ✕
      </button>
    </div>
  );
}
