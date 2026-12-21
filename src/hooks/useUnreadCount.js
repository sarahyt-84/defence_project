import { useEffect, useState } from "react";
import { notifications } from "../services/api.js";
import { NOTIFICATIONS_UPDATED_EVENT } from "../lib/constants.js";

/** اعلان به هدر برای بازخوانی شمارنده‌ی پیام‌های خوانده‌نشده */
export function notifyUnreadChanged() {
  window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
}

/** تعداد اعلان‌های خوانده‌نشده؛ هنگام باز شدن، بازگشت به تب و پس از خوانده شدن به‌روز می‌شود */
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
    const onUpdated = () => load();
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, onUpdated);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, onUpdated);
    };
  }, []);

  return count;
}