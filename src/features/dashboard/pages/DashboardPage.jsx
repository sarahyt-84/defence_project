import { Link } from "react-router-dom";
import { ArrowLeft, ShieldAlert } from "lucide-react";
import { useAuth } from "../../auth/AuthContext.jsx";
import { NAV_ITEMS } from "../../../components/layout/navigation.js";
import { SYSTEM_ROLES, SYSTEM_ROLE_LABELS } from "../../../lib/constants.js";

const CARD = "group flex h-full flex-col gap-3 rounded-2xl border p-6 transition";

/** داشبورد همه‌ی نقش‌ها: کارت‌ها از روی منوی همان نقش ساخته می‌شوند */
export function DashboardPage() {
  const { user } = useAuth();
  const items = NAV_ITEMS[user.systemRole] ?? [];
  // استاد تا وقتی کارشناس هویتش را تأیید نکرده نمی‌تواند همکاری را بپذیرد
  const unverified =
    user.systemRole === SYSTEM_ROLES.PROFESSOR && user.isVerified === false;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-brand-200/70 bg-gradient-to-l from-brand-50 via-white to-white p-6 md:p-7">
        <p className="text-xs font-semibold text-brand-700">
          {SYSTEM_ROLE_LABELS[user.systemRole]}
        </p>
        <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">
          سلام، {user.fullName || user.username}
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          از بخش‌های زیر می‌توانید درخواست‌ها، زمان‌بندی جلسات دفاع و اطلاعات حساب خود را مدیریت کنید.
        </p>
      </div>

      {unverified && (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <ShieldAlert size={20} className="mt-0.5 shrink-0 text-amber-600" />
          <p className="leading-6">
            هویت شما هنوز توسط کارشناس آموزش تأیید نشده است. تا زمان تأیید، امکان پذیرفتن
            همکاری در درخواست‌ها را ندارید.
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) =>
          item.ready ? (
            <Link
              key={item.to}
              to={item.to}
              className={`${CARD} border-slate-200/90 bg-white shadow-xs hover:-translate-y-0.5 hover:border-brand-300 hover:shadow-md hover:shadow-brand-900/5`}
            >
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white">
                  <item.icon size={22} />
                </span>
                <ArrowLeft
                  size={18}
                  className="text-slate-300 transition group-hover:-translate-x-1 group-hover:text-brand-600"
                />
              </div>
              <span className="mt-1 text-base font-bold text-slate-900">
                {item.label}
              </span>
              <span className="text-sm leading-6 text-slate-500">
                {item.description}
              </span>
            </Link>
          ) : (
            <div
              key={item.to}
              aria-disabled="true"
              className={`${CARD} cursor-not-allowed border-dashed border-slate-200 bg-slate-50/70`}
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-200/60 text-slate-400">
                <item.icon size={22} />
              </span>
              <span className="mt-1 text-base font-bold text-slate-400">
                {item.label}
              </span>
              <span className="text-sm leading-6 text-slate-400">
                {item.description}
              </span>
              <span className="mt-auto w-fit rounded-md bg-slate-200/80 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                به‌زودی
              </span>
            </div>
          )
        )}
      </div>
    </div>
  );
}