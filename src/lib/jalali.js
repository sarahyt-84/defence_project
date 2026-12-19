import { format, parse, isValid } from "date-fns-jalali";
import { normalizeDigits, toPersianDigits } from "./digits";
import { toDateOnly, dateOnlyToDate } from "./dates";

function toValidDate(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return isValid(d) ? d : null;
}

/** ISO یا Date ← نمایش شمسی (ارقام انگلیسی؛ مناسب مقدار ورودی فرم‌ها) */
export function toJalali(value, pattern = "yyyy/MM/dd") {
  const d = toValidDate(value);
  return d ? format(d, pattern) : "";
}

export const toJalaliDateTime = (value) => toJalali(value, "yyyy/MM/dd HH:mm");

/** همان نمایش با ارقام فارسی (برای متن‌های صفحه) */
export const toJalaliFa = (value, pattern) =>
  toPersianDigits(toJalali(value, pattern));
export const toJalaliDateTimeFa = (value) =>
  toPersianDigits(toJalaliDateTime(value));

/** "yyyy-MM-dd" (تاریخ بدون ساعت) ← نمایش شمسی */
export function dateOnlyToJalali(str, { persianDigits = false } = {}) {
  const d = dateOnlyToDate(str);
  if (!d) return "";
  const out = format(d, "yyyy/MM/dd");
  return persianDigits ? toPersianDigits(out) : out;
}

/** نمایش بازه‌ی تاریخ؛ مثال: ۱۴۰۵/۰۸/۱۰ تا ۱۴۰۵/۰۸/۲۰ */
export function formatJalaliRange(startDateOnly, endDateOnly) {
  const a = dateOnlyToJalali(startDateOnly, { persianDigits: true });
  const b = dateOnlyToJalali(endDateOnly, { persianDigits: true });
  return a && b ? `${a} تا ${b}` : "";
}

function parseJalali(str, pattern) {
  if (!str) return null;
  const d = parse(normalizeDigits(str).trim(), pattern, new Date());
  return isValid(d) ? d : null;
}

/**
 * رشته‌ی شمسی (yyyy/MM/dd) ← "yyyy-MM-dd".
 * برای مقدارهای فقط‌تاریخ (مثل بازه‌ی پیشنهادی) از این استفاده شود، نه jalaliToIso.
 */
export function jalaliToDateOnly(str) {
  const d = parseJalali(str, "yyyy/MM/dd");
  return d ? toDateOnly(d) : null;
}

/** رشته‌ی شمسی ← ISO با ساعت ۱۲ ظهر محلی (تا تبدیل به UTC روز را عقب نیندازد) */
export function jalaliToIso(str) {
  const d = parseJalali(str, "yyyy/MM/dd");
  if (!d) return null;
  d.setHours(12, 0, 0, 0);
  return d.toISOString();
}

/** تاریخ شمسی + ساعت ("HH:mm") ← ISO؛ برای زمان‌های آزاد استاد */
export function jalaliDateTimeToIso(dateStr, timeStr) {
  const d = parseJalali(
    `${normalizeDigits(dateStr).trim()} ${normalizeDigits(timeStr).trim()}`,
    "yyyy/MM/dd HH:mm"
  );
  return d ? d.toISOString() : null;
}

/** سال شمسی جاری (جایگزین عدد ثابت ۱۴۰۴ در کد قدیمی) */
export const currentJalaliYear = () => Number(format(new Date(), "yyyy"));

/** فهرست سال‌های ورود از جدید به قدیم */
export function entryYearOptions(count = 12) {
  const y = currentJalaliYear();
  return Array.from({ length: count + 1 }, (_, i) => y - i);
}
