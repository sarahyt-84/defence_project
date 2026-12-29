import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { defenseRequests } from "../../../services/api.js";
import { Loading } from "../../../components/ui/Loading.jsx";
import { EmptyState } from "../../../components/ui/EmptyState.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { StatusBadge } from "../../../components/ui/StatusBadge.jsx";
import { REQUEST_STATUS } from "../../../lib/constants.js";
import {
  formatDateOnlyFa,
  formatRangeFa,
  formatTeamRoles,
} from "../../../lib/formatters.js";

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
      .then((res) =>
        setRows(
          Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : []
        )
      )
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
              <div className="min-w-0 space-y-1">
                <p className="font-semibold text-slate-800">{r.title}</p>
                <p className="text-xs text-slate-500">
                  کد پایان‌نامه: {r.thesisCode || "—"} · تاریخ ثبت:{" "}
                  {formatDateOnlyFa(r.createdAt)}
                </p>
                {(r.defenseStartDate || r.defenseEndDate) && (
                  <p className="text-xs text-slate-500">
                    بازه پیشنهادی: {formatRangeFa(r.defenseStartDate, r.defenseEndDate)}
                  </p>
                )}
              </div>
              <StatusBadge
                type="request"
                value={r.status}
                label={r.statusLabel}
              />
            </div>

            {r.reviewerComment &&
              [
                REQUEST_STATUS.NEEDS_REVISION,
                REQUEST_STATUS.PENDING_STUDENT_APPROVAL,
                REQUEST_STATUS.REJECTED_BY_EXPERT,
              ].includes(r.status) && (
                <p
                  className={`mt-2 text-xs ${
                    r.status === REQUEST_STATUS.REJECTED_BY_EXPERT
                      ? "text-red-600"
                      : "text-orange-600"
                  }`}
                >
                  {r.status === REQUEST_STATUS.REJECTED_BY_EXPERT
                    ? "دلیل رد: "
                    : "توضیح کارشناس: "}
                  {r.reviewerComment}
                </p>
              )}
            {!r.reviewerComment && r.rejectionReason && (
              <p className="mt-2 text-xs text-red-600">
                دلیل رد: {r.rejectionReason}
              </p>
            )}
            {!r.reviewerComment && r.revisionNote && (
              <p className="mt-2 text-xs text-orange-600">
                یادداشت اصلاح: {r.revisionNote}
              </p>
            )}

            {Array.isArray(r.team) && r.team.length > 0 && (
              <ul className="mt-3 space-y-1.5 text-xs text-slate-600">
                {r.team.map((m, i) => {
                  const displayName =
                    m.name || m.fullName || m.professorName || m.professorId || "—";
                  const roles = m.roles ?? m.roleLabel ?? m.role;
                  return (
                    <li
                      key={m.id ?? `${m.professorId ?? "ext"}-${i}`}
                      className="flex flex-wrap items-center gap-2"
                    >
                      <span>
                        {formatTeamRoles(roles)}: {displayName}
                        {m.isExternal && m.universityName
                          ? ` (${m.universityName})`
                          : ""}
                      </span>
                      {m.status && (
                        <StatusBadge
                          type="member"
                          value={m.status}
                          label={m.statusLabel}
                        />
                      )}
                      {m.rejectReason && (
                        <span className="text-red-600">({m.rejectReason})</span>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            <div className="mt-3 flex flex-wrap gap-2">
              <Link
                to={`/student/requests/${r.id}`}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
              >
                جزئیات
              </Link>
              {r.status === REQUEST_STATUS.PENDING_STUDENT_APPROVAL && (
                <Link
                  to={`/student/requests/${r.id}`}
                  className="rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-purple-700"
                >
                  انتخاب زمان دفاع
                </Link>
              )}
              {(r.status === REQUEST_STATUS.NEEDS_REVISION ||
                r.status === REQUEST_STATUS.DRAFT) && (
                <Link
                  to={`/student/requests/${r.id}/edit`}
                  className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
                >
                  {r.status === REQUEST_STATUS.DRAFT
                    ? "ویرایش و ارسال"
                    : "اصلاح و ارسال مجدد"}
                </Link>
              )}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
