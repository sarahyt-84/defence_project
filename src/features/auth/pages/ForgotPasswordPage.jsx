import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail } from "lucide-react";
import { AuthLayout } from "../../../components/layout/AuthLayout.jsx";
import { Field, TextInput } from "../../../components/ui/Field.jsx";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import { hasErrors, validateForgotPassword } from "../../../lib/validation.js";
import { auth } from "../../../services/api.js";

const LOGIN_PROMPT = (
  <div className="text-center">
    <p className="mb-4 text-lg font-medium text-slate-700">
      رمز عبور خود را به خاطر آوردید؟
    </p>
    <Link
      to="/login"
      className="inline-block rounded-xl border border-white/25 bg-white/10 px-12 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
    >
      ورود
    </Link>
  </div>
);

/** صفحه‌ی درخواست بازیابی رمز عبور (گام ۹) */
export function ForgotPasswordPage() {
  const { error: toastError } = useToast();
  const [email, setEmail] = useState("");
  const [errors, setErrors] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitted(true);
    const cleaned = email.trim();
    const errs = validateForgotPassword({ email: cleaned });
    if (hasErrors(errs)) {
      setErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      await auth.forgotPassword(cleaned);
      setSent(true);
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
          فراموشی رمز عبور
        </h1>
        <p className="mb-6 text-sm text-slate-500">
          ایمیل ثبت‌شده در سامانه را وارد کنید تا لینک بازیابی رمز عبور برای شما ارسال شود.
        </p>

        {sent ? (
          <div className="space-y-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-800">
            <div className="flex items-center gap-2 font-bold">
              <Mail size={18} />
              درخواست شما ثبت شد
            </div>
            <p className="leading-6">
              اگر حساب کاربری با ایمیل{" "}
              <span dir="ltr" className="font-semibold">
                {email.trim()}
              </span>{" "}
              در سامانه وجود داشته باشد، لینک بازیابی رمز عبور تا چند دقیقه آینده ارسال می‌شود.
            </p>
            <Link
              to="/login"
              className="inline-block rounded-xl bg-brand-600 px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-700"
            >
              بازگشت به صفحه ورود
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <Field
              label="ایمیل"
              required
              error={errors.email}
              isSubmitted={isSubmitted}
            >
              <TextInput
                name="email"
                type="email"
                dir="ltr"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors({});
                }}
                placeholder="name@university.ac.ir"
              />
            </Field>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-brand-600 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-brand-700 disabled:opacity-60"
            >
              {submitting ? "در حال ارسال..." : "ارسال لینک بازیابی"}
            </button>

            <p className="text-center text-xs text-slate-500">
              <Link to="/login" className="font-semibold text-brand-700 hover:underline">
                بازگشت به ورود
              </Link>
            </p>
          </form>
        )}
      </div>
    </AuthLayout>
  );
}
