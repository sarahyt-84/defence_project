import { useEffect, useState } from "react";
import { notifications } from "../services/api.js";

/** تعداد اعلان‌های خوانده‌نشده؛ هنگام باز شدن و بازگشت به تب دوباره خوانده می‌شود */
export function useUnreadCount() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const load = () =>
      notifications
        .unreadCount()
        .then((data) => {
          if (!cancelled) setCount(Number(data?.count) || 0);
        })
        .catch(() => {}); // اگر سرویس اعلان هنوز آماده نبود، شمارنده نمایش داده نمی‌شود

    load();
    const onVisible = () => {
      if (document.visibilityState === "visible") load();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return count;
}