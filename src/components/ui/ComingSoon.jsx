import { Link } from "react-router-dom";
import { useAuth } from "../../features/auth/AuthContext.jsx";
import { ROLE_HOME_PATH } from "../../lib/constants.js";

/** جایگزین موقت صفحه‌هایی که هنوز ساخته نشده‌اند */
export function ComingSoon() {
  const { user } = useAuth();
  return (
    <div className="mx-auto max-w-lg rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center">
      <h2 className="text-lg font-bold text-slate-700">این بخش به‌زودی اضافه می‌شود</h2>
      <p className="mt-2 text-sm text-slate-500">
        صفحه‌ی موردنظر هنوز آماده نیست.
      </p>
      <Link
        to={ROLE_HOME_PATH[user?.systemRole] ?? "/"}
        className="mt-6 inline-block rounded-lg bg-slate-800 px-6 py-2 text-sm font-semibold text-white hover:bg-slate-700"
      >
        بازگشت به داشبورد
      </Link>
    </div>
  );
}