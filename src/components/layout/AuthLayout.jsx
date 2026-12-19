import { Link } from "react-router-dom";

export function AuthLayout({
  children,
  isRegisterMode = false,
  leftSideContent = null,
}) {
  return (
    <div className="flex min-h-screen bg-white">
      {/* بخش فرم (سمت راست) */}
      <div className="flex w-full flex-col px-6 py-10 sm:w-1/2 sm:px-12 lg:px-20 xl:px-32 z-10 bg-white">
        <div className="mx-auto w-full max-w-md my-auto">
          {children}
          {isRegisterMode && (
            <p className="mt-8 text-center text-sm text-slate-500 sm:hidden">
              قبلاً ثبت‌نام کرده‌اید؟{" "}
              <Link
                to="/login"
                className="font-semibold text-slate-800 underline"
              >
                ورود
              </Link>
            </p>
          )}
        </div>
      </div>

      {/* بخش گرافیکی (سمت چپ) - با sticky ثابت می‌ماند و چیدمان را به هم نمی‌ریزد */}
      <div className="relative hidden w-1/2 sm:block overflow-hidden sticky top-0 h-screen">
        {isRegisterMode ? (
          /* در حالت ثبت‌نام: پس‌زمینه‌ی خاکستری صاف */
          <div className="absolute inset-0 bg-slate-200" />
        ) : (
          /* در حالت لاگین: دایره و دکمه‌های ثبت‌نام */
          <>
            <div className="absolute right-0 top-1/2 aspect-square w-[150vh] -translate-y-1/2 translate-x-[15%] rounded-full bg-[#e2e8f0]" />
            <div className="relative z-10 flex h-full flex-col items-center justify-center">
              <h2 className="mb-8 text-3xl font-bold text-slate-800">
                ثبت نام
              </h2>
              <div className="flex gap-4">
                <Link
                  to="/register/student"
                  className="rounded-lg border-2 border-slate-800 bg-transparent px-6 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-800 hover:text-white"
                >
                  دانشجو هستم
                </Link>
                <Link
                  to="/register/professor"
                  className="rounded-lg border-2 border-slate-800 bg-transparent px-6 py-2 text-sm font-semibold text-slate-800 transition hover:bg-slate-800 hover:text-white"
                >
                  استاد هستم
                </Link>
              </div>
            </div>
          </>
        )}

        {/* محتوای دلخواه برای سمت چپ (دکمه ورود در صفحه ثبت‌نام) */}
        {leftSideContent && (
          <div className="relative z-10 flex h-full flex-col items-center justify-center">
            {leftSideContent}
          </div>
        )}
      </div>
    </div>
  );
}
