import { useEffect, useState } from "react";
import { Pencil } from "lucide-react";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { Loading } from "../../../components/ui/Loading.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";
import { normalizeRegisterForm } from "../../../lib/inputFilters.js";
import { hasErrors } from "../../../lib/validation.js";
import { SYSTEM_ROLE_LABELS } from "../../../lib/constants.js";
import { profile as profileApi } from "../../../services/api.js";



/**
 * اسکلت مشترک صفحه‌ی پروفایل (دانشجو و استاد):
 * بارگذاری، حالت مشاهده/ویرایش، اعتبارسنجی، ذخیره و نمایش خطای سرور.
 *
 * props:
 *  - loadLookups(profile): لیست‌های لازم برای فرم ویرایش (باید تابع ثابتِ سطح ماژول باشد)
 *  - toForm(profile): مقدار اولیه‌ی فرم ویرایش
 *  - validate(data, profile): خطاهای فرم
 *  - buildPayload(data, profile): بدنه‌ی درخواست ذخیره
 *  - renderView(profile): بخش‌های حالت مشاهده
 *  - renderForm({ form, errors, isSubmitted, handleChange, lookups, profile }): فیلدهای حالت ویرایش
 */
export function ProfileShell({
  loadLookups,
  toForm,
  validate,
  buildPayload,
  renderView,
  renderForm,
}) {
  const { user, refreshUser } = useAuth();
  const { success, error: toastError } = useToast();

  const [profile, setProfile] = useState(null);
  const [lookups, setLookups] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState({});
  const [errors, setErrors] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError("");
    (async () => {
      try {
        const data = await profileApi.get();
        if (!data) throw new Error("اطلاعات پروفایل پیدا نشد.");
        // اگر لیست‌ها نیامد، مشاهده‌ی پروفایل نباید خراب شود
        const extra = loadLookups ? await loadLookups(data).catch(() => ({})) : {};
        if (cancelled) return;
        setProfile(data);
        setLookups(extra);
      } catch (err) {
        if (!cancelled) setLoadError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey, loadLookups]);

  const startEdit = () => {
    setForm(toForm(profile));
    setErrors({});
    setIsSubmitted(false);
    setEditing(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitted(true);

    const data = normalizeRegisterForm(form);
    const validationErrors = validate(data, profile);
    if (hasErrors(validationErrors)) {
      setErrors(validationErrors);
      return;
    }

    setSaving(true);
    try {
      await profileApi.update(buildPayload(data, profile));
      setProfile(await profileApi.get());
      await refreshUser();
      setEditing(false);
      success("اطلاعات شما ذخیره شد.");
    } catch (err) {
      toastError(err.message);
      if (hasErrors(err.errors ?? {})) setErrors(err.errors);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;
  if (loadError) {
    return <ErrorBox message={loadError} onRetry={() => setReloadKey((k) => k + 1)} />;
  }

  return (
    <div className="mx-auto max-w-3xl rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs sm:p-8">
      <div className="mb-8 flex items-center gap-5 border-b border-slate-100 pb-6">
        <div className="relative">
          <div
            aria-hidden="true"
            className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-900 text-2xl font-bold text-white shadow-sm ring-4 ring-brand-50"
          >
            {(profile.firstName || "?").charAt(0)}
          </div>
          {!editing && (
            <button
              type="button"
              onClick={startEdit}
              aria-label="ویرایش اطلاعات"
              className="absolute -bottom-1.5 -right-1.5 flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 bg-white text-brand-700 shadow-sm transition hover:bg-brand-50"
            >
              <Pencil size={13} />
            </button>
          )}
        </div>
        <div>
          <h1 className="text-xl font-extrabold text-slate-900">
            {profile.firstName} {profile.lastName}
          </h1>
          <p className="mt-0.5 text-sm font-medium text-brand-700">{SYSTEM_ROLE_LABELS[user.systemRole]}</p>
        </div>
      </div>

      {editing ? (
        <form onSubmit={handleSubmit} noValidate className="space-y-8">
          {renderForm({ form, errors, isSubmitted, handleChange, lookups, profile })}
          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={() => setEditing(false)}
              disabled={saving}
              className="rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              انصراف
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-brand-700 disabled:opacity-70"
            >
              {saving ? "در حال ذخیره..." : "ذخیره تغییرات"}
            </button>
          </div>
        </form>
      ) : (
        <div className="space-y-8">{renderView(profile)}</div>
      )}
    </div>
  );
}