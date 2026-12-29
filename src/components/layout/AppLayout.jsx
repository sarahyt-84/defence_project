import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import {
  Bell,
  ChevronDown,
  LayoutDashboard,
  LogOut,
  Menu,
  X,
} from "lucide-react";
import { useAuth } from "../../features/auth/AuthContext.jsx";
import { useUnreadCount } from "../../hooks/useUnreadCount.js";
import { ThemeToggle } from "../ui/ThemeToggle.jsx";
import { NAV_ITEMS, NOTIFICATIONS_PATH } from "./navigation.js";
import { ROLE_HOME_PATH, SYSTEM_ROLE_LABELS } from "../../lib/constants.js";

const LINK_BASE =
  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm whitespace-nowrap transition";
const linkClass = ({ isActive }) =>
  `${LINK_BASE} ${
    isActive
      ? "bg-brand-600 font-semibold text-white shadow-sm shadow-brand-900/15"
      : "font-medium text-slate-600 hover:bg-brand-50 hover:text-brand-800"
  }`;

function NavList({ home, items }) {
  return (
    <nav aria-label="منوی اصلی" className="flex flex-col gap-1">
      <NavLink to={home} end className={linkClass}>
        <LayoutDashboard size={18} className="shrink-0" />
        داشبورد
      </NavLink>
      {items.map((item) =>
        item.ready ? (
          <NavLink key={item.to} to={item.to} className={linkClass}>
            <item.icon size={18} className="shrink-0" />
            {item.label}
          </NavLink>
        ) : (
          <span
            key={item.to}
            aria-disabled="true"
            className={`${LINK_BASE} cursor-not-allowed text-slate-400`}
          >
            <item.icon size={18} className="shrink-0" />
            {item.label}
            <span className="ms-auto rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-500">
              به‌زودی
            </span>
          </span>
        )
      )}
    </nav>
  );
}

/** قالب مشترک همه‌ی نقش‌ها: هدر (اعلان و منوی کاربر)، منوی کناری و محتوای صفحه */
export function AppLayout() {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const unread = useUnreadCount();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  const role = user.systemRole;
  const home = ROLE_HOME_PATH[role] ?? "/";
  const items = NAV_ITEMS[role] ?? [];
  const notificationsPath = NOTIFICATIONS_PATH[role];
  const profilePath = items.find((i) => i.ready && i.to.endsWith("/profile"))?.to;

  // با رفتن به صفحه‌ی دیگر منوها بسته شوند
  useEffect(() => {
    setMobileOpen(false);
    setUserMenuOpen(false);
  }, [pathname]);

  // بستن منوی کاربر با کلیک بیرون یا Escape
  useEffect(() => {
    if (!userMenuOpen) return;
    const onDown = (e) => {
      if (!userMenuRef.current?.contains(e.target)) setUserMenuOpen(false);
    };
    const onKey = (e) => {
      if (e.key === "Escape") setUserMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [userMenuOpen]);

  const initial = (user.fullName || user.username || "?").trim().charAt(0);

  return (
    <div className="min-h-screen bg-[#f4f6f9]">
      <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="منو"
              aria-expanded={mobileOpen}
              className="rounded-xl p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <Link
              to={home}
              className="flex items-center gap-2.5 whitespace-nowrap shrink-0 text-slate-900"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 p-1.5 shadow-sm shadow-brand-900/15">
                <img
                  src="/assets/aistudio/favicon14_48057444.png"
                  alt="لوگوی سامانه هماهنگی دفاع"
                  className="h-full w-full object-contain brightness-0 invert"
                />
              </span>
              <span className="text-base font-extrabold tracking-tight">
                سامانه هماهنگی دفاع
              </span>
            </Link>
          </div>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />
            {notificationsPath && (
              <Link
                to={notificationsPath}
                aria-label={unread > 0 ? `اعلان‌ها (${unread} خوانده‌نشده)` : "اعلان‌ها"}
                className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200/80 bg-white text-slate-600 hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700"
              >
                <Bell size={18} />
                {unread > 0 && (
                  <span
                    data-testid="unread-badge"
                    className="absolute -left-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white ring-2 ring-white"
                  >
                    {unread > 99 ? "99+" : unread}
                  </span>
                )}
              </Link>
            )}

            <div ref={userMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setUserMenuOpen((v) => !v)}
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
                className="flex items-center gap-2.5 rounded-xl border border-transparent p-1.5 hover:border-slate-200 hover:bg-slate-50"
              >
                <span
                  aria-hidden="true"
                  className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-900 text-sm font-bold text-white"
                >
                  {initial}
                </span>
                <div className="hidden text-right sm:block">
                  <p className="text-sm font-semibold leading-tight text-slate-800">
                    {user.fullName || user.username}
                  </p>
                  <p className="text-[11px] leading-tight text-slate-500">
                    {SYSTEM_ROLE_LABELS[role]}
                  </p>
                </div>
                <ChevronDown size={16} className="text-slate-400" />
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  className="absolute left-0 z-40 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-1.5 shadow-xl shadow-slate-900/8"
                >
                  <div className="mb-1 border-b border-slate-100 px-3 py-2 sm:hidden">
                    <p className="text-sm font-semibold text-slate-800">
                      {user.fullName || user.username}
                    </p>
                    <p className="text-xs text-slate-500">
                      {SYSTEM_ROLE_LABELS[role]}
                    </p>
                  </div>
                  {profilePath && (
                    <Link
                      role="menuitem"
                      to={profilePath}
                      className="block rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-800"
                    >
                      پروفایل کاربری
                    </Link>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={logout}
                    className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-rose-600 hover:bg-rose-50"
                  >
                    <LogOut size={16} />
                    خروج از حساب
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* منوی موبایل */}
        {mobileOpen && (
          <div className="border-t border-slate-200/80 bg-white p-3 md:hidden">
            <NavList home={home} items={items} />
          </div>
        )}
      </header>

      <div className="mx-auto flex max-w-[1440px]">
        <aside className="hidden w-64 shrink-0 border-l border-slate-200/80 bg-white md:block">
          <div className="sticky top-16 min-h-[calc(100vh-4rem)] p-4">
            <p className="mb-3 px-3 text-xs font-medium text-slate-400">
              پنل {SYSTEM_ROLE_LABELS[role]}
            </p>
            <NavList home={home} items={items} />
          </div>
        </aside>
        <main className="min-w-0 flex-1 p-5 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}