import { useEffect, useState } from "react";
import { Calendar, FileText, MapPin } from "lucide-react";
import { EmptyState } from "../../../components/ui/EmptyState.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { Loading } from "../../../components/ui/Loading.jsx";
import { StatusBadge } from "../../../components/ui/StatusBadge.jsx";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import { toPersianDigits } from "../../../lib/digits.js";
import {
  formatDateTimeFa,
  formatTeamRoles,
} from "../../../lib/formatters.js";
import { defenseRequests, files } from "../../../services/api.js";

/** صفحه‌ی دفاع‌های من (دانشجو - گام ۸): نمایش جلسات دفاع تأییدشده و صورت‌جلسه */
export function MyDefensesPage() {
  const { error: toastError } = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [downloadingId, setDownloadingId] = useState(null);

  const handleDownloadMinutes = async (d) => {
    if (!d.minutes?.fileUrl || downloadingId != null) return;
    setDownloadingId(d.id);
    try {
      await files.downloadMinutes(
        d.minutes.fileUrl,
        `minutes-${d.thesisCode || d.id}-v${d.minutes.version ?? 1}.pdf`
      );
    } catch (err) {
      toastError(err.message);
    } finally {
      setDownloadingId(null);
    }
  };

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    defenseRequests
      .myDefenses()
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

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-800">دفاع‌های من</h1>
        <p className="mt-1 text-sm text-slate-500">
          جلسات دفاع نهایی‌شده، زمان، مکان و اعضای تیم علمی
        </p>
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : rows.length === 0 ? (
        <EmptyState
          title="هنوز جلسه دفاع تأییدشده‌ای ندارید"
          description="پس از انتخاب زمان مشترک و تأیید نهایی زمان و مکان توسط کارشناس، جلسه دفاع شما اینجا نمایش داده می‌شود."
        />
      ) : (
        <ul className="space-y-4">
          {rows.map((d) => (
            <li
              key={d.id}
              className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="text-lg font-bold text-slate-800">
                    {d.title || "—"}
                  </h2>
                  {d.thesisCode && (
                    <p className="text-xs text-slate-500">
                      کد پایان‌نامه: {d.thesisCode}
                    </p>
                  )}
                </div>
                <StatusBadge type="request" value={d.status || "approved"} />
              </div>

              <div className="mt-4 grid gap-3 rounded-xl bg-slate-50 p-4 text-sm sm:grid-cols-2">
                <p className="flex items-center gap-2 text-slate-700">
                  <Calendar size={16} className="text-brand-600" />
                  <span>
                    زمان دفاع:{" "}
                    <span className="font-semibold">
                      {formatDateTimeFa(d.finalStart || d.defenseDate)}
                    </span>
                    {d.finalEnd ? ` تا ${formatDateTimeFa(d.finalEnd)}` : ""}
                  </span>
                </p>
                <p className="flex items-center gap-2 text-slate-700">
                  <MapPin size={16} className="text-emerald-600" />
                  <span>
                    مکان جلسه:{" "}
                    <span className="font-semibold">{d.location || "—"}</span>
                  </span>
                </p>
              </div>

              {Array.isArray(d.team) && d.team.length > 0 && (
                <div className="mt-4">
                  <h3 className="mb-2 text-sm font-bold text-slate-700">
                    تیم علمی و داوری
                  </h3>
                  <ul className="grid gap-2 text-sm sm:grid-cols-2">
                    {d.team.map((m, i) => (
                      <li
                        key={m.id || i}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-xs text-slate-700"
                      >
                        <span className="font-semibold">
                          {formatTeamRoles(m.roles ?? m.roleLabel ?? m.role)}:
                        </span>{" "}
                        {m.name || m.fullName || m.professorName || "—"}
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {d.minutes?.fileUrl && (
                <div className="mt-4">
                  <button
                    type="button"
                    disabled={downloadingId === d.id}
                    onClick={() => handleDownloadMinutes(d)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-100 disabled:opacity-50"
                  >
                    <FileText size={14} />
                    {downloadingId === d.id
                      ? "در حال دریافت..."
                      : `دریافت صورت‌جلسه (نسخه ${toPersianDigits(d.minutes.version ?? 1)})`}
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
