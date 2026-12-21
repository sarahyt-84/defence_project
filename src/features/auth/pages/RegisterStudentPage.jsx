import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { AuthLayout } from "../../../components/layout/AuthLayout.jsx";
import { Select } from "../../../components/ui/Select.jsx";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import { Field, TextInput } from "../../../components/ui/Field.jsx";
import { normalizeRegisterForm } from "../../../lib/inputFilters.js";
import { hasErrors, validateStudentRegister } from "../../../lib/validation.js";
import { DEGREE_LEVELS, DEGREE_LEVEL_LABELS } from "../../../lib/constants.js";
import { auth, reference } from "../../../services/api.js";

const INITIAL_FORM = {
  firstName: "",
  lastName: "",
  nationalCode: "",
  studentCode: "",
  entryYear: "",
  fieldId: "",
  degreeLevel: "",
  orientationId: "",
  universityId: "",
  email: "",
  phone: "",
  username: "",
  password: "",
  confirmPassword: "",
};

const DEGREE_OPTIONS = Object.values(DEGREE_LEVELS).map((value) => ({
  id: value,
  name: DEGREE_LEVEL_LABELS[value],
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

export function RegisterStudentPage() {
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // لیست‌های دریافتی از سرور
  const [universities, setUniversities] = useState([]);
  const [fields, setFields] = useState([]);
  const [orientations, setOrientations] = useState([]);

  const { success, error: toastError } = useToast();
  const navigate = useNavigate();

  // دانشگاه‌ها و رشته‌ها هنگام باز شدن صفحه
  useEffect(() => {
    let cancelled = false;
    reference
      .universities()
      .then((list) => !cancelled && setUniversities(list))
      .catch((err) => !cancelled && toastError(err.message));
    reference
      .fields()
      .then((list) => !cancelled && setFields(list))
      .catch((err) => !cancelled && toastError(err.message));
    return () => {
      cancelled = true;
    };
  }, [toastError]);

  // گرایش‌های رشته‌ی انتخاب‌شده (و پاک کردن گرایش قبلی)
  useEffect(() => {
    setForm((prev) => ({ ...prev, orientationId: "" }));
    if (!form.fieldId) {
      setOrientations([]);
      return;
    }
    let cancelled = false; // پاسخ قدیمی‌تر نباید لیست جدید را بازنویسی کند
    reference
      .orientations(form.fieldId)
      .then((list) => !cancelled && setOrientations(list))
      .catch((err) => !cancelled && toastError(err.message));
    return () => {
      cancelled = true;
    };
  }, [form.fieldId, toastError]);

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
    const validationErrors = validateStudentRegister(data);
    if (hasErrors(validationErrors)) {
      setErrors(validationErrors);
      return;
    }

    setIsSubmitting(true);
    try {
      await auth.registerStudent(data);
      success("ثبت‌نام با موفقیت انجام شد.");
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
            درخواست عضویت دانشجو
          </h1>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-8">
          {/* بخش ۱: شخصی */}
          <div>
            <h3 className="mb-4 text-sm font-bold text-slate-700">
              اطلاعات شخصی:
            </h3>
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <Field label="نام" error={errors.firstName} required isSubmitted={isSubmitted}>
                <TextInput name="firstName" value={form.firstName} onChange={handleChange} />
              </Field>
              <Field label="نام خانوادگی" error={errors.lastName} required isSubmitted={isSubmitted}>
                <TextInput name="lastName" value={form.lastName} onChange={handleChange} />
              </Field>
              <Field label="کدملی" error={errors.nationalCode} required isSubmitted={isSubmitted}>
                <TextInput name="nationalCode" value={form.nationalCode} onChange={handleChange} dir="ltr" />
              </Field>
              <Field label="کد دانشجویی" error={errors.studentCode} required isSubmitted={isSubmitted}>
                <TextInput name="studentCode" value={form.studentCode} onChange={handleChange} dir="ltr" />
              </Field>
            </div>
          </div>

          <hr className="border-slate-200" />

          {/* بخش ۲: تحصیلی */}
          <div>
            <h3 className="mb-4 text-sm font-bold text-slate-700">
              اطلاعات تحصیلی:
            </h3>
            <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
              <Field label="سال ورود" error={errors.entryYear} required isSubmitted={isSubmitted}>
                <TextInput
                  name="entryYear"
                  value={form.entryYear}
                  onChange={handleChange}
                  dir="ltr"
                  placeholder="1403"
                />
              </Field>
              <Field label="رشته" error={errors.fieldId} required isSubmitted={isSubmitted}>
                <Select name="fieldId" value={form.fieldId} onChange={handleChange} options={fields} />
              </Field>
              <Field label="مقطع" error={errors.degreeLevel} required isSubmitted={isSubmitted}>
                <Select name="degreeLevel" value={form.degreeLevel} onChange={handleChange} options={DEGREE_OPTIONS} />
              </Field>
              {/* گرایش برای دانشجو اختیاری است */}
              <Field label="گرایش تحصیلی" error={errors.orientationId} isSubmitted={isSubmitted}>
                <Select
                  name="orientationId"
                  value={form.orientationId}
                  onChange={handleChange}
                  options={orientations}
                  disabled={!form.fieldId}
                />
              </Field>
              <Field label="نام دانشگاه" error={errors.universityId} required isSubmitted={isSubmitted}>
                <Select name="universityId" value={form.universityId} onChange={handleChange} options={universities} />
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
                <TextInput name="email" value={form.email} onChange={handleChange} dir="ltr" />
              </Field>
              <Field label="شماره تلفن" error={errors.phone} required isSubmitted={isSubmitted}>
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
              <Field label="نام کاربری" error={errors.username} required isSubmitted={isSubmitted}>
                <TextInput name="username" value={form.username} onChange={handleChange} dir="ltr" />
              </Field>
              <div className="hidden sm:block" />
              <Field label="رمز" error={errors.password} required isSubmitted={isSubmitted}>
                <TextInput type="password" name="password" value={form.password} onChange={handleChange} dir="ltr" />
              </Field>
              <Field label="تکرار رمز" error={errors.confirmPassword} required isSubmitted={isSubmitted}>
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
              className="rounded-lg bg-slate-400 px-12 py-2.5 text-sm font-bold text-white transition hover:bg-slate-500 disabled:opacity-70"
            >
              {isSubmitting ? "در حال ثبت..." : "ثبت نام"}
            </button>
          </div>
        </form>
      </div>
    </AuthLayout>
  );
}