import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { CalendarCheck } from "lucide-react";
import { defenseRequests } from "../../../services/api.js";
import { Loading } from "../../../components/ui/Loading.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { StatusBadge } from "../../../components/ui/StatusBadge.jsx";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.jsx";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import { notifyUnreadChanged } from "../../../hooks/useUnreadCount.js";
import { REQUEST_STATUS, REQUEST_STATUS_LABELS } from "../../../lib/constants.js";
import {
  formatDateTimeFa,
  formatRangeFa,
  formatTeamRoles,
} from "../../../lib/formatters.js";

const statusText = (code) =>
  code ? REQUEST_STATUS_LABELS[code] || code : "—";

export function DefenseRequestDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [cancelling, setCancelling] = useState(false);

  const [selectedSlotId, setSelectedSlotId] = useState("");
  const [confirmSlot, setConfirmSlot] = useState(null);
  const [selectingSlot, setSelectingSlot] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    defenseRequests
      .getById(id)
      .then((res) => {
        if (cancelled) return;
        setData(res);
        const firstSlot = Array.isArray(res?.commonSlots) ? res.commonSlots[0] : null;
        setSelectedSlotId(
          firstSlot ? String(firstSlot.id ?? `${firstSlot.start}_${firstSlot.end}`) : ""
        );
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
  }, [id, reloadKey]);

  const closeConfirmSlot = useCallback(() => setConfirmSlot(null), []);

  const handleCancel = async () => {
    if (cancelling) return;
    setCancelling(true);
    try {
      await defenseRequests.cancel(id);
      success("درخواست لغو شد.");
      navigate("/student/requests");
    } catch (err) {
      toastError(err.message);
      if (err.status === 409) setReloadKey((k) => k + 1);
    } finally {
      setCancelling(false);
    }
  };

  const handleConfirmSlot = async () => {
    if (!confirmSlot || selectingSlot) return;
    setSelectingSlot(true);
    try {
      const slotId =
        confirmSlot.id ?? `${confirmSlot.start}_${confirmSlot.end}`;
      const updated = await defenseRequests.selectSlot(id, slotId);
      success("زمان انتخابی ثبت و برای تأیید نهایی به کارشناس ارسال شد.");
      setConfirmSlot(null);
      notifyUnreadChanged();
      if (updated?.id) setData(updated);
      else setReloadKey((k) => k + 1);
    } catch (err) {
      toastError(err.message);
      if (err.status === 409) {
        setConfirmSlot(null);
        setReloadKey((k) => k + 1);
      }
    } finally {
      setSelectingSlot(false);
    }
  };

  if (loading) return <Loading />;
  if (error)
    return (
      <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
    );
  if (!data) return null;

  const commonSlots = Array.isArray(data.commonSlots) ? data.commonSlots : [];
  const canSelectSlot =
    data.status === REQUEST_STATUS.PENDING_STUDENT_APPROVAL &&
    commonSlots.length > 0;
  const canEdit =
    data.status === REQUEST_STATUS.NEEDS_REVISION ||
    data.status === REQUEST_STATUS.DRAFT;
  const canCancel = [
    REQUEST_STATUS.DRAFT,
    REQUEST_STATUS.PENDING_EXPERT,
    REQUEST_STATUS.PENDING_PROFESSORS,
    REQUEST_STATUS.NEEDS_REVISION,
    REQUEST_STATUS.PENDING_STUDENT_APPROVAL,
    REQUEST_STATUS.PENDING_FINAL_EXPERT,
  ].includes(data.status);

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-slate-800">
          جزئیات درخواست
        </h1>
        <Link
          to="/student/requests"
          className="text-sm text-brand-600 hover:underline"
        >
          بازگشت به لیست
        </Link>
      </div>

      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <p className="text-lg font-bold text-slate-800">{data.title}</p>
          <StatusBadge
            type="request"
            value={data.status}
            label={data.statusLabel}
          />
        </div>
        <p className="text-sm">
          <span className="font-semibold">کد پایان‌نامه:</span>{" "}
          {data.thesisCode || "—"}
        </p>
        <p className="text-sm">
          <span className="font-semibold">بازه پیشنهادی:</span>{" "}
          {formatRangeFa(data.defenseStartDate, data.defenseEndDate)}
        </p>
        <p className="text-sm">
          <span className="font-semibold">تاریخ ثبت:</span>{" "}
          {formatDateTimeFa(data.createdAt)}
        </p>
        {data.abstract && (
          <p className="whitespace-pre-wrap text-sm leading-6 text-slate-700">
            <span className="font-semibold text-slate-800">چکیده:</span>{" "}
            {data.abstract}
          </p>
        )}
        {Array.isArray(data.keywords) && data.keywords.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {data.keywords.map((k, i) => (
              <span
                key={i}
                className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-700"
              >
                {k}
              </span>
            ))}
          </div>
        )}
        {data.reviewerComment &&
          [
            REQUEST_STATUS.NEEDS_REVISION,
            REQUEST_STATUS.PENDING_STUDENT_APPROVAL,
            REQUEST_STATUS.REJECTED_BY_EXPERT,
          ].includes(data.status) && (
            <p
              className={`rounded-xl border p-3.5 text-sm ${
                data.status === REQUEST_STATUS.REJECTED_BY_EXPERT
                  ? "border-rose-200 bg-rose-50 text-rose-800"
                  : "border-orange-200 bg-orange-50 text-orange-800"
              }`}
            >
              <span className="font-semibold">
                {data.status === REQUEST_STATUS.REJECTED_BY_EXPERT
                  ? "دلیل رد: "
                  : "توضیح کارشناس: "}
              </span>
              {data.reviewerComment}
            </p>
          )}
        {!data.reviewerComment && data.rejectionReason && (
          <p className="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm text-rose-800">
            <span className="font-semibold">دلیل رد:</span>{" "}
            {data.rejectionReason}
          </p>
        )}
        {!data.reviewerComment && data.revisionNote && (
          <p className="rounded-lg bg-orange-50 p-3 text-sm text-orange-700">
            <span className="font-semibold">یادداشت اصلاح:</span>{" "}
            {data.revisionNote}
          </p>
        )}
      </div>

      {data.status === REQUEST_STATUS.PENDING_STUDENT_APPROVAL && (
        <section className="space-y-3 rounded-xl border border-purple-200 bg-purple-50/40 p-5">
          <h2 className="text-base font-bold text-slate-800">
            انتخاب زمان مشترک دفاع
          </h2>
          {commonSlots.length === 0 ? (
            <p className="text-sm text-amber-700">
              هنوز زمان مشترکی محاسبه نشده است.
            </p>
          ) : (
            <>
              <div className="space-y-2">
                {commonSlots.map((slot) => {
                  const slotKey = String(slot.id ?? `${slot.start}_${slot.end}`);
                  const checked = selectedSlotId === slotKey;
                  return (
                    <label
                      key={slotKey}
                      className={`flex cursor-pointer items-center gap-3 rounded-xl border bg-white px-3.5 py-2.5 text-sm transition ${
                        checked
                          ? "border-brand-500 bg-brand-50/70 font-semibold text-brand-800"
                          : "border-slate-200 hover:bg-slate-50"
                      }`}
                    >
                      <input
                        type="radio"
                        name="common-slot"
                        value={slotKey}
                        checked={checked}
                        onChange={() => setSelectedSlotId(slotKey)}
                        className="h-4 w-4 accent-brand-600"
                      />
                      <span>
                        {formatDateTimeFa(slot.start)} تا{" "}
                        {formatDateTimeFa(slot.end)}
                      </span>
                    </label>
                  );
                })}
              </div>
              {canSelectSlot && (
                <button
                  type="button"
                  disabled={!selectedSlotId || selectingSlot}
                  onClick={() =>
                    setConfirmSlot(
                      commonSlots.find(
                        (s) =>
                          String(s.id ?? `${s.start}_${s.end}`) ===
                          selectedSlotId
                      )
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CalendarCheck size={16} />
                  تأیید زمان دفاع
                </button>
              )}
            </>
          )}
        </section>
      )}

      {Array.isArray(data.team) && data.team.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 text-lg font-bold text-slate-800">تیم علمی</h2>
          <ul className="space-y-3 text-sm">
            {data.team.map((m, i) => {
              const displayName =
                m.name || m.fullName || m.professorName || m.professorId || "—";
              const roles = m.roles ?? m.roleLabel ?? m.role;
              return (
                <li
                  key={m.id ?? `${m.professorId ?? "ext"}-${i}`}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/70 p-3"
                >
                  <div className="space-y-0.5">
                    <p className="font-medium text-slate-800">
                      {formatTeamRoles(roles)}: {displayName}
                    </p>
                    {m.isExternal && (
                      <p className="text-xs text-slate-500">
                        {m.universityName ? `دانشگاه: ${m.universityName}` : ""}
                        {m.universityName && m.email ? " · " : ""}
                        {m.email ? (
                          <span dir="ltr">{m.email}</span>
                        ) : null}
                      </p>
                    )}
                    {m.rejectReason && (
                      <p className="text-xs text-red-600">
                        دلیل: {m.rejectReason}
                      </p>
                    )}
                  </div>
                  {m.status && (
                    <StatusBadge
                      type="member"
                      value={m.status}
                      label={m.statusLabel}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {Array.isArray(data.history) && data.history.length > 0 && (
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 text-lg font-bold text-slate-800">تاریخچه</h2>
          <ul className="space-y-2.5 text-xs">
            {data.history.map((h, i) => (
              <li
                key={h.id ?? i}
                className="border-s-2 border-slate-200 ps-3"
              >
                <p className="font-semibold text-slate-700">
                  {h.fromStatus
                    ? `${statusText(h.fromStatus)} ← ${statusText(h.toStatus)}`
                    : h.toStatus
                    ? statusText(h.toStatus)
                    : h.action || "تغییر وضعیت"}
                </p>
                <p className="mt-0.5 text-slate-500">
                  {formatDateTimeFa(h.changedAt ?? h.at)}
                  {h.actorName || h.actor ? ` — ${h.actorName || h.actor}` : ""}
                </p>
                {(h.comment || h.note || h.reason) && (
                  <p className="mt-0.5 text-slate-600">
                    {h.comment || h.note || h.reason}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        {canEdit && (
          <Link
            to={`/student/requests/${id}/edit`}
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            {data.status === REQUEST_STATUS.DRAFT
              ? "ویرایش و ارسال"
              : "اصلاح و ارسال مجدد"}
          </Link>
        )}
        {canCancel && (
          <button
            type="button"
            onClick={handleCancel}
            disabled={cancelling}
            className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
          >
            {cancelling ? "در حال لغو..." : "لغو درخواست"}
          </button>
        )}
      </div>

      <ConfirmDialog
        open={Boolean(confirmSlot)}
        title="تأیید نهایی زمان پیشنهادی"
        message={
          confirmSlot
            ? `آیا زمان «${formatDateTimeFa(confirmSlot.start)} تا ${formatDateTimeFa(confirmSlot.end)}» برای دفاع انتخاب شود؟ پس از تأیید، برای نهایی‌سازی زمان و مکان به کارشناس ارسال می‌شود.`
            : ""
        }
        confirmLabel="تأیید زمان"
        busy={selectingSlot}
        onConfirm={handleConfirmSlot}
        onCancel={closeConfirmSlot}
      />
    </div>
  );
}
