import { useCallback, useEffect, useState } from "react";
import { FileUp, MapPin, Upload } from "lucide-react";
import { EmptyState } from "../../../components/ui/EmptyState.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { Field, TextInput } from "../../../components/ui/Field.jsx";
import { Loading } from "../../../components/ui/Loading.jsx";
import { ReasonDialog } from "../../../components/ui/ReasonDialog.jsx";
import { StatusBadge } from "../../../components/ui/StatusBadge.jsx";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import { toPersianDigits } from "../../../lib/digits.js";
import {
  formatDateTimeFa,
  formatTeamRoles,
} from "../../../lib/formatters.js";
import { expert, files } from "../../../services/api.js";

const MAX_MINUTES_BYTES = 10 * 1024 * 1024; // ۱۰ مگابایت

function FinalizeModal({ item, open, busy, onClose, onConfirm }) {
  const [location, setLocation] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open || !item) return;
    setLocation(item.location || "");
    setError("");
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, item, busy, onClose]);

  if (!open || !item) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const trimmed = location.trim();
    if (trimmed.length < 2 || trimmed.length > 200) {
      setError("مکان جلسه دفاع باید بین ۲ تا ۲۰۰ کاراکتر باشد.");
      return;
    }
    onConfirm({ location: trimmed });
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="finalize-defense-title"
    >
      <div
        className="absolute inset-0 bg-black/40"
        onClick={() => !busy && onClose()}
      />
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2
          id="finalize-defense-title"
          className="text-lg font-bold text-slate-800"
        >
          تأیید نهایی زمان و مکان دفاع
        </h2>
        <p className="mt-1 text-xs text-slate-500">{item.title}</p>
        <p className="mt-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-700">
          زمان انتخابی دانشجو: {formatDateTimeFa(item.finalStart || item.selectedSlot?.start)}
          {(item.finalEnd || item.selectedSlot?.end)
            ? ` تا ${formatDateTimeFa(item.finalEnd || item.selectedSlot?.end)}`
            : ""}
        </p>

        <div className="mt-4">
          <Field
            label="مکان جلسه دفاع"
            required
            error={error}
            isSubmitted
          >
            <TextInput
              name="defenseLocation"
              value={location}
              onChange={(e) => {
                setLocation(e.target.value);
                setError("");
              }}
              placeholder="مثلاً: دانشکده مهندسی، تالار دفاع شماره ۲"
              autoFocus
            />
          </Field>
        </div>

        <div className="mt-4 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            انصراف
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            {busy ? "در حال ثبت..." : "تأیید نهایی و اطلاع‌رسانی"}
          </button>
        </div>
      </form>
    </div>
  );
}

function MinutesModal({ item, open, busy, onClose, onUpload }) {
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    setFile(null);
    setError("");
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  if (!open || !item) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!file) {
      setError("لطفاً فایل صورت‌جلسه (PDF) را انتخاب کنید.");
      return;
    }
    if (file.type && file.type !== "application/pdf" && !file.name.toLowerCase().endsWith(".pdf")) {
      setError("فقط فایل PDF مجاز است.");
      return;
    }
    if (file.size > MAX_MINUTES_BYTES) {
      setError("حجم فایل صورت‌جلسه نباید بیشتر از ۱۰ مگابایت باشد.");
      return;
    }
    onUpload(file);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="minutes-upload-title"
    >
      <div
        className="absolute inset-0 bg-black/40"
        onClick={() => !busy && onClose()}
      />
      <form
        onSubmit={handleSubmit}
        className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-xl"
      >
        <h2 id="minutes-upload-title" className="text-lg font-bold text-slate-800">
          ثبت صورت‌جلسه دفاع
        </h2>
        <p className="mt-1 text-xs text-slate-500">{item.title}</p>

        {item.minutes && (
          <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-700">
            <p className="font-semibold">
              آخرین نسخه: نسخه {toPersianDigits(item.minutes.version ?? 1)}
            </p>
            <p className="mt-0.5 text-slate-500">
              بارگذاری‌شده در {formatDateTimeFa(item.minutes.uploadedAt)}
            </p>
          </div>
        )}

        <label className="mt-4 block rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-5 text-center transition hover:border-brand-400">
          <Upload size={24} className="mx-auto text-slate-400" />
          <span className="mt-2 block text-sm font-medium text-slate-700">
            {file ? file.name : "انتخاب فایل صورت‌جلسه (PDF)"}
          </span>
          <input
            type="file"
            accept="application/pdf,.pdf"
            onChange={(e) => {
              setFile(e.target.files?.[0] || null);
              setError("");
            }}
            className="sr-only"
          />
        </label>

        {error && (
          <p role="alert" className="mt-2 text-xs text-red-600">
            {error}
          </p>
        )}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            انصراف
          </button>
          <button
            type="submit"
            disabled={busy}
            className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {busy ? "در حال بارگذاری..." : "ثبت صورت‌جلسه"}
          </button>
        </div>
      </form>
    </div>
  );
}

