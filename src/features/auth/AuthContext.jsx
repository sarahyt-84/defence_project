import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { auth } from "../../services/api.js";
import {
  clearToken,
  getToken,
  UNAUTHORIZED_EVENT,
} from "../../services/http.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // اگر توکنی نداریم، لازم نیست منتظر سرور بمانیم
  const [loading, setLoading] = useState(() => Boolean(getToken()));

  // بازیابی نشست هنگام باز شدن برنامه
  useEffect(() => {
    let cancelled = false;
    if (!getToken()) {
      Promise.resolve().then(() => {
        if (!cancelled) setLoading(false);
      });
      return () => {
        cancelled = true;
      };
    }
    auth
      .me()
      .then((u) => {
        if (!cancelled) setUser(u);
      })
      .catch((err) => {
        // فقط وقتی سرور توکن را نامعتبر می‌داند پاکش کن؛
        // اگر سرور در دسترس نبود، نشست حفظ می‌شود و دفعه‌ی بعد دوباره تلاش می‌شود
        if (err.status === 401) clearToken();
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // انقضای توکن در میانه‌ی کار (http.js توکن را پاک کرده و این رویداد را پخش می‌کند)
  useEffect(() => {
    const onUnauthorized = () => {
      setUser(null);
      setLoading(false);
    };
    window.addEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
    return () => window.removeEventListener(UNAUTHORIZED_EVENT, onUnauthorized);
  }, []);

  const login = useCallback(async (credentials) => {
    // توکن را خودِ auth.login ذخیره می‌کند
    const { user: loggedInUser } = await auth.login(credentials);
    setUser(loggedInUser);
    return loggedInUser;
  }, []);

  const logout = useCallback(async () => {
    try {
      await auth.logout();
    } catch {
      // حتی اگر سرور در دسترس نبود، خروج محلی انجام می‌شود
    } finally {
      clearToken();
      setUser(null);
    }
  }, []);

  // بعد از ویرایش پروفایل، نام نمایش‌داده‌شده در هدر هم به‌روز می‌شود
  const refreshUser = useCallback(async () => {
    try {
      setUser(await auth.me());
    } catch {
      // اگر نشد، همان اطلاعات قبلی تا بارگذاری بعدی می‌ماند
    }
  }, []);

  const value = useMemo(
    () => ({ user, loading, login, logout, refreshUser }),
    [user, loading, login, logout, refreshUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}