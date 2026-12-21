import { useEffect, useState } from "react";
import { Activity, Calendar, ClipboardList, GraduationCap, Mail, ShieldAlert, Users } from "lucide-react";
import { DataTable } from "../../../components/ui/DataTable.jsx";
import { EmptyState } from "../../../components/ui/EmptyState.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { Loading } from "../../../components/ui/Loading.jsx";
import { toPersianDigits } from "../../../lib/digits.js";
import { formatDateTimeFa } from "../../../lib/formatters.js";
import { admin } from "../../../services/api.js";

const KPI_CONFIG = [
  { key: "studentsCount", label: "دانشجویان", icon: GraduationCap, color: "bg-brand-50 text-brand-700" },
  { key: "professorsCount", label: "اساتید", icon: Users, color: "bg-indigo-50 text-indigo-700" },
  { key: "pendingVerificationsCount", label: "در انتظار احراز هویت", icon: ShieldAlert, color: "bg-amber-50 text-amber-700" },
  { key: "activeRequestsCount", label: "درخواست‌های فعال", icon: ClipboardList, color: "bg-purple-50 text-purple-700" },
  { key: "scheduledDefensesCount", label: "دفاع‌های نهایی‌شده", icon: Calendar, color: "bg-emerald-50 text-emerald-700" },
  { key: "pendingInvitationsCount", label: "دعوت‌های باز", icon: Mail, color: "bg-slate-100 text-slate-700" },
];

const LOG_COLUMNS = [
  {
    key: "at",
    header: "زمان",
    render: (row) => formatDateTimeFa(row.at || row.createdAt),
  },
  {
    key: "action",
    header: "رویداد",
    render: (row) => <span className="font-semibold text-slate-800">{row.action || "—"}</span>,
  },
  {
    key: "actor",
    header: "انجام‌دهنده",
    render: (row) => row.actorName || row.actor || "—",
  },
  {
    key: "target",
    header: "جزئیات",
    render: (row) => row.details || row.note || row.target || "—",
  },
];

/** صفحه‌ی پایش سامانه و لاگ رویدادهای مهم (پنل مدیر - گام ۹) */
export function AdminMonitoringPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    admin
      .monitoring()
      .then((res) => {
        if (!cancelled) setData(res);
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

  const stats = data?.stats || data || {};
  const logs = Array.isArray(data?.recentLogs) ? data.recentLogs : [];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-800">
          <Activity size={24} className="text-brand-600" />
          پایش سامانه
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          نمای کلی آمار سامانه و لاگ رویدادهای مهم امنیتی و عملیاتی
        </p>
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : (
        <>
          <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {KPI_CONFIG.map(({ key, label, icon: Icon, color }) => (
              <div
                key={key}
                className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${color}`}>
                  <Icon size={22} />
                </span>
                <div>
                  <p className="text-xs font-medium text-slate-500">{label}</p>
                  <p className="mt-0.5 text-2xl font-extrabold text-slate-800">
                    {toPersianDigits(stats[key] ?? 0)}
                  </p>
                </div>
              </div>
            ))}
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-slate-700">
              آخرین رویدادهای ثبت‌شده
            </h2>
            {logs.length === 0 ? (
              <EmptyState title="رویدادی ثبت نشده است" />
            ) : (
              <DataTable
                columns={LOG_COLUMNS}
                rows={logs.map((l, idx) => ({ id: l.id ?? idx, ...l }))}
                caption="لاگ رویدادهای سامانه"
              />
            )}
          </section>
        </>
      )}
    </div>
  );
}
