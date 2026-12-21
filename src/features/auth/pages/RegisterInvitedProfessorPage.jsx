import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { AuthLayout } from "../../../components/layout/AuthLayout.jsx";
import { Field, TextInput } from "../../../components/ui/Field.jsx";
import { Loading } from "../../../components/ui/Loading.jsx";
import { Select } from "../../../components/ui/Select.jsx";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import {
  ACADEMIC_RANKS,
  ACADEMIC_RANK_LABELS,
} from "../../../lib/constants.js";
import { normalizeRegisterForm } from "../../../lib/inputFilters.js";
import {
  hasErrors,
  validateProfessorRegister,
} from "../../../lib/validation.js";
import { invitations, reference } from "../../../services/api.js";

const INITIAL_FORM = {
  firstName: "",
  lastName: "",
  nationalCode: "",
  academicRank: "",
  orientationId: "",
  email: "",
  phone: "",
  username: "",
  password: "",
  confirmPassword: "",
};

const RANK_OPTIONS = Object.values(ACADEMIC_RANKS).map((value) => ({
  id: value,
  name: ACADEMIC_RANK_LABELS[value],
}));

const LOGIN_PROMPT = (
  <div className="text-center">
    <p className="mb-4 text-lg font-medium text-slate-700">
      قبلاً حساب کاربری ساخته‌اید؟
    </p>
    <Link
      to="/login"
      className="inline-block rounded-xl border border-white/25 bg-white/10 px-12 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
    >
      ورود
    </Link>
  </div>
);

