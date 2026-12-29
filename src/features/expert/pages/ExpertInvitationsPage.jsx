import { useCallback, useEffect, useState } from "react";
import { Mail, RefreshCw, Ban } from "lucide-react";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.jsx";
import { DataTable } from "../../../components/ui/DataTable.jsx";
import { EmptyState } from "../../../components/ui/EmptyState.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { Loading } from "../../../components/ui/Loading.jsx";
import { StatusBadge } from "../../../components/ui/StatusBadge.jsx";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import { INVITATION_STATUS } from "../../../lib/constants.js";
import { formatDateTimeFa } from "../../../lib/formatters.js";
import { expert } from "../../../services/api.js";

const TABS = [
  { key: "all", label: "همه" },
  { key: INVITATION_STATUS.SENT, label: "ارسال‌شده" },
  { key: INVITATION_STATUS.ACCEPTED, label: "پذیرفته‌شده" },
  { key: INVITATION_STATUS.EXPIRED, label: "منقضی‌شده" },
  { key: INVITATION_STATUS.REVOKED, label: "لغوشده" },
];

/** صفحه‌ی دعوت‌های داوران خارجی (گام ۸): مشاهده، ارسال مجدد و لغو دعوت */
export function ExpertInvitationsPage() {
  const { success, error: toastError } = useToast();

  const [status, setStatus] = useState("all");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [resendTarget, setResendTarget] = useState(null);
  const [revokeTarget, setRevokeTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (searchInput === search) return;
    const t = setTimeout(() => setSearch(searchInput), 300);
    return () => clearTimeout(t);
  }, [searchInput, search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    expert
      .invitations({ status, search })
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
  }, [status, search, reloadKey]);

  const closeResend = useCallback(() => setResendTarget(null), []);
  const closeRevoke = useCallback(() => setRevokeTarget(null), []);

  const handleResend = async () => {
    if (!resendTarget || busy) return;
    setBusy(true);
    try {
      await expert.resendInvitation(resendTarget.id);
      success("دعوت‌نامه مجدداً ارسال شد و لینک قبلی باطل گردید.");
      setResendTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toastError(err.message);
      if (err.status === 409) {
        setResendTarget(null);
        setReloadKey((k) => k + 1);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleRevoke = async () => {
    if (!revokeTarget || busy) return;
    setBusy(true);
    try {
      await expert.revokeInvitation(revokeTarget.id);
      success("دعوت‌نامه لغو شد.");
      setRevokeTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toastError(err.message);
      if (err.status === 409) {
        setRevokeTarget(null);
        setReloadKey((k) => k + 1);
      }
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    {
      key: "invitee",
      header: "داور خارجی",
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-800">{r.inviteeName || r.name || "—"}</p>
          <p dir="ltr" className="text-xs text-slate-500 text-right">
            {r.inviteeEmail || r.email || "—"}
          </p>
        </div>
      ),
    },
    {
      key: "university",
      header: "دانشگاه/سازمان",
      render: (r) => r.universityName || r.universityText || "—",
    },
    {
      key: "thesis",
      header: "پایان‌نامه",
      render: (r) => r.thesisTitle || r.title || "—",
    },
    {
      key: "sentAt",
      header: "تاریخ ارسال",
      render: (r) => formatDateTimeFa(r.sentAt || r.createdAt),
    },
    {
      key: "expiresAt",
      header: "انقضا",
      render: (r) => formatDateTimeFa(r.expiresAt),
    },
    {
      key: "status",
      header: "وضعیت",
      render: (r) => <StatusBadge type="invitation" value={r.status} />,
    },
    {
      key: "actions",
      header: "اقدام",
      render: (r) => (
        <div className="flex flex-wrap gap-1.5">
          {(r.status === INVITATION_STATUS.SENT ||
            r.status === INVITATION_STATUS.EXPIRED) && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setResendTarget(r)}
              className="inline-flex items-center gap-1 rounded-lg bg-brand-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
            >
              <RefreshCw size={12} />
              ارسال مجدد
            </button>
          )}
          {r.status === INVITATION_STATUS.SENT && (
            <button
              type="button"
              disabled={busy}
              onClick={() => setRevokeTarget(r)}
              className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50"
            >
              <Ban size={12} />
              لغو
            </button>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-800">
          <Mail size={24} className="text-brand-600" />
          دعوت‌ها
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          مدیریت لینک‌های دعوت ارسال‌شده برای داوران خارجی
        </p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" className="flex flex-wrap gap-2">
          {TABS.map((t) => {
            const active = t.key === status;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStatus(t.key)}
                className={`rounded-lg px-3.5 py-2 text-sm font-semibold transition ${
                  active
                    ? "bg-brand-600 text-white"
                    : "bg-white text-slate-600 hover:bg-slate-100"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="جستجوی نام، ایمیل یا پایان‌نامه"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 sm:w-72"
        />
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : rows.length === 0 ? (
        <EmptyState
          title={search ? "نتیجه‌ای پیدا نشد" : "دعوت‌نامه‌ای ثبت نشده است"}
          description="پس از تأیید درخواست‌هایی که داور خارجی دارند، لینک دعوت اینجا نمایش داده می‌شود."
        />
      ) : (
        <DataTable columns={columns} rows={rows} caption="فهرست دعوت‌ها" />
      )}

      <ConfirmDialog
        open={Boolean(resendTarget)}
        title="ارسال مجدد دعوت‌نامه"
        message={
          resendTarget
            ? `لینک دعوت قبلی برای «${resendTarget.inviteeEmail || resendTarget.email}» باطل شده و لینک جدید ارسال می‌شود. ادامه می‌دهید؟`
            : ""
        }
        confirmLabel="ارسال مجدد"
        busy={busy}
        onConfirm={handleResend}
        onCancel={closeResend}
      />

      <ConfirmDialog
        open={Boolean(revokeTarget)}
        title="لغو دعوت‌نامه"
        message={
          revokeTarget
            ? `آیا دعوت‌نامه ارسال‌شده به «${revokeTarget.inviteeEmail || revokeTarget.email}» لغو شود؟ لینک دعوت دیگر قابل استفاده نخواهد بود.`
            : ""
        }
        confirmLabel="لغو دعوت"
        busy={busy}
        onConfirm={handleRevoke}
        onCancel={closeRevoke}
      />
    </div>
  );
}
