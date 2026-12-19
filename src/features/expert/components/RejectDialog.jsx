import { useEffect, useState } from "react";
import { TextArea } from "../../../components/ui/TextArea.jsx";
import { validateReason } from "../../../lib/validation.js";

export function RejectDialog({ open, busy, onConfirm, onCancel }) {
  const [reason, setReason] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setReason("");
      setError("");
    }
  }, [open]);

  if (!open) return null;

  const handleConfirm = () => {
    const err = validateReason(reason);
    if (err) {
      setError(err);
      return;
    }
    onConfirm(reason.trim());
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center" role="dialog" aria-modal="true">
      <div className="absolute inset-0 bg-black/40" onClick={() => !busy && onCancel()} />
      <div className="relative w-full max-w-md rounded-xl bg-white p-5 shadow-xl">
        <h2 className="text-lg font-bold text-slate-800">رد درخواست</h2>
        <p className="mt-1 text-xs text-slate-500">
          بعد از رد، دانشجو باید درخواست جدیدی ثبت کند.
        </p>
        <div className="mt-4">
          <TextArea
            label="دلیل رد (اجباری)"
            value={reason}
            onChange={(e) => {
              setReason(e.target.value);
              setError("");
            }}
            rows={4}
            error={error}
            isSubmitted
          />
        </div>
        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            disabled={busy}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm disabled:opacity-50"
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={busy}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
          >
            {busy ? "در حال ارسال..." : "رد درخواست"}
          </button>
        </div>
      </div>
    </div>
  );
}