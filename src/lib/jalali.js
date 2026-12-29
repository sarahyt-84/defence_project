import { format, parse, isValid } from "date-fns-jalali";
import { normalizeDigits, toPersianDigits } from "./digits";
import { toDateOnly, dateOnlyToDate } from "./dates";

const IRAN_OFFSET_MINUTES = 210; // UTC+03:30 (ایران ساعت تابستانی ندارد)
const pad = (n) => String(n).padStart(2, "0");

function toValidDate(value) {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  return isValid(d) ? d : null;
}

/** تبدیل Date به یک Date معادل که فیلدهای محلی آن دقیقاً برابر ساعت ایران (UTC+03:30) است */
export function toIranDisplayDate(value) {
  const d = toValidDate(value);
  if (!d) return null;
  const shiftMs = (IRAN_OFFSET_MINUTES + d.getTimezoneOffset()) * 60000;
  return new Date(d.getTime() + shiftMs);
}

/** استخراج yyyy-MM-dd بر اساس تاریخ ایران (UTC+03:30) */
export function toIranDateOnly(value) {
  const d = toValidDate(value);
  if (!d) return null;
  const iran = new Date(d.getTime() + IRAN_OFFSET_MINUTES * 60000);
  return `${iran.getUTCFullYear()}-${pad(iran.getUTCMonth() + 1)}-${pad(iran.getUTCDate())}`;
}

/** تبدیل تاریخ میلادی (yyyy-MM-dd) و ساعت وقت ایران (HH:mm) به ISO UTC با پسوند Z */
export function iranDateTimeToUtcIso(dateOnlyStr, timeStr) {
  const datePart = normalizeDigits(dateOnlyStr || "").trim();
  const timePart = normalizeDigits(timeStr || "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(datePart) || !/^\d{2}:\d{2}(:\d{2})?$/.test(timePart)) {
    return null;
  }
  const hhmmss = timePart.length === 5 ? `${timePart}:00` : timePart;
  const d = new Date(`${datePart}T${hhmmss}+03:30`);
  return isValid(d) ? d.toISOString() : null;
}

/** ISO یا Date ← نمایش شمسی به وقت ایران (ارقام انگلیسی؛ مناسب مقدار ورودی فرم‌ها) */
export function toJalali(value, pattern = "yyyy/MM/dd") {
  const d = toIranDisplayDate(value);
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

/** تاریخ شمسی + ساعت ("HH:mm") به وقت ایران ← ISO UTC با Z؛ برای زمان‌های آزاد استاد */
export function jalaliDateTimeToIso(dateStr, timeStr) {
  const dateOnly = jalaliToDateOnly(dateStr);
  if (!dateOnly) return null;
  return iranDateTimeToUtcIso(dateOnly, timeStr);
}

/** سال شمسی جاری به وقت ایران */
export const currentJalaliYear = () => Number(toJalali(new Date(), "yyyy"));

/** فهرست سال‌های ورود از جدید به قدیم */
export function entryYearOptions(count = 12) {
  const y = currentJalaliYear();
  return Array.from({ length: count + 1 }, (_, i) => y - i);
}
