import { ToastProvider } from "../components/layout/ToastProvider.jsx";
import { AuthProvider } from "../features/auth/AuthContext.jsx";

export function Providers({ children }) {
  return (
    <ToastProvider>
      <AuthProvider>{children}</AuthProvider>
    </ToastProvider>
  );
}
