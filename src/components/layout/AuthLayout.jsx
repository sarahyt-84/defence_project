import { Link } from "react-router-dom";
import { ThemeToggle } from "../ui/ThemeToggle.jsx";

export function AuthLayout({
  children,
  isRegisterMode = false,
  leftSideContent = null,
}) {
  return (
    <div className="flex min-h-screen bg-white">
      {/* بخش فرم (سمت راست) */}
      <div className="z-10 flex w-full flex-col bg-white px-6 py-10 sm:w-1/2 sm:px-12 lg:px-20 xl:px-28">
        <div className="mb-8 flex items-center justify-between gap-2.5 sm:mb-0">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 p-1.5 shadow-sm shadow-brand-900/15">
              <img
                src="/assets/aistudio/favicon14_48057444.png"
                alt="لوگوی سامانه هماهنگی دفاع"
                className="h-full w-full object-contain brightness-0 invert"
              />
            </span>
            <span className="text-base font-extrabold tracking-tight text-slate-900">
              سامانه هماهنگی دفاع
            </span>
          </div>
          <ThemeToggle />
        </div>

        <div className="mx-auto my-auto w-full max-w-md py-6">
          {children}
          {isRegisterMode && (
            <p className="mt-8 text-center text-sm text-slate-500 sm:hidden">
              قبلاً ثبت‌نام کرده‌اید؟{" "}
              <Link
                to="/login"
                className="font-semibold text-brand-700 underline underline-offset-4"
              >
                ورود
              </Link>
            </p>
          )}
        </div>
      </div>

      {/* بخش گرافیکی (سمت چپ) - پنل آکادمیک سرمه‌ای-سبزآبی */}
      <div className="sticky top-0 hidden h-screen w-1/2 overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-700 sm:block">
        {/* الگوهای هندسی مینیمال */}
        <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-32 -right-24 h-[520px] w-[520px] rounded-full border border-white/10" />
        <div className="pointer-events-none absolute -bottom-16 -right-8 h-[360px] w-[360px] rounded-full border border-white/[0.06]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_25%_20%,rgba(119,184,201,0.18),transparent_55%)]" />

        {isRegisterMode ? (
          leftSideContent ? (
            <div className="relative z-10 flex h-full flex-col items-center justify-center px-10 text-center text-white [&_a]:!border [&_a]:!border-white/30 [&_a]:!bg-white/10 [&_a]:!text-white [&_a:hover]:!bg-white [&_a:hover]:!text-brand-900 [&_p]:!text-brand-100">
              <span className="mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-white/10 p-3 ring-1 ring-white/20">
                <img
                  src="/assets/aistudio/favicon14_48057444.png"
                  alt=""
                  aria-hidden="true"
                  className="h-full w-full object-contain brightness-0 invert"
                />
              </span>
              {leftSideContent}
            </div>
          ) : null
        ) : (
          <div className="relative z-10 flex h-full flex-col items-center justify-center px-12 text-center">
            <span className="mb-6 flex h-20 w-20 items-center justify-center rounded-2xl bg-white/10 p-3.5 ring-1 ring-white/20">
              <img
                src="/assets/aistudio/favicon14_48057444.png"
                alt=""
                aria-hidden="true"
                className="h-full w-full object-contain brightness-0 invert"
              />
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-white">
              حساب کاربری ندارید؟
            </h2>
            <p className="mt-3 max-w-sm text-sm leading-7 text-brand-100/90">
              برای ثبت درخواست دفاع پایان‌نامه، هماهنگی زمان جلسات و داوری، نقش خود را انتخاب کرده و ثبت‌نام کنید.
            </p>
            <div className="mt-8 h-px w-16 bg-amber-300/60" />
            <div className="mt-8 flex flex-wrap justify-center gap-3.5">
              <Link
                to="/register/student"
                data-auth-cta="light"
                className="rounded-xl bg-white px-7 py-2.5 text-sm font-bold text-brand-900 shadow-lg shadow-brand-950/25 hover:bg-brand-50"
              >
                دانشجو هستم
              </Link>
              <Link
                to="/register/professor"
                className="rounded-xl border border-white/35 bg-white/10 px-7 py-2.5 text-sm font-bold text-white backdrop-blur-sm hover:bg-white/20"
              >
                استاد هستم
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
