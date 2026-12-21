import { ThemeProvider } from "./ThemeContext.jsx";
import { ToastProvider } from "../components/layout/ToastProvider.jsx";
import { AuthProvider } from "../features/auth/AuthContext.jsx";

export function Providers({ children }) {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>{children}</AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
