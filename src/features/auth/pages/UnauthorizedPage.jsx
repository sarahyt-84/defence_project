import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContext.jsx";
import { ROLE_HOME_PATH, SYSTEM_ROLE_LABELS } from "../../../lib/constants.js";

/** وقتی کاربر وارد شده ولی نقشش به این بخش دسترسی ندارد */
export function UnauthorizedPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const switchAccount = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="mx-auto mt-20 max-w-md rounded-2xl border border-slate-200/90 bg-white p-8 text-center shadow-sm">
      <h1 className="text-xl font-bold text-rose-600">شما به این صفحه دسترسی ندارید.</h1>
      {user ? (
        <>
          <p className="mt-3 text-sm leading-6 text-slate-600">
            شما با حساب «{user.fullName || user.username}» و نقش «
            {SYSTEM_ROLE_LABELS[user.systemRole] ?? user.systemRole}» وارد شده‌اید و هر نقش فقط
            به بخش‌های خودش دسترسی دارد.
          </p>
          <div className="mt-6 flex flex-col gap-3">
            <Link
              to={ROLE_HOME_PATH[user.systemRole] ?? "/"}
              className="rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-brand-700"
            >
              رفتن به داشبورد من
            </Link>
            <button
              type="button"
              onClick={switchAccount}
              className="rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              خروج و ورود با حساب دیگر
            </button>
          </div>
        </>
      ) : (
        <Link
          to="/login"
          className="mt-6 inline-block rounded-xl bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-brand-700"
        >
          ورود به سامانه
        </Link>
      )}
    </div>
  );
}