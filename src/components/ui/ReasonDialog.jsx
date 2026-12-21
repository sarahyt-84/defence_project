import { useEffect, useState } from "react";
import { TextArea } from "./TextArea.jsx";
import { validateReason } from "../../lib/validation.js";

/** پنجره‌ی ثبت دلیل اجباری (برای رد همکاری، عدم سازگاری با بازه یا رد درخواست) */
export function ReasonDialog({
  open,
  title,
  description,
  label = "دلیل (اجباری)",
  confirmLabel = "ثبت",
  cancelLabel = "انصراف",
  busy = false,
  danger = true,
  minLength = 5,
  onConfirm,
  onCancel,
}) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setReason("");
    setError("");
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) onCancel();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, busy, onCancel]);

  if (!open) return null;

  const handleConfirm = () => {
    const errs = validateReason(reason, { min: minLength });
    if (errs.reason) {
      setError(errs.reason);
      return;
    }
    onConfirm(reason.trim());
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="reason-dialog-title"
    >
      <div
        className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px]"
        onClick={() => !busy && onCancel()}
      />
      <div className="relative w-full max-w-md rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl">
        <h2 id="reason-dialog-title" className="text-lg font-bold text-slate-900">
          {title}
        </h2>
        {description && (
          <p className="mt-1.5 text-xs leading-5 text-slate-500">{description}</p>
        )}
        <div className="mt-4">
          <TextArea
            label={label}
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setError("");
            }}
            rows={4}
            error={error}
            isSubmitted
            autoFocus
          />
        </div>
        <div className="mt-5 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={busy}
            className={`rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-xs transition disabled:opacity-50 ${
              danger
                ? "bg-rose-600 hover:bg-rose-700"
                : "bg-brand-600 hover:bg-brand-700"
            }`}
          >
            {busy ? "در حال ارسال..." : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
