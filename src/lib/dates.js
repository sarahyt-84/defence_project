// توابع تاریخ میلادی بدون وابستگی به کتابخانه.
// «تاریخ‌های بدون ساعت» (مثل بازه‌ی پیشنهادی دانشجو) به‌صورت رشته‌ی yyyy-MM-dd
// نگه داشته می‌شوند تا اختلاف منطقه‌ی زمانی روز را جابه‌جا نکند.

const pad = (n) => String(n).padStart(2, "0");

/** Date → "yyyy-MM-dd" بر اساس زمان محلی */
export function toDateOnly(value) {
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export const todayDateOnly = () => toDateOnly(new Date());

/** "yyyy-MM-dd" → Date محلی (نیمه‌شب)؛ برای مقدار نامعتبر null */
export function dateOnlyToDate(str) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || ""));
  if (!m) return null;
  const [y, mo, da] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(y, mo - 1, da);
  if (d.getFullYear() !== y || d.getMonth() !== mo - 1 || d.getDate() !== da)
    return null;
  return d;
}

export const isValidDateOnly = (str) => dateOnlyToDate(str) !== null;