/** ثبت‌نام داور خارجی با لینک دعوت یک‌بارمصرف (گام ۸) */
export function RegisterInvitedProfessorPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();

  const [inviteInfo, setInviteInfo] = useState(null);
  const [inviteError, setInviteError] = useState("");
  const [checking, setChecking] = useState(true);

  const [form, setForm] = useState(INITIAL_FORM);
  const [orientations, setOrientations] = useState([]);
  const [errors, setErrors] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setChecking(true);
    setInviteError("");
    Promise.all([invitations.getByToken(token), reference.orientations()])
      .then(([info, list]) => {
        if (cancelled) return;
        setInviteInfo(info);
        setOrientations(Array.isArray(list) ? list : []);
        const nameParts = String(info?.inviteeName || "").trim().split(/\s+/);
        setForm((prev) => ({
          ...prev,
          email: info?.email || "",
          firstName: info?.firstName || nameParts[0] || "",
          lastName:
            info?.lastName ||
            (nameParts.length > 1 ? nameParts.slice(1).join(" ") : ""),
        }));
      })
      .catch((err) => {
        if (!cancelled) {
          setInviteError(
            err.message || "لینک دعوت نامعتبر، منقضی‌شده یا قبلاً استفاده شده است."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setChecking(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitted(true);

    const data = normalizeRegisterForm({
      ...form,
      email: inviteInfo?.email || form.email,
    });
    const validationErrors = validateProfessorRegister(data, { invited: true });
    if (hasErrors(validationErrors)) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await invitations.register(token, data);
      success("ثبت‌نام داور خارجی انجام شد. اکنون می‌توانید با نام کاربری و رمز خود وارد شوید.");
      navigate("/login", { replace: true });
    } catch (err) {
      toastError(err.message);
      if (hasErrors(err.errors ?? {})) setErrors(err.errors);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout isRegisterMode leftSideContent={LOGIN_PROMPT}>
      <div className="w-full">
        {checking ? (
          <Loading />
        ) : inviteError ? (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
            <h1 className="text-lg font-bold text-rose-700">لینک دعوت معتبر نیست</h1>
            <p className="mt-2 text-sm text-rose-600">{inviteError}</p>
            <Link
              to="/login"
              className="mt-5 inline-block rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-brand-700"
            >
              بازگشت به صفحه ورود
            </Link>
          </div>
        ) : (
          <>
            <div className="mb-6 text-right">
              <h1 className="text-2xl font-extrabold text-slate-800">
                ثبت‌نام داور خارجی
              </h1>
              <p className="mt-1 text-sm text-slate-500">
                دعوت برای داوری پایان‌نامه:{" "}
                <span className="font-semibold text-slate-700">
                  {inviteInfo?.thesisTitle || "—"}
                </span>
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-6">
              <div>
                <h3 className="mb-3 text-sm font-bold text-slate-700">
                  اطلاعات شخصی:
                </h3>
                <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                  <Field
                    label="نام"
                    error={errors.firstName}
                    required
                    isSubmitted={isSubmitted}
                  >
                    <TextInput
                      name="firstName"
                      value={form.firstName}
                      onChange={handleChange}
                    />
                  </Field>
                  <Field
                    label="نام خانوادگی"
                    error={errors.lastName}
                    required
                    isSubmitted={isSubmitted}
                  >
                    <TextInput
                      name="lastName"
                      value={form.lastName}
                      onChange={handleChange}
                    />
                  </Field>
                  <Field
                    label="کدملی (اختیاری)"
                    error={errors.nationalCode}
                    isSubmitted={isSubmitted}
                  >
                    <TextInput
                      name="nationalCode"
                      value={form.nationalCode}
                      onChange={handleChange}
                      dir="ltr"
                    />
                  </Field>
                </div>
              </div>

              <hr className="border-slate-200" />

              <div>
                <h3 className="mb-3 text-sm font-bold text-slate-700">
                  اطلاعات علمی و سازمان:
                </h3>
                <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                  <Field label="دانشگاه/سازمان (از دعوت‌نامه)">
                    <TextInput
                      value={inviteInfo?.universityName || "—"}
                      readOnly
                      disabled
                      className="bg-slate-100 text-slate-600"
                    />
                  </Field>
                  <Field
                    label="مرتبه علمی"
                    error={errors.academicRank}
                    required
                    isSubmitted={isSubmitted}
                  >
                    <Select
                      name="academicRank"
                      value={form.academicRank}
                      onChange={handleChange}
                      options={RANK_OPTIONS}
                    />
                  </Field>
                  <Field
                    label="گرایش تحصیلی"
                    error={errors.orientationId}
                    required
                    isSubmitted={isSubmitted}
                  >
                    <Select
                      name="orientationId"
                      value={form.orientationId}
                      onChange={handleChange}
                      options={orientations}
                    />
                  </Field>
                </div>
              </div>

              <hr className="border-slate-200" />

              <div>
                <h3 className="mb-3 text-sm font-bold text-slate-700">
                  اطلاعات تماس:
                </h3>
                <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                  <Field label="ایمیل (قابل ویرایش نیست)">
                    <TextInput
                      name="email"
                      value={inviteInfo?.email || form.email}
                      readOnly
                      disabled
                      dir="ltr"
                      className="bg-slate-100 text-slate-600"
                    />
                  </Field>
                  <Field
                    label="شماره تلفن"
                    error={errors.phone}
                    required
                    isSubmitted={isSubmitted}
                  >
                    <TextInput
                      name="phone"
                      value={form.phone}
                      onChange={handleChange}
                      dir="ltr"
                      placeholder="09123456789"
                    />
                  </Field>
                </div>
              </div>

              <hr className="border-slate-200" />

              <div>
                <h3 className="mb-3 text-sm font-bold text-slate-700">
                  اطلاعات حساب کاربری:
                </h3>
                <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
                  <Field
                    label="نام کاربری"
                    error={errors.username}
                    required
                    isSubmitted={isSubmitted}
                  >
                    <TextInput
                      name="username"
                      value={form.username}
                      onChange={handleChange}
                      dir="ltr"
                    />
                  </Field>
                  <div className="hidden sm:block" />
                  <Field
                    label="رمز عبور"
                    error={errors.password}
                    required
                    isSubmitted={isSubmitted}
                  >
                    <TextInput
                      type="password"
                      name="password"
                      value={form.password}
                      onChange={handleChange}
                      dir="ltr"
                    />
                  </Field>
                  <Field
                    label="تکرار رمز عبور"
                    error={errors.confirmPassword}
                    required
                    isSubmitted={isSubmitted}
                  >
                    <TextInput
                      type="password"
                      name="confirmPassword"
                      value={form.confirmPassword}
                      onChange={handleChange}
                      dir="ltr"
                    />
                  </Field>
                </div>
              </div>

              <div className="pt-2 text-center">
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="rounded-lg bg-brand-600 px-12 py-2.5 text-sm font-bold text-white transition hover:bg-brand-700 disabled:opacity-70"
                >
                  {isSubmitting ? "در حال ثبت..." : "تکمیل ثبت‌نام"}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </AuthLayout>
  );
}
