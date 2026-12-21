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
        <h1 className="mb-8 text-3xl font-extrabold text-slate-800 text-right">
          ورود به سامانه
        </h1>

        {errors.general && (
          <div className="mb-4 rounded bg-red-50 p-3 text-sm text-red-600 border border-red-200">
            {errors.general}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4 text-slate-400">
              <User size={20} />
            </div>
            <input
              name="username"
              value={form.username}
              onChange={handleChange}
              placeholder="username"
              dir="ltr"
              className={`w-full rounded-lg border border-slate-300 bg-slate-50 py-3 pr-12 pl-4 text-left text-sm text-slate-800 outline-none transition focus:border-slate-500 focus:bg-white ${
                errors.username ? "border-red-400" : ""
              }`}
            />
            {errors.username && (
              <span className="mt-1 block text-xs text-red-500 text-right">
                {errors.username}
              </span>
            )}
          </div>

          <div className="relative">
            <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center pr-4 text-slate-400">
              <Lock size={20} />
            </div>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="password"
              dir="ltr"
              className={`w-full rounded-lg border border-slate-300 bg-slate-50 py-3 pr-12 pl-4 text-left text-sm text-slate-800 outline-none transition focus:border-slate-500 focus:bg-white ${
                errors.password ? "border-red-400" : ""
              }`}
            />
            {errors.password && (
              <span className="mt-1 block text-xs text-red-500 text-right">
                {errors.password}
              </span>
            )}
          </div>

          <div className="flex justify-end pt-1">
            <Link
              to="/forgot-password"
              className="text-sm text-slate-400 hover:text-slate-600"
            >
              رمز خود را فراموش کرده اید؟
            </Link>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-lg bg-white py-3 text-center text-sm font-bold text-slate-800 shadow-[0_4px_14px_0_rgba(0,0,0,0.1)] ring-1 ring-slate-200 transition hover:bg-slate-50 disabled:opacity-70"
          >
            {isSubmitting ? "در حال ورود..." : "ورود"}
          </button>
            {/* بخش ثبت‌نام مخصوص موبایل (در دسکتاپ مخفی می‌شود چون دکمه‌ها در سمت چپ هستند) */}
          <div className="mt-8 flex flex-col items-center border-t border-slate-100 pt-6 sm:hidden">
            <span className="mb-4 text-2xl font-bold text-slate-500"> ثبت‌نام </span>
            <div className="flex w-full gap-3">
              <Link
                to="/register/student"
                className="flex-1 rounded-lg border-2 border-slate-800 bg-transparent px-4 py-2.5 text-center text-sm font-semibold text-slate-800 transition hover:bg-slate-800 hover:text-white"
              >
                دانشجو هستم
              </Link>
              <Link
                to="/register/professor"
                className="flex-1 rounded-lg border-2 border-slate-800 bg-transparent px-4 py-2.5 text-center text-sm font-semibold text-slate-800 transition hover:bg-slate-800 hover:text-white"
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
