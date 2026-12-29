const RAW_ENV_URL = (import.meta.env.VITE_API_URL || "")
  .trim()
  .replace(/\/+$/, "")
  .replace(/\/api$/i, "");

// در محیط توسعه به‌دلیل محدودیت احتمالی CORS، درخواست‌ها از پروکسی /api (با هدف VITE_API_URL) عبور می‌کنند
export const BASE_URL = import.meta.env.DEV ? "/api" : RAW_ENV_URL;

function buildUrl(path) {
  if (!BASE_URL) {
    throw new Error("متغیر VITE_API_URL در فایل .env تنظیم نشده است.");
  }
  const cleanPath = String(path || "").startsWith("/") ? path : `/${path}`;
  return `${BASE_URL}${cleanPath}`;
}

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
  410: "این لینک منقضی یا قبلاً استفاده شده است.",
  429: "تعداد درخواست‌ها بیش از حد مجاز است. لطفاً کمی بعد دوباره تلاش کنید.",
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
    response = await fetch(buildUrl(path), {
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

/** دانلود فایل محافظت‌شده با هدر Authorization (مثل صورت‌جلسه PDF) */
export async function downloadFile(pathOrUrl, { fallbackName = "minutes.pdf", timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  const token = getToken();
  const headers = token ? { Authorization: `Bearer ${token}` } : {};

  let url = String(pathOrUrl || "").trim();
  if (!/^https?:\/\//i.test(url)) {
    const cleanPath = url.startsWith("/") ? url : `/${url}`;
    // جلوگیری از تکرار پیشوند /api وقتی fileUrl خودش با /api شروع شود
    const relative =
      BASE_URL === "/api" && /^\/api(\/|$)/i.test(cleanPath)
        ? cleanPath
        : buildUrl(cleanPath);
    url = relative;
  }

  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;

  let response;
  try {
    response = await fetch(url, {
      method: "GET",
      headers,
      signal: controller?.signal,
    });
  } catch (err) {
    if (err?.name === "AbortError") {
      throw new Error("پاسخ سرور بیش از حد طول کشید. لطفاً دوباره تلاش کنید.", { cause: err });
    }
    throw new Error("ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید.", { cause: err });
  } finally {
    if (timer) clearTimeout(timer);
  }

  if (!response.ok) {
    let message = "";
    try {
      const data = await response.json();
      message = data?.message || "";
    } catch {
      message = "";
    }
    if (response.status === 401 && token) {
      clearToken();
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }
    const error = new Error(
      message || STATUS_MESSAGES[response.status] || DEFAULT_MESSAGE
    );
    error.status = response.status;
    throw error;
  }

  const blob = await response.blob();
  const disposition = response.headers.get("content-disposition") || "";
  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(disposition);
  const plainMatch = /filename="?([^";]+)"?/i.exec(disposition);
  const filename = utf8Match
    ? decodeURIComponent(utf8Match[1])
    : plainMatch
    ? plainMatch[1]
    : fallbackName;

  const objectUrl = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = objectUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
  return { blob, filename };
}
