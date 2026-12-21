import { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { AuthLayout } from "../../../components/layout/AuthLayout.jsx";
import { Field, TextInput } from "../../../components/ui/Field.jsx";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import { hasErrors, validateResetPassword } from "../../../lib/validation.js";
import { auth } from "../../../services/api.js";

const LOGIN_PROMPT = (
  <div className="text-center">
    <p className="mb-4 text-lg font-medium text-slate-700">
      بازگشت به حساب کاربری
    </p>
    <Link
      to="/login"
      className="inline-block rounded-xl border border-white/25 bg-white/10 px-12 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
    >
      ورود
    </Link>
  </div>
);

/** صفحه‌ی تنظیم رمز عبور جدید با توکن بازیابی (گام ۹) */
export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get("token") || "";
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();

  const [form, setForm] = useState({ password: "", confirmPassword: "" });
  const [errors, setErrors] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitted(true);
    const errs = validateResetPassword(form);
    if (hasErrors(errs)) {
      setErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      await auth.resetPassword({ token, password: form.password });
      success("رمز عبور جدید با موفقیت ثبت شد. اکنون می‌توانید وارد شوید.");
      navigate("/login", { replace: true });
    } catch (err) {
      toastError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout isRegisterMode leftSideContent={LOGIN_PROMPT}>
      <div className="w-full">
        <h1 className="mb-2 text-2xl font-extrabold text-slate-800">
          تنظیم رمز عبور جدید
        </h1>

        {!token ? (
          <div className="mt-4 rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
            <p className="font-bold">لینک بازیابی معتبر نیست.</p>
            <p className="mt-1 text-xs leading-5">
              توکن بازیابی رمز عبور در آدرس یافت نشد. دوباره درخواست بازیابی ثبت کنید.
            </p>
            <Link
              to="/forgot-password"
              className="mt-4 inline-block rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-700"
            >
              درخواست لینک جدید
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
            <Field
              label="رمز عبور جدید"
              required
              hint="حداقل ۸ کاراکتر شامل حرف انگلیسی و عدد"
              error={errors.password}
              isSubmitted={isSubmitted}
            >
              <TextInput
                type="password"
                name="password"
                dir="ltr"
                value={form.password}
                onChange={handleChange}
              />
            </Field>
            <Field
              label="تکرار رمز عبور جدید"
              required
              error={errors.confirmPassword}
              isSubmitted={isSubmitted}
            >
              <TextInput
                type="password"
                name="confirmPassword"
                dir="ltr"
                value={form.confirmPassword}
                onChange={handleChange}
              />
            </Field>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-700 disabled:opacity-60"
            >
              {submitting ? "در حال ذخیره..." : "ثبت رمز عبور جدید"}
            </button>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
