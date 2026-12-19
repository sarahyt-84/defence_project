import { useCallback, useEffect, useRef, useState } from "react";
import { expert } from "../../../services/api.js";
import { DataTable } from "../../../components/ui/DataTable.jsx";
import { EmptyState } from "../../../components/ui/EmptyState.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { Loading } from "../../../components/ui/Loading.jsx";
import { Pagination } from "../../../components/ui/Pagination.jsx";
import { RequestDetailDrawer } from "../components/RequestDetailDrawer.jsx";
import { normalizeDigits, toPersianDigits } from "../../../lib/digits.js";
import { toJalaliFa } from "../../../lib/jalali.js";

const PAGE_SIZE = 20;

const STATUS_LABELS = {
  pending_expert: "در انتظار بررسی",
  pending_professors: "در انتظار اساتید",
  needs_revision: "نیازمند اصلاح",
  pending_student_approval: "در انتظار تأیید دانشجو",
  pending_final_expert: "در انتظار تأیید نهایی",
  approved: "تأییدشده",
  rejected_by_expert: "ردشده",
};

const rangeText = (r) => {
    const s = toJalaliFa(r.defenseStartDate, "yyyy/MM/dd");
    const e = toJalaliFa(r.defenseEndDate, "yyyy/MM/dd");
    const safe = (v) => (typeof v === "string" && v ? v : "");
    const ss = safe(s);
    const ee = safe(e);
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
    const t = setTimeout(() => {
      setSearch(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const load = useCallback(() => {
    const reqId = ++reqIdRef.current;
    setLoading(true);
    setError("");
    expert
      .requests({ tab, search, page, pageSize: PAGE_SIZE })
      .then((res) => {
        if (reqId !== reqIdRef.current) return;
        setRows(Array.isArray(res?.items) ? res.items : []);
        setTotal(res?.total ?? 0);
        if (typeof res?.newCount === "number") setNewCount(res.newCount);
      })
      .catch((err) => {
        if (reqId !== reqIdRef.current) return;
        setError(err.message);
      })
      .finally(() => {
        if (reqId === reqIdRef.current) setLoading(false);
      });
  }, [tab, search, page, reloadKey]);

  useEffect(() => {
    load();
  }, [load]);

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

  const columns = [
    { key: "title", header: "عنوان", render: (r) => r.title },
    {
      key: "student",
      header: "دانشجو",
      render: (r) => `${r.studentName || "—"} (${r.studentCode || "—"})`,
    },
    { key: "thesisCode", header: "کد پایان‌نامه", render: (r) => r.thesisCode || "—" },
    { key: "range", header: "بازه پیشنهادی", render: rangeText },
    {
      key: "createdAt",
      header: "تاریخ ارسال",
      render: (r) => {
        const v = toJalaliFa(r.createdAt, "yyyy/MM/dd");
        return typeof v === "string" && v ? v : "—";
      }
    },
    { key: "teamCount", header: "تعداد اعضا", render: (r) => toPersianDigits(r.teamCount ?? r.team?.length ?? 0) },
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
      render: (r) => STATUS_LABELS[r.status] || r.status,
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
        بررسی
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
        onClose={() => setDrawerOpen(false)}
        onChanged={() => {
          setPage(1);
          setReloadKey((k) => k + 1);
        }}
      />
    </div>
  );
}