import { useCallback, useEffect, useRef, useState } from "react";
import { Drawer } from "../../../components/ui/Drawer.jsx";
import { StatusBadge } from "../../../components/ui/StatusBadge.jsx";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.jsx";
import { Loading } from "../../../components/ui/Loading.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { TeamList } from "./TeamList.jsx";
import { RejectDialog } from "./RejectDialog.jsx";
import { expert, reference } from "../../../services/api.js";
import { DEGREE_LEVEL_LABELS } from "../../../lib/constants.js";
import { dateOnlyToJalali, toJalaliFa } from "../../../lib/jalali.js";
import { useToast } from "../../../components/layout/ToastProvider.jsx";

const ACTION_LABELS = {
  submitted: "ارسال درخواست",
  resubmitted: "ارسال مجدد",
  returned_for_revision: "بازگشت برای اصلاح",
  expert_approved: "تأیید کارشناس",
  expert_rejected: "رد کارشناس",
  cancelled: "لغو درخواست",
  slot_returned: "بازگرداندن زمان",
  member_event: "رویداد عضو تیم",
  approved: "تأیید کارشناس",
  rejected: "رد کارشناس",
  professor_accepted: "پذیرش استاد",
  professor_rejected: "رد استاد",
};

const safeText = (v) =>
  typeof v === "string" || typeof v === "number" ? String(v) : "—";

const safeDate = (v) => {
  if (!v) return "—";
  if (typeof v !== "string" && typeof v !== "number") return "—";
  const out = toJalaliFa(v, "yyyy/MM/dd HH:mm");
  return typeof out === "string" && out ? out : "—";
};

const safeDateOnly = (v) => {
  if (!v || (typeof v !== "string" && typeof v !== "number")) return "—";
  const str = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return dateOnlyToJalali(str, { persianDigits: true }) || "—";
  }
  const out = toJalaliFa(str, "yyyy/MM/dd");
  return typeof out === "string" && out ? out : "—";
};

