import { useEffect, useMemo, useState } from "react";
import { DataTable } from "../../../components/ui/DataTable.jsx";
import { EmptyState } from "../../../components/ui/EmptyState.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { Field, TextInput } from "../../../components/ui/Field.jsx";
import { Loading } from "../../../components/ui/Loading.jsx";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import { normalizePersianText, toPersianDigits } from "../../../lib/digits.js";
import { hasErrors, universityKey, validateUniversityName } from "../../../lib/validation.js";
import { expert, reference } from "../../../services/api.js";

const sortByName = (list) => [...list].sort((a, b) => a.name.localeCompare(b.name, "fa"));

const COLUMNS = [
  { key: "index", header: "ردیف", className: "w-16" },
  { key: "name", header: "نام دانشگاه", render: (u) => <span className="font-semibold text-slate-800">{u.name}</span> },
];

/** صفحه‌ی کارشناس: فهرست دانشگاه‌ها و افزودن دانشگاه جدید */
export function UniversitiesPage() {
  const { success, error: toastError } = useToast();

  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [query, setQuery] = useState("");

  const [name, setName] = useState("");
  const [errors, setErrors] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError("");
    reference
      .universities()
      .then((list) => {
        if (!cancelled) setRows(sortByName(Array.isArray(list) ? list : []));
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
  }, [reloadKey]);

  const filtered = useMemo(() => {
    const q = universityKey(query);
    const list = q ? rows.filter((u) => universityKey(u.name).includes(q)) : rows;
    return list.map((u, i) => ({ ...u, index: toPersianDigits(i + 1) }));
  }, [rows, query]);

  const handleChange = (e) => {
    setName(e.target.value);
    if (errors.universityName) setErrors({});
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (saving) return;
    setIsSubmitted(true);

    const cleaned = normalizePersianText(name);
    const validationErrors = validateUniversityName(cleaned, rows.map((u) => u.name));
    if (hasErrors(validationErrors)) {
      setErrors(validationErrors);
      return;
    }

    setSaving(true);
    try {
      const created = await expert.addUniversity(cleaned);
      if (created?.id) setRows((prev) => sortByName([...prev, created]));
      else setReloadKey((k) => k + 1); // اگر سرور دانشگاه را برنگرداند، فهرست دوباره خوانده می‌شود
      setName("");
      setErrors({});
      setIsSubmitted(false);
      success(`دانشگاه «${cleaned}» اضافه شد.`);
    } catch (err) {
      toastError(err.message);
      const fieldMessage =
        err.status === 409 ? err.message : err.errors?.universityName ?? err.errors?.name;
      if (fieldMessage) setErrors({ universityName: fieldMessage });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-slate-800">دانشگاه‌ها</h1>
      <p className="mt-1 text-sm text-slate-500">
        اگر دانشگاه داور خارجی در فهرست نیست، اینجا اضافه کن تا درخواست قابل تأیید شود.
      </p>

      <form
        onSubmit={handleAdd}
        noValidate
        className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-start"
      >
        <div className="flex-1">
          <Field label="افزودن دانشگاه جدید" error={errors.universityName} isSubmitted={isSubmitted}>
            <TextInput
              name="universityName"
              value={name}
              onChange={handleChange}
              placeholder="مثلاً: دانشگاه صنعتی شریف"
            />
          </Field>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-brand-600 px-6 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-70 sm:mt-7"
        >
          {saving ? "در حال افزودن..." : "افزودن"}
        </button>
      </form>

      <div className="mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-slate-700">
          فهرست دانشگاه‌ها
          {!loading && !loadError && ` (${toPersianDigits(rows.length)})`}
        </h2>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="جستجوی نام دانشگاه"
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
            title={query ? "نتیجه‌ای پیدا نشد" : "هنوز دانشگاهی ثبت نشده است"}
            description={query ? "عبارت جستجو را تغییر دهید." : "از فرم بالا اولین دانشگاه را اضافه کن."}
          />
        ) : (
          <DataTable columns={COLUMNS} rows={filtered} caption="فهرست دانشگاه‌ها" />
        )}
      </div>
    </div>
  );
}