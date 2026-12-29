import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarCheck, Check, CheckCheck } from "lucide-react";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.jsx";
import { EmptyState } from "../../../components/ui/EmptyState.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { Loading } from "../../../components/ui/Loading.jsx";
import { StatusBadge } from "../../../components/ui/StatusBadge.jsx";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import { notifyUnreadChanged } from "../../../hooks/useUnreadCount.js";
import { REQUEST_STATUS } from "../../../lib/constants.js";
import {
  formatDateTimeFa,
  formatTeamRoles,
} from "../../../lib/formatters.js";
import { defenseRequests, notifications } from "../../../services/api.js";

function SlotSelectionCard({ request, busy, onConfirm }) {
  const slots = Array.isArray(request.commonSlots) ? request.commonSlots : [];
  const [selectedId, setSelectedId] = useState(slots[0]?.id ?? "");

  return (
    <li className="rounded-xl border border-purple-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="space-y-1">
          <h3 className="text-base font-bold text-slate-800">
            {request.title || "—"}
          </h3>
          {request.thesisCode && (
            <p className="text-xs text-slate-500">
              کد پایان‌نامه: {request.thesisCode}
            </p>
          )}
        </div>
        <StatusBadge type="request" value="pending_student_approval" />
      </div>

      {Array.isArray(request.team) && request.team.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2 text-xs text-slate-600">
          {request.team.map((m, i) => (
            <li
              key={m.id || i}
              className="rounded-lg bg-slate-100 px-2.5 py-1"
            >
              {formatTeamRoles(m.roles ?? m.roleLabel ?? m.role)}:{" "}
              {m.name || m.fullName || m.professorName || "—"}
              {m.isExternal && m.universityName ? ` (${m.universityName})` : ""}
            </li>
          ))}
        </ul>
      )}

      <div className="mt-4 space-y-2">
        <p className="text-sm font-semibold text-slate-700">
          زمان‌های مشترک پیشنهادی (یکی را انتخاب کنید):
        </p>
        {slots.length === 0 ? (
          <p className="text-xs text-amber-700">
            هنوز زمان مشترکی محاسبه نشده است.
          </p>
        ) : (
          <div className="space-y-2">
            {slots.map((slot) => {
              const id = slot.id ?? `${slot.start}_${slot.end}`;
              const checked = String(selectedId) === String(id);
              return (
                <label
                  key={id}
                  className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3.5 py-2.5 text-sm transition ${
                    checked
                      ? "border-brand-500 bg-brand-50/70 font-semibold text-brand-800"
                      : "border-slate-200 hover:bg-slate-50"
                  }`}
                >
                  <input
                    type="radio"
                    name={`slot-${request.id}`}
                    value={id}
                    checked={checked}
                    onChange={() => setSelectedId(id)}
                    className="h-4 w-4 accent-brand-600"
                  />
                  <span>
                    {formatDateTimeFa(slot.start)} تا {formatDateTimeFa(slot.end)}
                  </span>
                </label>
              );
            })}
          </div>
        )}
      </div>

      {slots.length > 0 && (
        <button
          type="button"
          disabled={!selectedId || busy}
          onClick={() => onConfirm(request, slots.find((s) => String(s.id ?? `${s.start}_${s.end}`) === String(selectedId)))}
          className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          <CalendarCheck size={16} />
          تأیید زمان دفاع
        </button>
      )}
    </li>
  );
}

/** صفحه‌ی اعلان‌های دانشجو (گام ۷): انتخاب زمان مشترک دفاع + اعلان‌های سامانه */
export function StudentNotificationsPage() {
  const { success, error: toastError } = useToast();

  const [pendingApproval, setPendingApproval] = useState([]);
  const [notifItems, setNotifItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [confirmTarget, setConfirmTarget] = useState(null); // { request, slot }
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    Promise.all([
      defenseRequests.listMine().catch(() => []),
      notifications.list().catch(() => []),
    ])
      .then(([reqs, notifs]) => {
        if (cancelled) return;
        const rList = Array.isArray(reqs)
          ? reqs
          : Array.isArray(reqs?.items)
          ? reqs.items
          : [];
        const nList = Array.isArray(notifs)
          ? notifs
          : Array.isArray(notifs?.items)
          ? notifs.items
          : [];
        setPendingApproval(
          rList.filter((r) => r.status === REQUEST_STATUS.PENDING_STUDENT_APPROVAL)
        );
        setNotifItems(nList);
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

  const closeConfirm = useCallback(() => setConfirmTarget(null), []);

  const handleConfirmSlot = async () => {
    if (!confirmTarget || busy) return;
    setBusy(true);
    try {
      const slotId =
        confirmTarget.slot?.id ??
        `${confirmTarget.slot?.start}_${confirmTarget.slot?.end}`;
      await defenseRequests.selectSlot(confirmTarget.request.id, slotId);
      success("زمان انتخابی ثبت و برای تأیید نهایی به کارشناس ارسال شد.");
      setConfirmTarget(null);
      notifyUnreadChanged();
      setReloadKey((k) => k + 1);
    } catch (err) {
      toastError(err.message);
      if (err.status === 409) {
        setConfirmTarget(null);
        setReloadKey((k) => k + 1);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleMarkRead = async (id) => {
    try {
      await notifications.markRead(id);
      setNotifItems((list) =>
        list.map((n) => (String(n.id) === String(id) ? { ...n, isRead: true } : n))
      );
      notifyUnreadChanged();
    } catch (err) {
      toastError(err.message);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await notifications.markAllRead();
      setNotifItems((list) => list.map((n) => ({ ...n, isRead: true })));
      notifyUnreadChanged();
      success("همه‌ی اعلان‌ها خوانده‌شده علامت خوردند.");
    } catch (err) {
      toastError(err.message);
    }
  };

  const unreadCount = notifItems.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-800">اعلان‌ها</h1>
        <p className="mt-1 text-sm text-slate-500">
          انتخاب زمان مشترک دفاع و پیام‌های سامانه
        </p>
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : (
        <>
          {pendingApproval.length > 0 && (
            <section className="space-y-3">
              <h2 className="text-lg font-bold text-slate-700">
                در انتظار انتخاب زمان دفاع
              </h2>
              <ul className="space-y-4">
                {pendingApproval.map((req) => (
                  <SlotSelectionCard
                    key={req.id}
                    request={req}
                    busy={busy}
                    onConfirm={(request, slot) =>
                      setConfirmTarget({ request, slot })
                    }
                  />
                ))}
              </ul>
            </section>
          )}

          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-700">پیام‌های سامانه</h2>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <CheckCheck size={14} />
                  علامت‌گذاری همه به‌عنوان خوانده‌شده
                </button>
              )}
            </div>

            {notifItems.length === 0 ? (
              <EmptyState title="اعلانی وجود ندارد" />
            ) : (
              <ul className="space-y-2">
                {notifItems.map((n) => (
                  <li
                    key={n.id}
                    className={`flex flex-wrap items-start justify-between gap-3 rounded-2xl border p-4 shadow-xs transition ${
                      n.isRead
                        ? "border-slate-200/90 bg-white"
                        : "border-brand-200 bg-brand-50/60"
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <p className="text-sm font-semibold text-slate-800">
                        {n.title || "اعلان سامانه"}
                      </p>
                      <p className="text-sm text-slate-600">{n.message || "—"}</p>
                      <div className="flex flex-wrap items-center gap-3 pt-1">
                        <span className="text-xs text-slate-400">
                          {formatDateTimeFa(n.createdAt)}
                        </span>
                        {n.requestId && (
                          <Link
                            to={`/student/requests/${n.requestId}`}
                            className="text-xs font-medium text-brand-600 hover:underline"
                          >
                            مشاهده درخواست
                          </Link>
                        )}
                      </div>
                    </div>
                    {!n.isRead && (
                      <button
                        type="button"
                        onClick={() => handleMarkRead(n.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                      >
                        <Check size={14} />
                        خوانده شد
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}

      <ConfirmDialog
        open={Boolean(confirmTarget)}
        title="تأیید نهایی زمان پیشنهادی"
        message={
          confirmTarget
            ? `آیا زمان «${formatDateTimeFa(confirmTarget.slot?.start)} تا ${formatDateTimeFa(confirmTarget.slot?.end)}» برای دفاع «${confirmTarget.request.title}» انتخاب شود؟ پس از تأیید، برای نهایی‌سازی زمان و مکان به کارشناس ارسال می‌شود.`
            : ""
        }
        confirmLabel="تأیید زمان"
        busy={busy}
        onConfirm={handleConfirmSlot}
        onCancel={closeConfirm}
      />
    </div>
  );
}