export function RequestDetailDrawer({ requestId, open, onClose, onChanged, tab }) {
  const { success, error: toastError } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [universities, setUniversities] = useState([]);
  const [confirmApprove, setConfirmApprove] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [showFullAbstract, setShowFullAbstract] = useState(false);
  const lastIdRef = useRef(null);

  useEffect(() => {
    if (!open || !requestId) {
      setConfirmApprove(false);
      setRejectOpen(false);
      return;
    }
    const isNewRequest = lastIdRef.current !== requestId;
    if (isNewRequest) {
      lastIdRef.current = requestId;
      setData(null);
      setShowFullAbstract(false);
      setConfirmApprove(false);
      setRejectOpen(false);
    }
    let cancelled = false;
    setLoading(true);
    setLoadError("");
    Promise.all([expert.request(requestId), reference.universities()])
      .then(([req, unis]) => {
        if (cancelled) return;
        setData(req);
        setUniversities(Array.isArray(unis) ? unis : []);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, requestId, reloadKey]);

  const reload = () => setReloadKey((k) => k + 1);
  const closeConfirm = useCallback(() => setConfirmApprove(false), []);
  const closeReject = useCallback(() => setRejectOpen(false), []);

  const handleApprove = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await expert.approveRequest(requestId);
      success("درخواست برای اساتید ارسال شد.");
      setConfirmApprove(false);
      onChanged?.();
      onClose();
    } catch (err) {
      toastError(err.message);
      if (err.status === 409) reload();
    } finally {
      setBusy(false);
    }
  };

  const handleReject = async (reason) => {
    if (busy) return;
    setBusy(true);
    try {
      await expert.rejectRequest(requestId, reason);
      success("درخواست رد شد.");
      setRejectOpen(false);
      onChanged?.();
      onClose();
    } catch (err) {
      toastError(err.message);
      if (err.status === 409) reload();
    } finally {
      setBusy(false);
    }
  };

  const handleResolveUniversity = async (memberId, payload) => {
    try {
      await expert.resolveMemberUniversity(requestId, memberId, payload);
      success("دانشگاه داور خارجی ثبت شد.");
      reload();
    } catch (err) {
      toastError(err.message);
      if (err.status === 409) reload();
    }
  };

  const members = Array.isArray(data?.members)
    ? data.members
    : Array.isArray(data?.team)
    ? data.team
    : [];

  const unresolvedExternal = members.some(
    (m) => (m.kind === "external" || m.isExternal) && m.universityResolved === false
  );

  const statusValue =
    typeof data?.status === "string"
      ? data.status
      : data?.status?.code || data?.status?.value || "";

  const isPending = statusValue === "pending_expert";
  const canReview = tab === "new" && isPending;
  const titleId = "expert-request-drawer-title";

  return (
    <>
      <Drawer
        open={open}
        onClose={onClose}
        titleId={titleId}
        busy={busy}
        closeOnEscape={!confirmApprove && !rejectOpen}
      >
        <div className="p-5">
          {loading ? (
            <Loading />
          ) : loadError ? (
            <ErrorBox message={loadError} onRetry={reload} />
          ) : !data ? null : (
            <div className="space-y-5">
              <header className="pe-8">
                <h2 id={titleId} className="text-xl font-extrabold text-slate-800">
                  {safeText(data.title)}
                </h2>
                <div className="mt-2 flex items-center gap-2">
                  <StatusBadge type="request" value={statusValue} />
                  {data.isResubmitted && (
                    <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs text-orange-700">
                      اصلاح‌شده
                    </span>
                  )}
                </div>
              </header>

              <section className="space-y-2 rounded-xl border border-slate-200 p-4">
                <p className="text-sm">
                  <span className="font-semibold">کد پایان‌نامه:</span>{" "}
                  {safeText(data.thesisCode)}
                </p>
                {typeof data.abstract === "string" && data.abstract && (
                  <div>
                    <p className="text-sm font-semibold">چکیده</p>
                    <p
                      className={`mt-1 whitespace-pre-wrap text-sm text-slate-700 ${
                        !showFullAbstract && data.abstract.length > 280 ? "line-clamp-4" : ""
                      }`}
                    >
                      {data.abstract}
                    </p>
                    {data.abstract.length > 280 && (
                      <button
                        type="button"
                        onClick={() => setShowFullAbstract((v) => !v)}
                        className="mt-1 text-xs text-brand-600"
                      >
                        {showFullAbstract ? "نمایش کمتر" : "نمایش بیشتر"}
                      </button>
                    )}
                  </div>
                )}
                {Array.isArray(data.keywords) && data.keywords.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {data.keywords.map((k, i) => (
                      <span
                        key={i}
                        className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700"
                      >
                        {safeText(k)}
                      </span>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-slate-200 p-4">
                <h3 className="mb-2 text-sm font-bold text-slate-700">دانشجو</h3>
                <div className="grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
                  <p>نام: {safeText(data.student?.fullName || data.studentName)}</p>
                  <p>کد دانشجویی: {safeText(data.student?.studentCode || data.studentCode)}</p>
                  <p>دانشگاه: {safeText(data.student?.universityName)}</p>
                  <p>رشته: {safeText(data.student?.fieldName)}</p>
                  <p>
                    مقطع:{" "}
                    {safeText(
                      DEGREE_LEVEL_LABELS[data.student?.degreeLevel] ||
                        data.student?.degreeLevel
                    )}
                  </p>
                  <p>گرایش: {safeText(data.student?.orientationName)}</p>
                  <p>سال ورود: {safeText(data.student?.entryYear)}</p>
                  <p dir="ltr">ایمیل: {safeText(data.student?.email)}</p>
                  <p dir="ltr">تلفن: {safeText(data.student?.phone)}</p>
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 p-4">
                <h3 className="mb-2 text-sm font-bold text-slate-700">بازه پیشنهادی</h3>
                {data.previousRange && (
                  <p className="text-xs text-slate-400 line-through">
                    بازه قبلی: {safeDateOnly(data.previousRange.start)} تا{" "}
                    {safeDateOnly(data.previousRange.end)}
                  </p>
                )}
                <p className="text-sm">
                  {safeDateOnly(data.rangeStart ?? data.defenseStartDate)} تا{" "}
                  {safeDateOnly(data.rangeEnd ?? data.defenseEndDate)}
                </p>
                {data.previousRange && (
                  <p className="mt-2 text-xs text-orange-600">
                    دانشجو بازه را تغییر داده است؛ زمان‌های قبلی اساتید باطل می‌شود.
                  </p>
                )}
              </section>

              <section className="rounded-xl border border-slate-200 p-4">
                <h3 className="mb-2 text-sm font-bold text-slate-700">تیم علمی</h3>
                <TeamList
                  team={members}
                  canFixUniversity={canReview}
                  onResolveUniversity={handleResolveUniversity}
                  universities={universities}
                />
              </section>

              {Array.isArray(data.history) && data.history.length > 0 && (
                <section className="rounded-xl border border-slate-200 p-4">
                  <h3 className="mb-2 text-sm font-bold text-slate-700">تاریخچه</h3>
                  <ul className="space-y-2 text-xs">
                    {data.history.map((h, i) => (
                      <li key={i} className="border-s-2 border-slate-200 ps-3">
                        <p className="font-semibold text-slate-700">
                          {ACTION_LABELS[h.action] || safeText(h.action)}
                        </p>
                        <p className="text-slate-500">
                          {safeDate(h.at)} — {safeText(h.by || h.actorName || h.actor)}
                        </p>
                        {h.note && <p className="text-slate-600">{safeText(h.note)}</p>}
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              {!isPending && data.reviewNote && (
                <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                  یادداشت بررسی: {safeText(data.reviewNote)}
                </p>
              )}

              {canReview && (
                <div className="sticky bottom-0 -mx-5 border-t border-slate-200 bg-white p-4">
                  {unresolvedExternal && (
                    <p className="mb-2 text-xs text-red-600">
                      ابتدا دانشگاه داور خارجی را به فهرست اضافه یا انتخاب کنید.
                    </p>
                  )}
                  <div className="flex gap-2">
                    <button
                      type="button"
                      disabled={unresolvedExternal || busy}
                      onClick={() => setConfirmApprove(true)}
                      className="flex-1 rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                    >
                      تأیید و ارسال به اساتید
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setRejectOpen(true)}
                      className="rounded-lg border border-red-200 px-4 py-2 text-sm font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
                    >
                      رد درخواست
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </Drawer>

      <ConfirmDialog
        open={confirmApprove}
        title="تأیید و ارسال به اساتید"
        message="درخواست برای اساتید ارسال شود؟ به اعضای تیم اعلان می‌رسد و برای داوران خارجی لینک دعوت ایمیل می‌شود."
        confirmLabel="تأیید و ارسال"
        busy={busy}
        onConfirm={handleApprove}
        onCancel={closeConfirm}
      />

      <RejectDialog
        open={rejectOpen}
        busy={busy}
        onConfirm={handleReject}
        onCancel={closeReject}
      />
    </>
  );
}