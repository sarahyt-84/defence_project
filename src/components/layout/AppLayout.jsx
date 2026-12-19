import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation } from "react-router-dom";
import { Bell, ChevronDown, LayoutDashboard, LogOut, Menu, X } from "lucide-react";
import { useAuth } from "../../features/auth/AuthContext.jsx";
import { useUnreadCount } from "../../hooks/useUnreadCount.js";
import { NAV_ITEMS, NOTIFICATIONS_PATH } from "./navigation.js";
import { ROLE_HOME_PATH, SYSTEM_ROLE_LABELS } from "../../lib/constants.js";

const LINK_BASE = "flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition";
const linkClass = ({ isActive }) =>
  `${LINK_BASE} ${
    isActive ? "bg-brand-600 font-semibold text-white" : "text-slate-700 hover:bg-slate-100"
  }`;

function NavList({ home, items }) {
  return (
    <nav aria-label="منوی اصلی" className="flex flex-col gap-1">
      <NavLink to={home} end className={linkClass}>
        <LayoutDashboard size={18} />
        داشبورد
      </NavLink>
      {items.map((item) =>
        item.ready ? (
          <NavLink key={item.to} to={item.to} className={linkClass}>
            <item.icon size={18} />
            {item.label}
          </NavLink>
        ) : (
          <span
            key={item.to}
            aria-disabled="true"
            className={`${LINK_BASE} cursor-not-allowed text-slate-400`}
          >
            <item.icon size={18} />
            {item.label}
            <span className="ms-auto rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-500">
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
    <div className="min-h-screen bg-slate-50">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="flex h-14 items-center justify-between px-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label="منو"
              aria-expanded={mobileOpen}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
            >
              {mobileOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <Link to={home} className="text-base font-extrabold text-slate-800">
              سامانه هماهنگی دفاع
            </Link>
          </div>

          <div className="flex items-center gap-2">
            {notificationsPath && (
              <Link
                to={notificationsPath}
                aria-label={unread > 0 ? `اعلان‌ها (${unread} خوانده‌نشده)` : "اعلان‌ها"}
                className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100"
              >
                <Bell size={20} />
                {unread > 0 && (
                  <span
                    data-testid="unread-badge"
                    className="absolute -left-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white"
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
                className="flex items-center gap-2 rounded-lg p-1.5 hover:bg-slate-100"
              >
                <span
                  aria-hidden="true"
                  className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-sm font-bold text-white"
                >
                  {initial}
                </span>
                <span className="hidden text-sm font-medium text-slate-700 sm:block">
                  {user.fullName || user.username}
                </span>
                <ChevronDown size={16} className="text-slate-400" />
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  className="absolute left-0 z-40 mt-2 w-52 rounded-xl border border-slate-200 bg-white p-1 shadow-lg"
                >
                  <p className="px-3 py-2 text-xs text-slate-400">
                    {SYSTEM_ROLE_LABELS[role]}
                  </p>
                  {profilePath && (
                    <Link
                      role="menuitem"
                      to={profilePath}
                      className="block rounded-lg px-3 py-2 text-sm text-slate-700 hover:bg-slate-100"
                    >
                      پروفایل
                    </Link>
                  )}
                  <button
                    type="button"
                    role="menuitem"
                    onClick={logout}
                    className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-red-600 hover:bg-red-50"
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
          <div className="border-t border-slate-100 p-3 md:hidden">
            <NavList home={home} items={items} />
          </div>
        )}
      </header>

      <div className="mx-auto flex max-w-7xl">
        <aside className="hidden w-60 shrink-0 p-4 md:block">
          <div className="sticky top-20">
            <NavList home={home} items={items} />
          </div>
        </aside>
        <main className="min-w-0 flex-1 p-4 md:p-6">
          <Outlet />
        </main>
      </div>
    </div>
  );
}