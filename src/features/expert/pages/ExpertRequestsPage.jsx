import { useCallback, useEffect, useRef, useState } from "react";
import { expert } from "../../../services/api.js";
import { DataTable } from "../../../components/ui/DataTable.jsx";
import { EmptyState } from "../../../components/ui/EmptyState.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { Loading } from "../../../components/ui/Loading.jsx";
import { Pagination } from "../../../components/ui/Pagination.jsx";
import { StatusBadge } from "../../../components/ui/StatusBadge.jsx";
import { RequestDetailDrawer } from "../components/RequestDetailDrawer.jsx";
import { toPersianDigits } from "../../../lib/digits.js";
import { dateOnlyToJalali, toJalaliFa } from "../../../lib/jalali.js";

const PAGE_SIZE = 20;

const formatDateOnly = (v) => {
  if (!v || (typeof v !== "string" && typeof v !== "number")) return "";
  const str = String(v).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return dateOnlyToJalali(str, { persianDigits: true }) || "";
  }
  const out = toJalaliFa(str, "yyyy/MM/dd");
  return typeof out === "string" ? out : "";
};

const rangeText = (r) => {
  const ss = formatDateOnly(r.rangeStart ?? r.defenseStartDate);
  const ee = formatDateOnly(r.rangeEnd ?? r.defenseEndDate);
  return ss && ee ? `${ss} تا ${ee}` : ss || ee || "—";
};

export function ExpertRequestsPage() {
  const [tab, setTab] = useState("new");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState([]);
  const [total, setTotal] = useState(0);
  const [newCount, setNewCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [detailId, setDetailId] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const reqIdRef = useRef(0);

  // جستجو با تاخیر
  useEffect(() => {
    if (searchInput === search) return;
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput, search]);

  const load = useCallback(() => {
    const reqId = ++reqIdRef.current;
    setLoading(true);
    setError("");
    expert
      .requests({ tab, search, page, pageSize: PAGE_SIZE })
      .then((res) => {
        if (reqId !== reqIdRef.current) return;
        const items = Array.isArray(res)
          ? res
          : Array.isArray(res?.items)
          ? res.items
          : [];
        setRows(items);
        setTotal(Array.isArray(res) ? res.length : res?.total ?? items.length);
        if (typeof res?.newCount === "number") {
          setNewCount(res.newCount);
        } else if (tab === "new" && !search.trim()) {
          setNewCount(Array.isArray(res) ? res.length : res?.total ?? items.length);
        }
      })
      .catch((err) => {
        if (reqId !== reqIdRef.current) return;
        setError(err.message);
      })
      .finally(() => {
        if (reqId === reqIdRef.current) setLoading(false);
      });
  }, [tab, search, page]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  useEffect(() => {
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);

  const changeTab = (next) => {
    setTab(next);
    setPage(1);
  };

  const openDetail = (id) => {
    setDetailId(id);
    setDrawerOpen(true);
  };

  const closeDrawer = useCallback(() => setDrawerOpen(false), []);

  const handleChanged = useCallback(() => {
    setPage(1);
    setReloadKey((k) => k + 1);
  }, []);

  const columns = [
    { key: "title", header: "عنوان", render: (r) => r.title || "—" },
    {
      key: "student",
      header: "دانشجو",
      render: (r) => `${r.studentName || r.student?.fullName || "—"} (${r.studentCode || r.student?.studentCode || "—"})`,
    },
    { key: "thesisCode", header: "کد پایان‌نامه", render: (r) => r.thesisCode || "—" },
    { key: "range", header: "بازه پیشنهادی", render: rangeText },
    {
      key: "submittedAt",
      header: "تاریخ ارسال",
      render: (r) => formatDateOnly(r.submittedAt ?? r.createdAt) || "—",
    },
    {
      key: "membersCount",
      header: "تعداد اعضا",
      render: (r) =>
        toPersianDigits(r.membersCount ?? r.teamCount ?? r.team?.length ?? 0),
    },
  ];

  if (tab === "new") {
    columns.push({
      key: "resubmitted",
      header: "",
      render: (r) =>
        r.isResubmitted ? (
          <span className="rounded-full bg-orange-100 px-2 py-0.5 text-xs text-orange-700">اصلاح‌شده</span>
        ) : null,
    });
  } else {
    columns.push({
      key: "status",
      header: "وضعیت",
      render: (r) => <StatusBadge type="request" value={r.status} />,
    });
  }

  columns.push({
    key: "action",
    header: "",
    render: (r) => (
      <button
        type="button"
        onClick={() => openDetail(r.id)}
        className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
      >
        {tab === "new" ? "بررسی" : "مشاهده"}
      </button>
    ),
  });

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-slate-800">درخواست‌ها</h1>
      <p className="mt-1 text-sm text-slate-500">بررسی و تأیید درخواست‌های دانشجویان</p>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" className="flex gap-2">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "new"}
            onClick={() => changeTab("new")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              tab === "new" ? "bg-brand-600 text-white" : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            درخواست‌های جدید ({toPersianDigits(newCount)})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "reviewed"}
            onClick={() => changeTab("reviewed")}
            className={`rounded-lg px-4 py-2 text-sm font-semibold ${
              tab === "reviewed" ? "bg-brand-600 text-white" : "bg-white text-slate-600 hover:bg-slate-100"
            }`}
          >
            بررسی‌شده
          </button>
        </div>

        <input
          type="search"
          value={searchInput}
          onChange={(e) => setSearchInput(e.target.value)}
          placeholder="جستجوی عنوان، دانشجو یا کد"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 sm:w-72"
        />
      </div>

      <div className="mt-4">
        {loading ? (
          <Loading />
        ) : error ? (
          <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
        ) : rows.length === 0 ? (
          <EmptyState
            title={
              search
                ? "نتیجه‌ای پیدا نشد"
                : tab === "new"
                ? "درخواست جدیدی برای بررسی نیست"
                : "هنوز درخواستی بررسی نشده است"
            }
          />
        ) : (
          <>
            <DataTable columns={columns} rows={rows} caption="فهرست درخواست‌ها" />
            <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
          </>
        )}
      </div>

      <RequestDetailDrawer
        requestId={detailId}
        open={drawerOpen}
        tab={tab}
        onClose={closeDrawer}
        onChanged={handleChanged}
      />
    </div>
  );
}