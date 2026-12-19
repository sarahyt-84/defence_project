import { useCallback, useEffect, useMemo, useState } from "react";
import { ConfirmDialog } from "../../../components/ui/ConfirmDialog.jsx";
import { DataTable } from "../../../components/ui/DataTable.jsx";
import { EmptyState } from "../../../components/ui/EmptyState.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { Loading } from "../../../components/ui/Loading.jsx";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import { ACADEMIC_RANK_LABELS, VERIFICATION_STATUS } from "../../../lib/constants.js";
import { normalizeDigits, toPersianDigits } from "../../../lib/digits.js";
import { toJalaliFa } from "../../../lib/jalali.js";
import { expert } from "../../../services/api.js";

const TABS = [
  { status: VERIFICATION_STATUS.PENDING, label: "در انتظار تأیید" },
  { status: VERIFICATION_STATUS.VERIFIED, label: "تأییدشده" },
];

const fullName = (p) => `${p.firstName ?? ""} ${p.lastName ?? ""}`.trim();

/** صفحه‌ی کارشناس: احراز هویت اساتید ثبت‌نام‌شده (داور خارجی با لینک دعوت معاف است) */
export function ProfessorVerificationPage() {
  const { success, error: toastError } = useToast();

  const [status, setStatus] = useState(VERIFICATION_STATUS.PENDING);
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");

  const [selected, setSelected] = useState(null); // استادی که منتظر تأیید در پنجره است
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    let cancelled = false; // پاسخ تب قبلی نباید جای تب فعلی بنشیند
    setLoading(true);
    setLoadError("");
    expert
      .professors(status)
      .then((list) => {
        if (!cancelled) setRows(Array.isArray(list) ? list : []);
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
  }, [status, reloadKey]);

  // جستجو در نام، کدملی (با اعداد فارسی هم)، ایمیل و گروه آموزشی
  const filtered = useMemo(() => {
    const q = normalizeDigits(query).trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((p) =>
      [fullName(p), p.nationalCode, p.email, p.department, p.universityName]
        .join(" ")
        .toLowerCase()
        .includes(q)
    );
  }, [rows, query]);

  const closeDialog = useCallback(() => setSelected(null), []);

  const confirmVerify = async () => {
    if (!selected || verifying) return;
    setVerifying(true);
    try {
      await expert.verifyProfessor(selected.id);
      setRows((list) => list.filter((p) => p.id !== selected.id));
      success(`هویت ${fullName(selected)} تأیید شد.`);
      setSelected(null);
    } catch (err) {
      toastError(err.message);
    } finally {
      setVerifying(false);
    }
  };

  const columns = [
    { key: "name", header: "نام و نام خانوادگی", render: (p) => <span className="font-semibold text-slate-800">{fullName(p)}</span> },
    { key: "nationalCode", header: "کدملی", className: "text-left", render: (p) => <span dir="ltr">{p.nationalCode || "—"}</span> },
    { key: "email", header: "ایمیل", className: "text-left", render: (p) => <span dir="ltr">{p.email || "—"}</span> },
    { key: "phone", header: "شماره تلفن", className: "text-left", render: (p) => <span dir="ltr">{p.phone || "—"}</span> },
    { key: "academicRank", header: "مرتبه علمی", render: (p) => ACADEMIC_RANK_LABELS[p.academicRank] ?? p.academicRank },
    {
      key: "place",
      header: "گروه آموزشی / دانشگاه",
      render: (p) => [p.department, p.universityName].filter(Boolean).join(" - ") || "—",
    },
    { key: "registeredAt", header: "تاریخ ثبت‌نام", render: (p) => toJalaliFa(p.registeredAt, "yyyy/MM/dd") || "—" },
  ];
  if (status === VERIFICATION_STATUS.PENDING) {
    columns.push({
      key: "action",
      header: "اقدام",
      render: (p) => (
        <button
          type="button"
          onClick={() => setSelected(p)}
          className="rounded-lg bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700"
        >
          تأیید هویت
        </button>
      ),
    });
  }

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-slate-800">احراز هویت اساتید</h1>
      <p className="mt-1 text-sm text-slate-500">
        تا وقتی هویت استاد تأیید نشود، نمی‌تواند همکاری در درخواست‌ها را بپذیرد.
      </p>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="وضعیت احراز هویت" className="flex gap-2">
          {TABS.map((tab) => {
            const active = tab.status === status;
            return (
              <button
                key={tab.status}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setStatus(tab.status);
                  setQuery("");
                }}
                className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
                  active ? "bg-brand-600 text-white" : "bg-white text-slate-600 hover:bg-slate-100"
                }`}
              >
                {tab.label}
                {active && !loading && !loadError && ` (${toPersianDigits(rows.length)})`}
              </button>
            );
          })}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="جستجوی نام، کدملی یا ایمیل"
          aria-label="جستجو"
          className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm outline-none focus:border-brand-500 focus:ring-1 focus:ring-brand-500 sm:w-72"
        />
      </div>

      <div className="mt-4">
        {loading ? (
          <Loading />
        ) : loadError ? (
          <ErrorBox message={loadError} onRetry={() => setReloadKey((k) => k + 1)} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title={query ? "نتیجه‌ای پیدا نشد" : status === VERIFICATION_STATUS.PENDING ? "استادی در انتظار تأیید نیست" : "هنوز استادی تأیید نشده است"}
            description={query ? "عبارت جستجو را تغییر دهید." : undefined}
          />
        ) : (
          <DataTable columns={columns} rows={filtered} caption="فهرست اساتید" />
        )}
      </div>

      <ConfirmDialog
        open={Boolean(selected)}
        title="تأیید هویت استاد"
        message={
          selected
            ? `آیا هویت «${fullName(selected)}» را تأیید می‌کنید؟ بعد از تأیید، این استاد می‌تواند همکاری در درخواست‌ها را بپذیرد.`
            : ""
        }
        confirmLabel="تأیید هویت"
        busy={verifying}
        onConfirm={confirmVerify}
        onCancel={closeDialog}
      />
    </div>
  );
}