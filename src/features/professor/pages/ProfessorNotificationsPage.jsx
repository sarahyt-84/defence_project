import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Check, CheckCheck, ShieldAlert } from "lucide-react";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.jsx";
import { EmptyState } from "../../../components/ui/EmptyState.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { Loading } from "../../../components/ui/Loading.jsx";
import { ReasonDialog } from "../../../components/ui/ReasonDialog.jsx";
import { StatusBadge } from "../../../components/ui/StatusBadge.jsx";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import { notifyUnreadChanged } from "../../../hooks/useUnreadCount.js";
import {
  formatDateTimeFa,
  formatRangeFa,
  formatTeamRoles,
} from "../../../lib/formatters.js";
import { notifications, professor, profile as profileApi } from "../../../services/api.js";

/** صفحه‌ی اعلان‌های استاد (گام ۶): پاسخ به درخواست‌های همکاری + اعلان‌های عمومی */
export function ProfessorNotificationsPage() {
  const { success, error: toastError } = useToast();

  const [collabItems, setCollabItems] = useState([]);
  const [notifItems, setNotifItems] = useState([]);
  const [profInfo, setProfInfo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [acceptTarget, setAcceptTarget] = useState(null);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    Promise.all([
      professor.collaborationRequests().catch(() => []),
      notifications.list().catch(() => []),
      profileApi.get().catch(() => null),
    ])
      .then(([collabs, notifs, prof]) => {
        if (cancelled) return;
        const cList = Array.isArray(collabs)
          ? collabs
          : Array.isArray(collabs?.items)
          ? collabs.items
          : [];
        const nList = Array.isArray(notifs)
          ? notifs
          : Array.isArray(notifs?.items)
          ? notifs.items
          : [];
        setCollabItems(cList);
        setNotifItems(nList);
        setProfInfo(prof);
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
  }, []);

  useEffect(() => load(), [load, reloadKey]);

  const isUnverifiedInternal =
    profInfo &&
    !profInfo.isExternal &&
    (profInfo.isVerified === false || profInfo.verificationStatus === "pending");

  const closeAccept = useCallback(() => setAcceptTarget(null), []);
  const closeReject = useCallback(() => setRejectTarget(null), []);

  const handleAccept = async () => {
    if (!acceptTarget || busy) return;
    setBusy(true);
    try {
      await professor.acceptCollaboration(acceptTarget.requestId ?? acceptTarget.id);
      success("همکاری پذیرفته شد. این پایان‌نامه به بخش «پایان‌نامه‌های مرتبط» منتقل شد.");
      setAcceptTarget(null);
      notifyUnreadChanged();
      setReloadKey((k) => k + 1);
    } catch (err) {
      toastError(err.message);
      if (err.status === 409) {
        setAcceptTarget(null);
        setReloadKey((k) => k + 1);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async (reason) => {
    if (!rejectTarget || busy) return;
    setBusy(true);
    try {
      await professor.rejectCollaboration(
        rejectTarget.requestId ?? rejectTarget.id,
        reason
      );
      success("عدم پذیرش همکاری ثبت شد و درخواست برای اصلاح به دانشجو بازگشت.");
      setRejectTarget(null);
      notifyUnreadChanged();
      setReloadKey((k) => k + 1);
    } catch (err) {
      toastError(err.message);
      if (err.status === 409) {
        setRejectTarget(null);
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
          پاسخ به درخواست‌های همکاری و پیام‌های سامانه
        </p>
      </div>

      {isUnverifiedInternal && (
        <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">
          <ShieldAlert size={20} className="mt-0.5 shrink-0" />
          <div>
            <p className="font-bold">حساب کاربری شما هنوز توسط کارشناس احراز هویت نشده است.</p>
            <p className="mt-1 text-xs leading-5">
              مطابق ضوابط سامانه، تا پیش از تأیید هویت توسط کارشناس آموزش امکان پذیرش همکاری در پایان‌نامه‌ها وجود ندارد.
            </p>
          </div>
        </div>
      )}

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-700">
              درخواست‌های همکاری جدید
            </h2>
            {collabItems.length === 0 ? (
              <EmptyState
                title="درخواست همکاری جدیدی ندارید"
                description="پس از تأیید درخواست دفاع توسط کارشناس، درخواست‌ها اینجا نمایش داده می‌شوند."
              />
            ) : (
              <ul className="space-y-3">
                {collabItems.map((item) => {
                  const id = item.requestId ?? item.id;
                  const roles = item.roles ?? item.roleLabel ?? item.role;
                  return (
                    <li
                      key={id}
                      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <h3 className="text-base font-bold text-slate-800">
                            {item.title || "—"}
                          </h3>
                          <p className="text-sm text-slate-600">
                            دانشجو:{" "}
                            <span className="font-medium text-slate-800">
                              {item.studentName || "—"}
                            </span>
                          </p>
                          <p className="text-sm text-brand-700">
                            نقش شما: {formatTeamRoles(roles)}
                          </p>
                          <p className="text-xs text-slate-500">
                            بازه پیشنهادی:{" "}
                            {formatRangeFa(item.defenseStartDate, item.defenseEndDate)}
                          </p>
                          {item.thesisCode && (
                            <p className="text-xs text-slate-500">
                              کد پایان‌نامه: {item.thesisCode}
                            </p>
                          )}
                        </div>
                        <StatusBadge
                          type="member"
                          value={item.memberStatus || "pending_response"}
                        />
                      </div>

                      {item.abstract && (
                        <p className="mt-3 line-clamp-2 text-xs leading-6 text-slate-600">
                          چکیده: {item.abstract}
                        </p>
                      )}

                      <div className="mt-4 flex flex-wrap gap-2">
                        <button
                          type="button"
                          disabled={isUnverifiedInternal || busy}
                          onClick={() => setAcceptTarget(item)}
                          className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          می‌پذیرم
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setRejectTarget(item)}
                          className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                        >
                          نمی‌پذیرم
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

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
                            to="/professor/theses"
                            className="text-xs font-medium text-brand-600 hover:underline"
                          >
                            مشاهده پایان‌نامه‌های مرتبط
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
        open={Boolean(acceptTarget)}
        title="پذیرش همکاری"
        message={
          acceptTarget
            ? `آیا همکاری در پایان‌نامه «${acceptTarget.title}» را با تمام نقش‌های اختصاص‌یافته می‌پذیرید؟ پس از پذیرش، در بخش «پایان‌نامه‌های مرتبط» زمان‌های آزاد خود را ثبت خواهید کرد.`
            : ""
        }
        confirmLabel="می‌پذیرم"
        busy={busy}
        onConfirm={handleAccept}
        onCancel={closeAccept}
      />

      <ReasonDialog
        open={Boolean(rejectTarget)}
        title="عدم پذیرش همکاری"
        description="با انتخاب «نمی‌پذیرم»، درخواست با وضعیت نیازمند اصلاح به دانشجو بازگردانده می‌شود تا تیم علمی را اصلاح کند."
        label="دلیل عدم پذیرش (اجباری)"
        confirmLabel="ثبت عدم پذیرش"
        busy={busy}
        onConfirm={handleReject}
        onCancel={closeReject}
      />
    </div>
  );
}
