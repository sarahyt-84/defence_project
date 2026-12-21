import { useEffect, useRef } from "react";
import { X } from "lucide-react";

export function Drawer({ open, onClose, titleId, children, busy = false, closeOnEscape = true }) {
  const panelRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !busy && closeOnEscape) onClose();
    };
    document.addEventListener("keydown", onKey);
    const prev = document.activeElement;
    panelRef.current?.focus();
    return () => {
      document.removeEventListener("keydown", onKey);
      if (prev && typeof prev.focus === "function") prev.focus();
    };
  }, [open, onClose, busy, closeOnEscape]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex" role="dialog" aria-modal="true" aria-labelledby={titleId}>
      <div
        className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px]"
        onClick={() => {
          if (!busy) onClose();
        }}
      />
      <aside
        ref={panelRef}
        tabIndex={-1}
        className="relative ms-auto h-full w-full max-w-xl overflow-y-auto border-r border-slate-200/80 bg-white shadow-2xl outline-none"
      >
        <button
          type="button"
          onClick={onClose}
          disabled={busy}
          aria-label="بستن"
          className="absolute left-4 top-4 rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 disabled:opacity-50"
        >
          <X size={18} />
        </button>
        {children}
      </aside>
    </div>
  );
}