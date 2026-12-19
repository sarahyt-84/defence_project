import { Link } from "react-router-dom";
import { useAuth } from "../../auth/AuthContext.jsx";
import { NAV_ITEMS } from "../../../components/layout/navigation.js";
import { SYSTEM_ROLES, SYSTEM_ROLE_LABELS } from "../../../lib/constants.js";

const CARD = "flex h-full flex-col gap-3 rounded-2xl border p-5 transition";

/** داشبورد همه‌ی نقش‌ها: کارت‌ها از روی منوی همان نقش ساخته می‌شوند */
export function DashboardPage() {
  const { user } = useAuth();
  const items = NAV_ITEMS[user.systemRole] ?? [];
  // استاد تا وقتی کارشناس هویتش را تأیید نکرده نمی‌تواند همکاری را بپذیرد
  const unverified =
    user.systemRole === SYSTEM_ROLES.PROFESSOR && user.isVerified === false;

  return (
    <div>
      <h1 className="text-2xl font-extrabold text-slate-800">
        سلام، {user.fullName || user.username}
      </h1>
      <p className="mt-1 text-sm text-slate-500">
        {SYSTEM_ROLE_LABELS[user.systemRole]}
      </p>

      {unverified && (
        <div
          role="status"
          className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800"
        >
          هویت شما هنوز توسط کارشناس آموزش تأیید نشده است. تا زمان تأیید، امکان پذیرفتن
          همکاری در درخواست‌ها را ندارید.
        </div>
      )}

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) =>
          item.ready ? (
            <Link
              key={item.to}
              to={item.to}
              className={`${CARD} border-slate-200 bg-white shadow-sm hover:border-brand-500 hover:shadow-md`}
            >
              <item.icon size={24} className="text-brand-600" />
              <span className="font-bold text-slate-800">{item.label}</span>
              <span className="text-sm text-slate-500">{item.description}</span>
            </Link>
          ) : (
            <div
              key={item.to}
              aria-disabled="true"
              className={`${CARD} cursor-not-allowed border-dashed border-slate-200 bg-slate-50`}
            >
              <item.icon size={24} className="text-slate-300" />
              <span className="font-bold text-slate-400">{item.label}</span>
              <span className="text-sm text-slate-400">{item.description}</span>
              <span className="mt-auto w-fit rounded-full bg-slate-200 px-2 py-0.5 text-[10px] text-slate-500">
                به‌زودی
              </span>
            </div>
          )
        )}
      </div>
    </div>
  );
}