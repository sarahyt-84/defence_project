import { TEAM_ROLE_LABEL_EXTENDED } from "./constants.js";
import { dateOnlyToJalali, toJalaliFa } from "./jalali.js";
import { toDateOnly } from "./dates.js";

/** تبدیل امن مقدار تاریخ بدون ساعت (yyyy-MM-dd یا ISO) به شمسی با ارقام فارسی بدون جابه‌جایی منطقه زمانی */
export function formatDateOnlyFa(value) {
  if (!value || (typeof value !== "string" && typeof value !== "number")) return "—";
  const str = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) {
    return dateOnlyToJalali(str, { persianDigits: true }) || "—";
  }
  const out = toJalaliFa(str, "yyyy/MM/dd");
  return typeof out === "string" && out ? out : "—";
}

/** تبدیل امن ISO به تاریخ و ساعت شمسی با ارقام فارسی */
export function formatDateTimeFa(value) {
  if (!value || (typeof value !== "string" && typeof value !== "number")) return "—";
  const out = toJalaliFa(value, "yyyy/MM/dd HH:mm");
  return typeof out === "string" && out ? out : "—";
}

/** نمایش بازه تاریخ شمسی */
export function formatRangeFa(start, end) {
  const s = formatDateOnlyFa(start);
  const e = formatDateOnlyFa(end);
  if (s === "—" && e === "—") return "—";
  if (s === "—") return e;
  if (e === "—") return s;
  return `${s} تا ${e}`;
}

/** استخراج امن yyyy-MM-dd برای مقایسه و اعتبارسنجی */
export function extractDateOnly(value) {
  if (!value) return "";
  const str = String(value).trim();
  if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;
  const isoPrefix = /^(\d{4}-\d{2}-\d{2})T/.exec(str);
  if (isoPrefix) return isoPrefix[1];
  return toDateOnly(str) || "";
}

/** ترجمه یک نقش تیم علمی به فارسی */
export function formatTeamRole(role) {
  if (!role) return "";
  if (typeof role === "string") return TEAM_ROLE_LABEL_EXTENDED[role] || role;
  if (role.label) return role.label;
  const code = role.role || role.name || "";
  return TEAM_ROLE_LABEL_EXTENDED[code] || code;
}

/** نمایش لیست نقش‌های یک استاد در پایان‌نامه */
export function formatTeamRoles(roles) {
  if (Array.isArray(roles)) {
    return roles.map(formatTeamRole).filter(Boolean).join("، ") || "—";
  }
  return formatTeamRole(roles) || "—";
}
