import { useCallback, useEffect, useState } from "react";
import { CalendarClock, Plus, Trash2 } from "lucide-react";
import { EmptyState } from "../../../components/ui/EmptyState.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { JalaliDatePicker } from "../../../components/ui/JalaliDatePicker.jsx";
import { Loading } from "../../../components/ui/Loading.jsx";
import { ReasonDialog } from "../../../components/ui/ReasonDialog.jsx";
import { StatusBadge } from "../../../components/ui/StatusBadge.jsx";
import { TimePicker24 } from "../../../components/ui/TimePicker24.jsx";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import { DEGREE_LEVEL_LABELS, REQUEST_STATUS } from "../../../lib/constants.js";
import {
  extractDateOnly,
  formatDateTimeFa,
  formatRangeFa,
  formatTeamRoles,
} from "../../../lib/formatters.js";
import { iranDateTimeToUtcIso } from "../../../lib/jalali.js";
import { toPersianDigits } from "../../../lib/digits.js";
import { validateFreeTimes } from "../../../lib/validation.js";
import { professor } from "../../../services/api.js";

function FreeTimesModal({ thesis, open, busy, onClose, onSave }) {
  const [date, setDate] = useState("");
  const [startTime, setStartTime] = useState("09:00");
  const [endTime, setEndTime] = useState("11:00");
  const [slots, setSlots] = useState([]);
  const [error, setError] = useState("");

  const rangeStart = extractDateOnly(thesis?.defenseStartDate);
  const rangeEnd = extractDateOnly(thesis?.defenseEndDate);

  useEffect(() => {
    if (!open || !thesis) return;
    setDate(rangeStart || "");
    setStartTime("09:00");
    setEndTime("11:00");
    setSlots(
      Array.isArray(thesis.freeTimes)
        ? thesis.freeTimes.map((s) => ({ start: s.start, end: s.end }))
        : []
    );
    setError("");
    const onKey = (e) => {
      if (e.key === "Escape" && !busy) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, thesis, rangeStart, busy, onClose]);

  if (!open || !thesis) return null;

  const addSlot = () => {
    setError("");
    if (!date || !startTime || !endTime) {
      setError("تاریخ، ساعت شروع و ساعت پایان را وارد کنید.");
      return;
    }
    const startIso = iranDateTimeToUtcIso(date, startTime);
    const endIso = iranDateTimeToUtcIso(date, endTime);
    if (!startIso || !endIso || new Date(startIso) >= new Date(endIso)) {
      setError("ساعت شروع باید قبل از ساعت پایان باشد.");
      return;
    }
    const candidate = { start: startIso, end: endIso };
    const nextSlots = [...slots, candidate];
    const errs = validateFreeTimes(nextSlots, { rangeStart, rangeEnd });
    if (errs.slots) {
      setError(errs.slots);
      return;
    }
    setSlots(nextSlots.sort((a, b) => new Date(a.start) - new Date(b.start)));
  };

  const removeSlot = (idx) => {
    setSlots((list) => list.filter((_, i) => i !== idx));
    setError("");
  };

  const handleSave = () => {
    const errs = validateFreeTimes(slots, { rangeStart, rangeEnd });
    if (errs.slots) {
      setError(errs.slots);
      return;
    }
    onSave(slots);
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="free-times-title"
    >
      <div
        className="absolute inset-0 bg-black/40"
        onClick={() => !busy && onClose()}
      />
      <div className="relative max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <h2 id="free-times-title" className="text-lg font-bold text-slate-800">
          انتخاب زمان‌های آزاد دفاع
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          پایان‌نامه: {thesis.title}
        </p>
        <p className="mt-1 text-xs font-medium text-brand-700">
          بازه پیشنهادی دانشجو:{" "}
          {formatRangeFa(thesis.defenseStartDate, thesis.defenseEndDate)}
        </p>

        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="grid gap-3 sm:grid-cols-[1.35fr_1fr_1fr]">
            <div className="block text-xs font-medium text-slate-700">
              <label htmlFor="free-time-date" className="block">
                تاریخ (شمسی)
              </label>
              <JalaliDatePicker
                id="free-time-date"
                min={rangeStart || undefined}
                max={rangeEnd || undefined}
                value={date}
                onChange={setDate}
                ariaLabel="انتخاب تاریخ شمسی"
                className="mt-1"
              />
            </div>
            <div className="block text-xs font-medium text-slate-700">
              <label htmlFor="free-time-start" className="block">
                از ساعت
              </label>
              <TimePicker24
                id="free-time-start"
                value={startTime}
                onChange={setStartTime}
                ariaLabel="انتخاب ساعت شروع (۲۴ ساعته)"
                className="mt-1"
              />
            </div>
            <div className="block text-xs font-medium text-slate-700">
              <label htmlFor="free-time-end" className="block">
                تا ساعت
              </label>
              <TimePicker24
                id="free-time-end"
                value={endTime}
                onChange={setEndTime}
                ariaLabel="انتخاب ساعت پایان (۲۴ ساعته)"
                className="mt-1"
              />
            </div>
          </div>
          <button
            type="button"
            onClick={addSlot}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50/50 px-3.5 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-50"
          >
            <Plus size={14} />
            افزودن بازه زمانی
          </button>
        </div>

        <div className="mt-4">
          <h3 className="text-sm font-bold text-slate-700">
            زمان‌های انتخاب‌شده ({toPersianDigits(slots.length)})
          </h3>
          {slots.length === 0 ? (
            <p className="mt-2 text-xs text-slate-400">
              هنوز زمانی اضافه نشده است.
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {slots.map((s, idx) => (
                <li
                  key={`${s.start}-${s.end}-${idx}`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  <span className="font-medium text-slate-700">
                    {formatDateTimeFa(s.start)} تا {formatDateTimeFa(s.end)}
                  </span>
                  <button
                    type="button"
                    onClick={() => removeSlot(idx)}
                    aria-label="حذف زمان"
                    className="rounded p-1 text-red-500 hover:bg-red-50"
                  >
                    <Trash2 size={14} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {error && (
          <p role="alert" className="mt-3 text-xs font-medium text-red-600">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-700 hover:bg-slate-50 disabled:opacity-50"
          >
            انصراف
          </button>
          <button
            type="button"
            onClick={handleSave}
            disabled={busy || slots.length === 0}
            className="rounded-lg bg-brand-600 px-5 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {busy ? "در حال ثبت..." : "ثبت زمان‌ها"}
          </button>
        </div>
      </div>
    </div>
  );
}

/** صفحه‌ی پایان‌نامه‌های مرتبط استاد (گام ۶): ثبت زمان‌های آزاد یا اعلام عدم سازگاری با بازه */
export function RelatedThesesPage() {
  const { success, error: toastError } = useToast();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [timeTarget, setTimeTarget] = useState(null);
  const [incompatTarget, setIncompatTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    professor
      .theses()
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
  }, [reloadKey]);

  const closeTimeModal = useCallback(() => setTimeTarget(null), []);
  const closeIncompatModal = useCallback(() => setIncompatTarget(null), []);

  const handleSaveTimes = async (slots) => {
    if (!timeTarget || busy) return;
    setBusy(true);
    try {
      await professor.submitFreeTimes(timeTarget.requestId ?? timeTarget.id, slots);
      success("زمان‌های آزاد شما با موفقیت ثبت شد.");
      setTimeTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toastError(err.message);
      if (err.status === 409) {
        setTimeTarget(null);
        setReloadKey((k) => k + 1);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleMarkIncompatible = async (reason) => {
    if (!incompatTarget || busy) return;
    setBusy(true);
    try {
      await professor.markIncompatible(
        incompatTarget.requestId ?? incompatTarget.id,
        reason
      );
      success("عدم سازگاری با بازه ثبت شد و درخواست برای تغییر بازه به دانشجو بازگشت.");
      setIncompatTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toastError(err.message);
      if (err.status === 409) {
        setIncompatTarget(null);
        setReloadKey((k) => k + 1);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-800">
          پایان‌نامه‌های مرتبط
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          پایان‌نامه‌هایی که همکاری در آن‌ها را پذیرفته‌اید — ثبت زمان‌های آزاد یا اعلام عدم سازگاری با بازه
        </p>
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : rows.length === 0 ? (
        <EmptyState
          title="پایان‌نامه مرتبطی ثبت نشده است"
          description="ابتدا از بخش «اعلان‌ها» درخواست‌های همکاری را بپذیرید."
        />
      ) : (
        <ul className="space-y-4">
          {rows.map((item) => {
            const id = item.requestId ?? item.id;
            const status = item.memberStatus || item.status || "pending_time";
            const canSubmitTime =
              (status === "pending_time" || status === "time_recorded") &&
              (!item.requestStatus ||
                item.requestStatus === REQUEST_STATUS.PENDING_PROFESSORS);
            const degreeLabel = item.degreeLevel
              ? DEGREE_LEVEL_LABELS[item.degreeLevel] || item.degreeLevel
              : "";
            return (
              <li
                key={id}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-semibold text-brand-700">
                      نقش شما: {formatTeamRoles(item.roles ?? item.roleLabel ?? item.role)}
                    </p>
                    <h2 className="text-lg font-bold text-slate-800">
                      {item.title || "—"}
                    </h2>
                    <p className="text-sm text-slate-600">
                      دانشجو: {item.studentName || "—"}
                      {item.studentCode ? ` (${item.studentCode})` : ""}
                    </p>
                    {(item.fieldName || degreeLabel) && (
                      <p className="text-xs text-slate-500">
                        {[item.fieldName, degreeLabel].filter(Boolean).join(" | ")}
                      </p>
                    )}
                    <p className="text-xs text-slate-600">
                      بازه پیشنهادی:{" "}
                      {formatRangeFa(item.defenseStartDate, item.defenseEndDate)}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {item.requestStatus && (
                      <StatusBadge type="request" value={item.requestStatus} />
                    )}
                    <StatusBadge type="member" value={status} />
                  </div>
                </div>

                {item.abstract && (
                  <p className="mt-3 line-clamp-2 text-xs leading-6 text-slate-600">
                    چکیده: {item.abstract}
                  </p>
                )}

                {Array.isArray(item.freeTimes) && item.freeTimes.length > 0 && (
                  <div className="mt-3 rounded-lg bg-emerald-50 p-3">
                    <p className="text-xs font-semibold text-emerald-800">
                      زمان‌های ثبت‌شده شما:
                    </p>
                    <ul className="mt-1 space-y-1 text-xs text-emerald-700">
                      {item.freeTimes.map((s, i) => (
                        <li key={i}>
                          {formatDateTimeFa(s.start)} تا {formatDateTimeFa(s.end)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {canSubmitTime && (
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setTimeTarget(item)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                    >
                      <CalendarClock size={16} />
                      {status === "time_recorded" ? "ویرایش زمان‌ها" : "ثبت زمان‌ها"}
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setIncompatTarget(item)}
                      className="rounded-lg border border-orange-300 px-4 py-2 text-sm font-semibold text-orange-700 hover:bg-orange-50 disabled:opacity-50"
                    >
                      در این بازه آزاد نیستم
                    </button>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}

      <FreeTimesModal
        thesis={timeTarget}
        open={Boolean(timeTarget)}
        busy={busy}
        onClose={closeTimeModal}
        onSave={handleSaveTimes}
      />

      <ReasonDialog
        open={Boolean(incompatTarget)}
        title="اعلام عدم سازگاری با بازه"
        description="این گزینه رد همکاری نیست؛ تنها درخواست تغییر بازه زمانی به دانشجو ارسال می‌شود و تأیید همکاری شما حفظ می‌گردد."
        label="توضیح (اجباری)"
        confirmLabel="ارسال به دانشجو"
        danger={false}
        busy={busy}
        onConfirm={handleMarkIncompatible}
        onCancel={closeIncompatModal}
      />
    </div>
  );
}
