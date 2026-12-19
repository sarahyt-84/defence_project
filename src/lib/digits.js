const FA = "۰۱۲۳۴۵۶۷۸۹";
const AR = "٠١٢٣٤٥٦٧٨٩";

/** تبدیل اعداد فارسی و عربی به انگلیسی (قبل از هر اعتبارسنجی یا ارسال به API) */
export function normalizeDigits(value = "") {
  return String(value ?? "")
    .replace(/[۰-۹]/g, (d) => FA.indexOf(d))
    .replace(/[٠-٩]/g, (d) => AR.indexOf(d));
}

/** تبدیل اعداد انگلیسی به فارسی (فقط برای نمایش) */
export function toPersianDigits(value = "") {
  return String(value ?? "").replace(/\d/g, (d) => FA[d]);
}

/** یکسان‌سازی «ي» و «ك» عربی با «ی» و «ک» فارسی و حذف فاصله‌های اضافه */
export function normalizePersianText(value = "") {
  return String(value ?? "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/\s+/g, " ")
    .trim();
}
