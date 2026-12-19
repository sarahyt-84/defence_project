import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../../features/auth/AuthContext.jsx";
import { Loading } from "../ui/Loading.jsx"; // اگر فایل Loading را در ui داری

export function ProtectedRoute({ allowedRoles, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  // ۱. اگر در حال بررسی توکن است
  if (loading) return <Loading />;

  // ۲. اگر کاربر لاگین نکرده است
  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  // ۳. اگر نقش کاربر در لیست نقش‌های مجاز نیست
  if (allowedRoles && !allowedRoles.includes(user.systemRole)) {
    return <Navigate to="/unauthorized" replace />;
  }

  // ۴. اگر همه چیز اوکی بود
  return children;
}
