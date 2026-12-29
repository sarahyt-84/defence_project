import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../../../components/layout/AuthLayout.jsx";
import { Select } from "../../../components/ui/Select.jsx";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import { Field, TextInput } from "../../../components/ui/Field.jsx";
import { normalizeRegisterForm } from "../../../lib/inputFilters.js";
import {
  hasErrors,
  validateProfessorRegister,
} from "../../../lib/validation.js";
import {
  ACADEMIC_RANKS,
  ACADEMIC_RANK_LABELS,
} from "../../../lib/constants.js";
import { auth, reference } from "../../../services/api.js";

const INITIAL_FORM = {
  firstName: "",
  lastName: "",
  nationalCode: "",
  academicRank: "",
  department: "",
  orientationId: "",
  universityId: "",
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
      قبلاً ثبت‌نام کرده‌اید؟
    </p>
    <Link
      to="/login"
      className="inline-block rounded-xl border border-white/25 bg-white/10 px-12 py-2.5 text-sm font-bold text-white backdrop-blur-xs transition hover:bg-white/20"
    >
      ورود
    </Link>
  </div>
);

export function RegisterProfessorPage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // لیست‌های دریافتی از سرور
  const [universities, setUniversities] = useState([]);
  const [orientations, setOrientations] = useState([]);

  const { success, error: toastError } = useToast();
  const navigate = useNavigate();

  // دانشگاه‌ها و گرایش‌ها هنگام باز شدن صفحه
  useEffect(() => {
    let cancelled = false;
    reference
      .universities()
      .then((list) => !cancelled && setUniversities(list))
      .catch((err) => !cancelled && toastError(err.message));
    // برای استاد، گرایش مستقل از رشته است (بدون پارامتر fieldId)
    reference
      .orientations()
      .then((list) => !cancelled && setOrientations(list))
      .catch((err) => !cancelled && toastError(err.message));
    return () => {
      cancelled = true;
    };
  }, [toastError]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: null }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitted(true);

    // مقادیر پاک‌سازی می‌شوند و همان‌ها هم اعتبارسنجی و هم ارسال می‌شوند
    const data = normalizeRegisterForm(form);
    const validationErrors = validateProfessorRegister(data);
    if (hasErrors(validationErrors)) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await auth.registerProfessor(data);
      success("ثبت‌نام استاد با موفقیت انجام شد. منتظر تأیید کارشناس باشید.");
      navigate("/login");
    } catch (err) {
      toastError(err.message);
      // خطاهای دقیق سرور (مثل نام کاربری تکراری) کنار فیلدها
      if (hasErrors(err.errors ?? {})) setErrors(err.errors);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout isRegisterMode leftSideContent={LOGIN_PROMPT}>
      <div className="w-full">
        <div className="mb-8 text-right">
          <h1 className="text-2xl font-extrabold text-slate-800">
            درخواست عضویت استاد
          </h1>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-8">
          {/* بخش ۱: شخصی */}
          <div>
            <h3 className="mb-4 text-sm font-bold text-slate-700">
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
                label="کدملی"
                error={errors.nationalCode}
                required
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

          {/* بخش ۲: علمی */}
          <div>
            <h3 className="mb-4 text-sm font-bold text-slate-700">
              اطلاعات علمی:
            </h3>
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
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
                label="گروه آموزشی"
                error={errors.department}
                required
                isSubmitted={isSubmitted}
              >
                <TextInput
                  name="department"
                  value={form.department}
                  onChange={handleChange}
                />
              </Field>
              {/* گرایش برای استاد اجباری است */}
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
              <Field
                label="نام دانشگاه"
                error={errors.universityId}
                required
                isSubmitted={isSubmitted}
              >
                <Select
                  name="universityId"
                  value={form.universityId}
                  onChange={handleChange}
                  options={universities}
                />
              </Field>
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* بخش ۳: تماس */}
          <div>
            <h3 className="mb-4 text-sm font-bold text-slate-700">
              اطلاعات تماس:
            </h3>
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <Field
                label="ایمیل دانشگاهی"
                error={errors.email}
                required
                hint="name@university.ac.ir"
                isSubmitted={isSubmitted}
              >
                <TextInput
                  name="email"
                  value={form.email}
                  onChange={handleChange}
                  dir="ltr"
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

          {/* بخش ۴: حساب */}
          <div>
            <h3 className="mb-4 text-sm font-bold text-slate-700">
              اطلاعات حساب:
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
                label="رمز"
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
                label="تکرار رمز"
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

          <div className="pt-4 text-center">
            <button
              type="submit"
              disabled={isSubmitting}
              className="rounded-xl bg-brand-600 px-12 py-2.5 text-sm font-bold text-white shadow-sm shadow-brand-900/15 transition hover:bg-brand-700 disabled:opacity-70"
            >
              {isSubmitting ? "در حال ثبت..." : "ثبت نام"}
            </button>
          </div>
        </form>
      </div>
    </AuthLayout>
  );
}
