const COLORS = {
  info: "bg-slate-800",
  success: "bg-green-600",
  error: "bg-red-600",
  warning: "bg-amber-600",
};

export function Toast({ kind = "info", message, onClose }) {
  return (
    <div
      role={kind === "error" ? "alert" : "status"}
      className={`flex items-center gap-3 rounded-lg px-4 py-3 text-white shadow-lg ${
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
