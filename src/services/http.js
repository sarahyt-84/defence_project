const DEFAULT_API_URL = "https://consolidated-both-ultram-clone.trycloudflare.com";
const BASE_URL =
  import.meta.env.VITE_API_URL || (import.meta.env.DEV ? "/api" : DEFAULT_API_URL);
console.log("🔗 Connected to API:", import.meta.env.DEV && BASE_URL === "/api" ? `/api -> ${DEFAULT_API_URL}` : BASE_URL);
const TOKEN_KEY = "auth_token";

/** وقتی سرور 401 بدهد (نشست منقضی) و کاربر وارد شده بود، این رویداد پخش می‌شود */
export const UNAUTHORIZED_EVENT = "auth:unauthorized";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

// پیام پیش‌فرض فارسی برای وقتی که سرور message نفرستاده باشد
const STATUS_MESSAGES = {
  400: "اطلاعات ارسالی معتبر نیست.",
  401: "احراز هویت انجام نشد.",
  403: "شما به این بخش دسترسی ندارید.",
  404: "مورد موردنظر پیدا نشد.",
  409: "این اطلاعات قبلاً ثبت شده است.",
  500: "خطای داخلی سرور. لطفاً بعداً تلاش کنید.",
};
const DEFAULT_MESSAGE = "خطایی رخ داد. لطفاً دوباره تلاش کنید.";

/**
 * خطاهای فیلد را به شکل { firstName: "پیام" } درمی‌آورد.
 * ساختار پیش‌فرض ASP.NET (کلید PascalCase و مقدار آرایه) هم پشتیبانی می‌شود:
 *   { FirstName: ["پیام ۱", "پیام ۲"] }  →  { firstName: "پیام ۱" }
 */
function normalizeErrors(raw) {
  const out = {};
  if (!raw || typeof raw !== "object") return out;
  for (const [key, value] of Object.entries(raw)) {
    const message = Array.isArray(value) ? value[0] : value;
    if (!message) continue;
    out[key.charAt(0).toLowerCase() + key.slice(1)] = String(message);
  }
  return out;
}

const REQUEST_TIMEOUT_MS = 60000;

export async function request(path, { method = "GET", body, timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
  const headers = isFormData ? {} : { "Content-Type": "application/json" };
  const token = getToken();
  const isLoginRequest = path === "/auth/login";
  if (token && !isLoginRequest) {
    headers.Authorization = `Bearer ${token}`;
  }

  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  let response;
  try {
    response = await fetch(`${BASE_URL}${path}`, {
      method,
      headers,
      signal: controller?.signal,
      body:
        body === undefined
          ? undefined
          : isFormData
          ? body
          : JSON.stringify(body),
    });
  } catch (err) {
    if (err?.name === "AbortError") {
      throw new Error("پاسخ سرور بیش از حد طول کشید. لطفاً دوباره تلاش کنید.", { cause: err });
    }
    throw new Error("ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید.", { cause: err });
  } finally {
    if (timer) clearTimeout(timer);
  }

  let data = null;
  try {
    data = await response.json();
  } catch {
    data = null;
  }

  if (!response.ok) {
    // نشست منقضی‌شده: فقط وقتی توکن داشتیم (نه خطای رمز اشتباه در صفحه ورود)
    if (response.status === 401 && token && !isLoginRequest) {
      clearToken();
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    const error = new Error(
      data?.message || STATUS_MESSAGES[response.status] || DEFAULT_MESSAGE
    );
    error.status = response.status;
    error.errors = normalizeErrors(data?.errors);
    throw error;
  }

  return data;
}
