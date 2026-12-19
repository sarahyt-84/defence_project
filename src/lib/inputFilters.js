import { normalizeDigits } from "./digits";

// حروف مجاز نام: الف تا ی (فارسی)، به‌علاوه‌ی فاصله و نیم‌فاصله
const NAME_DISALLOWED =
  /[^\u0621-\u063A\u0641-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC\u200C ]/g;

const onlyDigits = (max) => (v) =>
  normalizeDigits(v).replace(/\D/g, "").slice(0, max);

function filterName(v) {
  return String(v ?? "")
    .replace(/ي/g, "ی")
    .replace(/ك/g, "ک")
    .replace(NAME_DISALLOWED, "")
    .replace(/^[\s\u200C]+/, "")
    .replace(/ {2,}/g, " ")
    .slice(0, 30);
}

// حروف مجاز نام دانشگاه: فارسی، انگلیسی، عدد، فاصله، نیم‌فاصله و - ( ) . ،
const UNIVERSITY_DISALLOWED = /[^\u0621-\u063A\u0641-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC\u200C\u060CA-Za-z0-9 ().,-]/g;
const HINT_NAME = "فقط حروف فارسی مجاز است.";
const HINT_DIGITS = "فقط عدد مجاز است.";

/**
 * قوانین ورودی هر فیلد (بر اساس name).
 * filter: کاراکترهای غیرمجاز هنگام تایپ یا paste حذف می‌شوند.
 * hint: پیام کوتاهی که وقتی کاراکتر غیرمجاز حذف شد چند ثانیه نمایش داده می‌شود.
 * بقیه‌ی کلیدها مستقیم به <input> داده می‌شوند (maxLength، inputMode، ...).
 */
export const INPUT_RULES = {
  firstName: { maxLength: 30, filter: filterName, hint: HINT_NAME },
  lastName: { maxLength: 30, filter: filterName, hint: HINT_NAME },
  nationalCode: {
    maxLength: 10,
    inputMode: "numeric",
    filter: onlyDigits(10),
    hint: HINT_DIGITS,
  },
  studentCode: {
    maxLength: 15,
    inputMode: "numeric",
    filter: onlyDigits(15),
    hint: HINT_DIGITS,
  },
  entryYear: {
    maxLength: 4,
    inputMode: "numeric",
    filter: onlyDigits(4),
    hint: HINT_DIGITS,
  },
  phone: {
    maxLength: 11,
    inputMode: "tel",
    filter: onlyDigits(11),
    hint: HINT_DIGITS,
  },
  email: {
    maxLength: 254,
    inputMode: "email",
    filter: (v) => normalizeDigits(v).replace(/\s/g, ""),
  },
  username: {
    maxLength: 20,
    autoComplete: "username",
    filter: (v) =>
      String(v ?? "")
        .replace(/[^A-Za-z0-9_.]/g, "")
        .slice(0, 20),
    hint: "فقط حروف انگلیسی، عدد، _ و . مجاز است.",
  },
  universityName: {
    maxLength: 100,
    filter: (v) =>
      normalizeDigits(String(v ?? ""))
        .replace(UNIVERSITY_DISALLOWED, "")
        .replace(/^\s+/, "")
        .replace(/\s{2,}/g, " ")
        .slice(0, 100),
    hint: "فقط حروف، عدد و علامت‌های - ( ) . ، مجاز است.",
  },
  password: { maxLength: 64, autoComplete: "new-password" },
  confirmPassword: { maxLength: 64, autoComplete: "new-password" },
  department: {
    maxLength: 60,
    filter: (v) =>
      String(v ?? "")
        .replace(/^\s+/, "")
        .replace(/\s{2,}/g, " "),
  },
};

/** پاک‌سازی نهایی مقادیر فرم ثبت‌نام قبل از اعتبارسنجی و ارسال */
export function normalizeRegisterForm(form) {
  const out = { ...form };
  for (const [name, rule] of Object.entries(INPUT_RULES)) {
    if (rule.filter && typeof out[name] === "string")
      out[name] = rule.filter(out[name]);
  }
  for (const k of ["firstName", "lastName", "department"]) {
    if (typeof out[k] === "string")
      out[k] = out[k].replace(/^[\s\u200C]+|[\s\u200C]+$/g, "");
  }
  if (typeof out.email === "string") out.email = out.email.trim().toLowerCase();
  return out;
}
