import { createBrowserRouter, Navigate } from "react-router-dom";
import { LoginPage } from "../features/auth/pages/LoginPage.jsx";
import { RegisterStudentPage } from "../features/auth/pages/RegisterStudentPage.jsx";
import { RegisterProfessorPage } from "../features/auth/pages/RegisterProfessorPage.jsx";
import { RegisterInvitedProfessorPage } from "../features/auth/pages/RegisterInvitedProfessorPage.jsx";
import { ForgotPasswordPage } from "../features/auth/pages/ForgotPasswordPage.jsx";
import { ResetPasswordPage } from "../features/auth/pages/ResetPasswordPage.jsx";
import { DashboardPage } from "../features/dashboard/pages/DashboardPage.jsx";
import { StudentProfilePage } from "../features/student/pages/StudentProfilePage.jsx";
import { ProfessorProfilePage } from "../features/professor/pages/ProfessorProfilePage.jsx";
import { ProfessorNotificationsPage } from "../features/professor/pages/ProfessorNotificationsPage.jsx";
import { RelatedThesesPage } from "../features/professor/pages/RelatedThesesPage.jsx";
import { ProfessorCalendarPage } from "../features/professor/pages/ProfessorCalendarPage.jsx";
import { ProfessorVerificationPage } from "../features/expert/pages/ProfessorVerificationPage.jsx";
import { ExpertDefensesPage } from "../features/expert/pages/ExpertDefensesPage.jsx";
import { ExpertInvitationsPage } from "../features/expert/pages/ExpertInvitationsPage.jsx";
import { UnauthorizedPage } from "../features/auth/pages/UnauthorizedPage.jsx";
import { useAuth } from "../features/auth/AuthContext.jsx";
import { AppLayout } from "../components/layout/AppLayout.jsx";
import { ProtectedRoute } from "../components/layout/ProtectedRoute.jsx";
import { ComingSoon } from "../components/ui/ComingSoon.jsx";
import { Loading } from "../components/ui/Loading.jsx";
import { ROLE_HOME_PATH, SYSTEM_ROLES } from "../lib/constants.js";
import { UniversitiesPage } from "../features/expert/pages/UniversitiesPage.jsx";
import { NewDefensePage } from "../features/student/pages/NewDefensePage.jsx";
import { MyRequestsPage } from "../features/student/pages/MyRequestsPage.jsx";
import { DefenseRequestDetailPage } from "../features/student/pages/DefenseRequestDetailPage.jsx";
import { EditDefensePage } from "../features/student/pages/EditDefensePage.jsx";
import { StudentNotificationsPage } from "../features/student/pages/StudentNotificationsPage.jsx";
import { MyDefensesPage } from "../features/student/pages/MyDefensesPage.jsx";
import { ExpertRequestsPage } from "../features/expert/pages/ExpertRequestsPage.jsx";
import { AdminUsersPage } from "../features/admin/pages/AdminUsersPage.jsx";
import { AdminMonitoringPage } from "../features/admin/pages/AdminMonitoringPage.jsx";

function SmartRedirect() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={ROLE_HOME_PATH[user.systemRole] || "/"} replace />;
}

/**
 * مسیرهای هر نقش داخل قالب مشترک (AppLayout) و محافظت‌شده با نقش.
 * صفحه‌های ساخته‌نشده‌ی همان نقش (مسیر *) «به‌زودی» نشان می‌دهند.
 * هر وقت صفحه‌ای ساخته شد، قبل از مسیر * به children اضافه‌اش کن.
 */
const roleRoutes = (path, role, pages = []) => ({
  path,
  element: (
    <ProtectedRoute allowedRoles={[role]}>
      <AppLayout />
    </ProtectedRoute>
  ),
  children: [
    { index: true, element: <DashboardPage /> },
    ...pages,
    { path: "*", element: <ComingSoon /> },
  ],
});

const Message = ({ children, className = "" }) => (
  <div className={`p-10 text-center text-xl ${className}`}>{children}</div>
);

export const router = createBrowserRouter([
  { path: "/", element: <SmartRedirect /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/register/student", element: <RegisterStudentPage /> },
  { path: "/register/professor", element: <RegisterProfessorPage /> },
  { path: "/register/invited/:token", element: <RegisterInvitedProfessorPage /> },
  { path: "/forgot-password", element: <ForgotPasswordPage /> },
  { path: "/reset-password", element: <ResetPasswordPage /> },

  roleRoutes("/student", SYSTEM_ROLES.STUDENT, [
    { path: "profile", element: <StudentProfilePage /> },
    { path: "new-defense", element: <NewDefensePage /> },
    { path: "defenses", element: <MyDefensesPage /> },
    { path: "requests", element: <MyRequestsPage /> },
    { path: "requests/:id", element: <DefenseRequestDetailPage /> },
    { path: "requests/:id/edit", element: <EditDefensePage /> },
    { path: "notifications", element: <StudentNotificationsPage /> },
  ]),
  roleRoutes("/professor", SYSTEM_ROLES.PROFESSOR, [
    { path: "profile", element: <ProfessorProfilePage /> },
    { path: "theses", element: <RelatedThesesPage /> },
    { path: "calendar", element: <ProfessorCalendarPage /> },
    { path: "notifications", element: <ProfessorNotificationsPage /> },
  ]),
  roleRoutes("/expert", SYSTEM_ROLES.EXPERT, [
    { path: "verification", element: <ProfessorVerificationPage /> },
    { path: "requests", element: <ExpertRequestsPage /> },
    { path: "defenses", element: <ExpertDefensesPage /> },
    { path: "invitations", element: <ExpertInvitationsPage /> },
    { path: "universities", element: <UniversitiesPage /> },
  ]),
  roleRoutes("/admin", SYSTEM_ROLES.ADMIN, [
    { path: "users", element: <AdminUsersPage /> },
    { path: "monitoring", element: <AdminMonitoringPage /> },
  ]),

  { path: "/unauthorized", element: <UnauthorizedPage /> },
  {
    path: "*",
    element: (
      <Message className="text-slate-600">صفحه موردنظر پیدا نشد.</Message>
    ),
  },
]);