/** صفحه‌ی دفاع‌های کارشناس (گام ۷): نهایی‌سازی زمان و مکان + ثبت صورت‌جلسه */
export function ExpertDefensesPage() {
  const { success, error: toastError } = useToast();

  const [tab, setTab] = useState("pending_final");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [finalizeTarget, setFinalizeTarget] = useState(null);
  const [returnTarget, setReturnTarget] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [minutesTarget, setMinutesTarget] = useState(null);
  const [downloadingId, setDownloadingId] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    expert
      .defenses({ tab })
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res?.items)
          ? res.items
          : [];
        setRows(list);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [tab, reloadKey]);

  const closeFinalize = useCallback(() => setFinalizeTarget(null), []);
  const closeReturn = useCallback(() => setReturnTarget(null), []);
  const closeCancel = useCallback(() => setCancelTarget(null), []);
  const closeMinutes = useCallback(() => setMinutesTarget(null), []);

  const handleFinalize = async (payload) => {
    if (!finalizeTarget || busy) return;
    setBusy(true);
    try {
      await expert.finalizeDefense(finalizeTarget.id, payload);
      success("زمان و مکان دفاع نهایی شد و به دانشجو و تیم علمی اطلاع‌رسانی شد.");
      setFinalizeTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toastError(err.message);
      if (err.status === 409) setReloadKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  const handleReturnSlot = async (reason) => {
    if (!returnTarget || busy) return;
    setBusy(true);
    try {
      await expert.returnSlot(returnTarget.id, reason);
      success("زمان انتخابی بازگردانده شد.");
      setReturnTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toastError(err.message);
      if (err.status === 409) setReloadKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  const handleCancelDefense = async (reason) => {
    if (!cancelTarget || busy) return;
    setBusy(true);
    try {
      await expert.cancelDefense(cancelTarget.id, reason);
      success("فرایند دفاع لغو شد.");
      setCancelTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toastError(err.message);
      if (err.status === 409) setReloadKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  const handleUploadMinutes = async (file) => {
    if (!minutesTarget || busy) return;
    setBusy(true);
    try {
      await expert.uploadMinutes(minutesTarget.id, file);
      success("صورت‌جلسه دفاع با موفقیت ثبت شد.");
      setMinutesTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toastError(err.message);
      if (err.status === 409) setReloadKey((k) => k + 1);
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadMinutes = async (item) => {
    if (!item.minutes?.fileUrl || downloadingId != null) return;
    setDownloadingId(item.id);
    try {
      await files.downloadMinutes(
        item.minutes.fileUrl,
        `minutes-${item.thesisCode || item.id}-v${item.minutes.version ?? 1}.pdf`
      );
    } catch (err) {
      toastError(err.message);
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-800">دفاع‌ها</h1>
        <p className="mt-1 text-sm text-slate-500">
          تأیید نهایی زمان و مکان جلسات دفاع و بارگذاری صورت‌جلسه
        </p>
      </div>

      <div role="tablist" className="flex gap-2">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "pending_final"}
          onClick={() => setTab("pending_final")}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
            tab === "pending_final"
              ? "bg-brand-600 text-white"
              : "bg-white text-slate-600 hover:bg-slate-100"
          }`}
        >
          در انتظار نهایی‌سازی
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "approved"}
          onClick={() => setTab("approved")}
          className={`rounded-lg px-4 py-2 text-sm font-semibold ${
            tab === "approved"
              ? "bg-brand-600 text-white"
              : "bg-white text-slate-600 hover:bg-slate-100"
          }`}
        >
          نهایی‌شده
        </button>
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : rows.length === 0 ? (
        <EmptyState
          title={
            tab === "pending_final"
              ? "جلسه‌ای در انتظار نهایی‌سازی نیست"
              : "هنوز دفاع نهایی‌شده‌ای ثبت نشده است"
          }
        />
      ) : (
        <ul className="space-y-4">
          {rows.map((item) => (
            <li
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-base font-bold text-slate-800">
                    {item.title || "—"}
                  </h2>
                  <p className="text-sm text-slate-600">
                    دانشجو: {item.studentName || "—"}
                    {item.studentCode ? ` (${item.studentCode})` : ""}
                  </p>
                  <p className="text-xs text-slate-500">
                    زمان دفاع:{" "}
                    {formatDateTimeFa(item.finalStart || item.selectedSlot?.start)}
                    {(item.finalEnd || item.selectedSlot?.end)
                      ? ` تا ${formatDateTimeFa(item.finalEnd || item.selectedSlot?.end)}`
                      : ""}
                  </p>
                  {item.location && (
                    <p className="inline-flex items-center gap-1 text-xs text-slate-600">
                      <MapPin size={14} />
                      مکان: {item.location}
                    </p>
                  )}
                </div>
                <StatusBadge
                  type="request"
                  value={
                    item.status ||
                    (tab === "pending_final" ? "pending_final_expert" : "approved")
                  }
                />
              </div>

              {Array.isArray(item.team) && item.team.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
                  {item.team.map((m, i) => (
                    <li key={m.id || i} className="rounded-lg bg-slate-100 px-2.5 py-1">
                      {formatTeamRoles(m.roles ?? m.roleLabel ?? m.role)}:{" "}
                      {m.name || m.fullName || m.professorName || "—"}
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-4 flex flex-wrap items-center gap-2">
                {tab === "pending_final" ? (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setFinalizeTarget(item)}
                      className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      تأیید نهایی و تعیین مکان
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setReturnTarget(item)}
                      className="rounded-lg border border-amber-300 px-4 py-2 text-sm font-semibold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                    >
                      بازگرداندن زمان
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setCancelTarget(item)}
                      className="rounded-lg border border-rose-200 px-4 py-2 text-sm font-semibold text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                    >
                      لغو فرایند
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setMinutesTarget(item)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                    >
                      <FileUp size={16} />
                      {item.minutes ? "به‌روزرسانی صورت‌جلسه" : "ثبت صورت‌جلسه"}
                    </button>
                    {item.minutes?.fileUrl && (
                      <button
                        type="button"
                        disabled={downloadingId === item.id}
                        onClick={() => handleDownloadMinutes(item)}
                        className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        {downloadingId === item.id
                          ? "در حال دریافت..."
                          : `دانلود صورت‌جلسه (نسخه ${toPersianDigits(item.minutes.version ?? 1)})`}
                      </button>
                    )}
                  </>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}

      <FinalizeModal
        item={finalizeTarget}
        open={Boolean(finalizeTarget)}
        busy={busy}
        onClose={closeFinalize}
        onConfirm={handleFinalize}
      />

      <ReasonDialog
        open={Boolean(returnTarget)}
        title="بازگرداندن زمان دفاع"
        description="با بازگرداندن زمان، در صورت وجود اسلات دیگر دانشجو دوباره زمان انتخاب می‌کند وگرنه درخواست نیازمند اصلاح می‌شود."
        label="دلیل بازگرداندن (۵ تا ۵۰۰ کاراکتر)"
        confirmLabel="بازگرداندن زمان"
        danger={false}
        busy={busy}
        onConfirm={handleReturnSlot}
        onCancel={closeReturn}
      />

      <ReasonDialog
        open={Boolean(cancelTarget)}
        title="لغو فرایند دفاع"
        description="با لغو فرایند، این درخواست با وضعیت ردشده بسته می‌شود."
        label="دلیل لغو (۵ تا ۵۰۰ کاراکتر)"
        confirmLabel="لغو فرایند"
        busy={busy}
        onConfirm={handleCancelDefense}
        onCancel={closeCancel}
      />

      <MinutesModal
        item={minutesTarget}
        open={Boolean(minutesTarget)}
        busy={busy}
        onClose={closeMinutes}
        onUpload={handleUploadMinutes}
      />
    </div>
  );
}
