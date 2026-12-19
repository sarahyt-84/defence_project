import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { defenseRequests } from "../../../services/api.js";
import { Loading } from "../../../components/ui/Loading.jsx";
import { EmptyState } from "../../../components/ui/EmptyState.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { toJalaliFa } from "../../../lib/jalali.js";

const STATUS_LABELS = {
  Draft: "پیش‌نویس",
  Submitted: "ارسال‌شده",
  UnderReview: "در حال بررسی",
  NeedsRevision: "نیازمند اصلاح",
  Approved: "تأییدشده",
  Rejected: "ردشده",
  Scheduled: "زمان‌بندی‌شده",
  Completed: "برگزارشده",
  Cancelled: "لغوشده",
};

const STATUS_COLORS = {
  Draft: "bg-slate-100 text-slate-600",
  Submitted: "bg-blue-100 text-blue-700",
  UnderReview: "bg-amber-100 text-amber-700",
  NeedsRevision: "bg-orange-100 text-orange-700",
  Approved: "bg-emerald-100 text-emerald-700",
  Rejected: "bg-red-100 text-red-700",
  Scheduled: "bg-indigo-100 text-indigo-700",
  Completed: "bg-teal-100 text-teal-700",
  Cancelled: "bg-slate-200 text-slate-500",
};

export function MyRequestsPage() {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(() => {
    setLoading(true);
    setError("");
    defenseRequests
      .listMine()
      .then((list) => setRows(Array.isArray(list) ? list : []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  if (loading) return <Loading />;
  if (error)
    return (
      <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
    );

  if (rows.length === 0) {
    return (
      <EmptyState
        title="هنوز درخواستی ثبت نکرده‌اید"
        description="برای شروع، یک درخواست دفاع جدید ثبت کنید."
        action={
          <Link
            to="/student/new-defense"
            className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            ثبت دفاع جدید
          </Link>
        }
      />
    );
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-extrabold text-slate-800">
          درخواست‌های من
        </h1>
        <Link
          to="/student/new-defense"
          className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          ثبت دفاع جدید
        </Link>
      </div>

      <ul className="space-y-3">
        {rows.map((r) => (
          <li
            key={r.id}
            className="rounded-xl border border-slate-200 bg-white p-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="font-semibold text-slate-800">{r.title}</p>
                <p className="mt-1 text-xs text-slate-500">
                  کد پایان‌نامه: {r.thesisCode || "—"} · تاریخ ثبت:{" "}
                  {toJalaliFa(r.createdAt, "yyyy/MM/dd") || "—"}
                </p>
              </div>
              <span
                className={`rounded-full px-2 py-1 text-xs font-semibold ${
                  STATUS_COLORS[r.status] || "bg-slate-100 text-slate-600"
                }`}
              >
                {STATUS_LABELS[r.status] || r.status}
              </span>
            </div>

            {r.rejectionReason && (
              <p className="mt-2 text-xs text-red-600">
                دلیل رد: {r.rejectionReason}
              </p>
            )}
            {r.revisionNote && (
              <p className="mt-2 text-xs text-orange-600">
                یادداشت اصلاح: {r.revisionNote}
              </p>
            )}

            {Array.isArray(r.team) && r.team.length > 0 && (
              <ul className="mt-3 space-y-1 text-xs text-slate-600">
                {r.team.map((m, i) => (
                  <li key={i}>
                    {m.roleLabel || m.role}: {m.professorName || m.professorId}{" "}
                    — {m.statusLabel || m.status || "—"}
                  </li>
                ))}
              </ul>
            )}

            <div className="mt-3 flex gap-2">
              <Link
                to={`/student/requests/${r.id}`}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                جزئیات
              </Link>
              {r.status === "NeedsRevision" && (
                <Link
                  to={`/student/requests/${r.id}/edit`}
                  className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  اصلاح و ارسال مجدد
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
