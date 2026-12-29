import { useState } from "react";
import { AuthLayout } from "../../../components/layout/AuthLayout.jsx";
import { useAuth } from "../AuthContext.jsx";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import { validateLogin } from "../../../lib/validation.js";
import { ROLE_HOME_PATH } from "../../../lib/constants.js";
import { User, Lock } from "lucide-react";
import { Link, useNavigate, useLocation } from "react-router-dom";

export function LoginPage() {
  const [form, setForm] = useState({ username: "", password: "" });
  const [errors, setErrors] = useState({});
  const [isSubmitting, setIsSubmitting] = useState(false);

  const { login } = useAuth();
  const { success, error: toastError } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validateLogin(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      const user = await login(form);
      success(`خوش آمدید، ${user.fullName}`);
      const from = location.state?.from;
      const defaultPath = ROLE_HOME_PATH[user.systemRole] || "/";
      navigate(from || defaultPath, { replace: true });
    } catch (err) {
      toastError(err.message || "خطا در ورود به سیستم");
      setErrors({ general: err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      <div className="w-full">
        <h1 className="text-right text-3xl font-extrabold tracking-tight text-slate-900">
          ورود به سامانه
        </h1>
        <p className="mt-2 mb-8 text-right text-sm text-slate-500">
          نام کاربری و رمز عبور خود را برای دسترسی به پنل وارد کنید.
        </p>

        {errors.general && (
          <div
            role="alert"
            className="mb-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
          >
            {errors.general}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="mb-1.5 block text-right text-sm font-medium text-slate-700">
              نام کاربری
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400">
                <User size={18} />
              </div>
              <input
                name="username"
                value={form.username}
                onChange={handleChange}
                placeholder="username"
                dir="ltr"
                className={`w-full rounded-xl border bg-slate-50/70 py-3 pr-11 pl-4 text-left text-sm text-slate-900 outline-none focus:bg-white focus:ring-2 ${
                  errors.username
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                    : "border-slate-300 focus:border-brand-500 focus:ring-brand-500/15"
                }`}
              />
            </div>
            {errors.username && (
              <span className="mt-1.5 block text-right text-xs font-medium text-rose-600">
                {errors.username}
              </span>
            )}
          </div>

          <div>
            <label className="mb-1.5 block text-right text-sm font-medium text-slate-700">
              رمز عبور
            </label>
            <div className="relative">
              <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400">
                <Lock size={18} />
              </div>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder="••••••••"
                dir="ltr"
                className={`w-full rounded-xl border bg-slate-50/70 py-3 pr-11 pl-4 text-left text-sm text-slate-900 outline-none focus:bg-white focus:ring-2 ${
                  errors.password
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                    : "border-slate-300 focus:border-brand-500 focus:ring-brand-500/15"
                }`}
              />
            </div>
            {errors.password && (
              <span className="mt-1.5 block text-right text-xs font-medium text-rose-600">
                {errors.password}
              </span>
            )}
          </div>

          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="text-xs font-semibold text-brand-700 hover:text-brand-800 hover:underline underline-offset-4"
            >
              رمز عبور خود را فراموش کرده‌اید؟
            </Link>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-brand-600 py-3 text-center text-sm font-bold text-white shadow-sm shadow-brand-900/15 hover:bg-brand-700 disabled:opacity-60"
          >
            {isSubmitting ? "در حال ورود..." : "ورود به حساب کاربری"}
          </button>

          {/* بخش ثبت‌نام مخصوص موبایل (در دسکتاپ مخفی می‌شود) */}
          <div className="mt-8 flex flex-col items-center border-t border-slate-200 pt-6 sm:hidden">
            <span className="mb-3 text-sm font-semibold text-slate-600">
              حساب کاربری ندارید؟ ثبت‌نام کنید
            </span>
            <div className="flex w-full gap-3">
              <Link
                to="/register/student"
                className="flex-1 rounded-xl border border-brand-600 bg-brand-50 px-4 py-2.5 text-center text-sm font-semibold text-brand-800 hover:bg-brand-600 hover:text-white"
              >
                دانشجو هستم
              </Link>
              <Link
                to="/register/professor"
                className="flex-1 rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-center text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                استاد هستم
              </Link>
            </div>
          </div>
        </form>
      </div>
    </AuthLayout>
  );
}
