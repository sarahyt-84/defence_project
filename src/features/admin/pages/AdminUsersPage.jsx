import { useCallback, useEffect, useState } from "react";
import { Users } from "lucide-react";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.jsx";
import { DataTable } from "../../../components/ui/DataTable.jsx";
import { EmptyState } from "../../../components/ui/EmptyState.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { Loading } from "../../../components/ui/Loading.jsx";
import { Pagination } from "../../../components/ui/Pagination.jsx";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import { SYSTEM_ROLE_LABELS, SYSTEM_ROLES } from "../../../lib/constants.js";
import { formatDateOnlyFa } from "../../../lib/formatters.js";
import { admin } from "../../../services/api.js";

const PAGE_SIZE = 20;

/** صفحه‌ی مدیریت کاربران (پنل مدیر - گام ۹) */
export function AdminUsersPage() {
  const { success, error: toastError } = useToast();

  const [role, setRole] = useState("");
  const [active, setActive] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [toggleTarget, setToggleTarget] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (searchInput === search) return;
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput, search]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    admin
      .users({ role, active, search, page, pageSize: PAGE_SIZE })
      .then((res) => {
        if (cancelled) return;
        const items = Array.isArray(res)
          ? res
          : Array.isArray(res?.items)
          ? res.items
          : [];
        setRows(items);
        setTotal(Array.isArray(res) ? res.length : res?.total ?? items.length);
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
  }, [role, active, search, page, reloadKey]);

  const closeToggle = useCallback(() => setToggleTarget(null), []);

  const handleToggle = async () => {
    if (!toggleTarget || busy) return;
    const nextActive = toggleTarget.isActive === false;
    setBusy(true);
    try {
      await admin.setUserActive(toggleTarget.id, nextActive);
      success(
        nextActive
          ? `حساب «${toggleTarget.fullName || toggleTarget.username}» فعال شد.`
          : `حساب «${toggleTarget.fullName || toggleTarget.username}» غیرفعال شد.`
      );
      setToggleTarget(null);
      setReloadKey((k) => k + 1);
    } catch (err) {
      toastError(err.message);
      if (err.status === 409) {
        setToggleTarget(null);
        setReloadKey((k) => k + 1);
      }
    } finally {
      setBusy(false);
    }
  };

  const columns = [
    {
      key: "fullName",
      header: "نام و نام خانوادگی",
      render: (u) => (
        <span className="font-semibold text-slate-800">
          {u.fullName || `${u.firstName ?? ""} ${u.lastName ?? ""}`.trim() || "—"}
        </span>
      ),
    },
    {
      key: "username",
      header: "نام کاربری",
      className: "text-left",
      render: (u) => <span dir="ltr">{u.username || "—"}</span>,
    },
    {
      key: "email",
      header: "ایمیل",
      className: "text-left",
      render: (u) => <span dir="ltr">{u.email || "—"}</span>,
    },
    {
      key: "role",
      header: "نقش سیستمی",
      render: (u) => SYSTEM_ROLE_LABELS[u.systemRole] || u.systemRole || "—",
    },
    {
      key: "createdAt",
      header: "تاریخ ثبت‌نام",
      render: (u) => formatDateOnlyFa(u.createdAt),
    },
    {
      key: "status",
      header: "وضعیت حساب",
      render: (u) =>
        u.isActive === false ? (
          <span className="rounded-full bg-red-100 px-2.5 py-0.5 text-xs font-medium text-red-700">
            غیرفعال
          </span>
        ) : (
          <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
            فعال
          </span>
        ),
    },
    {
      key: "actions",
      header: "اقدام",
      render: (u) => (
        <button
          type="button"
          disabled={busy}
          onClick={() => setToggleTarget(u)}
          className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition disabled:opacity-50 ${
            u.isActive === false
              ? "bg-emerald-600 text-white hover:bg-emerald-700"
              : "border border-red-200 text-red-600 hover:bg-red-50"
          }`}
        >
          {u.isActive === false ? "فعال‌سازی" : "غیرفعال‌سازی"}
        </button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-extrabold text-slate-800">
          <Users size={24} className="text-brand-600" />
          مدیریت کاربران
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          مشاهده، جستجو و فعال یا غیرفعال کردن حساب کاربری کاربران سامانه
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <select
          value={role}
          onChange={(e) => {
            setRole(e.target.value);
            setPage(1);
          }}
          aria-label="فیلتر نقش"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
        >
          <option value="">همه‌ی نقش‌ها</option>
          {Object.values(SYSTEM_ROLES).map((r) => (
            <option key={r} value={r}>
              {SYSTEM_ROLE_LABELS[r]}
            </option>
          ))}
        </select>

        <select
          value={active}
          onChange={(e) => {
            setActive(e.target.value);
            setPage(1);
          }}
          aria-label="فیلتر وضعیت"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500"
        >
          <option value="">همه‌ی وضعیت‌ها</option>
          <option value="true">فعال</option>
          <option value="false">غیرفعال</option>
        </select>

        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="جستجوی نام، نام کاربری یا ایمیل"
          className="w-full flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm outline-none focus:border-brand-500 sm:max-w-xs"
        />
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : rows.length === 0 ? (
        <EmptyState title="کاربری با این مشخصات پیدا نشد" />
      ) : (
        <>
          <DataTable columns={columns} rows={rows} caption="فهرست کاربران" />
          <Pagination
            page={page}
            pageSize={PAGE_SIZE}
            total={total}
            onPageChange={setPage}
          />
        </>
      )}

      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={
          toggleTarget?.isActive === false
            ? "فعال‌سازی حساب کاربری"
            : "غیرفعال‌سازی حساب کاربری"
        }
        message={
          toggleTarget
            ? toggleTarget.isActive === false
              ? `آیا حساب «${toggleTarget.fullName || toggleTarget.username}» فعال شود؟`
              : `آیا حساب «${toggleTarget.fullName || toggleTarget.username}» غیرفعال شود؟ پس از غیرفعال‌سازی کاربر نمی‌تواند وارد سامانه شود.`
            : ""
        }
        confirmLabel={toggleTarget?.isActive === false ? "فعال‌سازی" : "غیرفعال‌سازی"}
        busy={busy}
        onConfirm={handleToggle}
        onCancel={closeToggle}
      />
    </div>
  );
}
