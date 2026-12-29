import { normalizeDigits, normalizePersianText } from "./digits";
import { todayDateOnly, isValidDateOnly } from "./dates";
import { currentJalaliYear, toIranDateOnly } from "./jalali";
import {
  TEAM_ROLES,
  DEGREE_LEVELS,
  ACADEMIC_RANKS,
  THESIS_CODE_LENGTH,
  REQUIRE_UNIVERSITY_EMAIL,
  UNIVERSITY_EMAIL_SUFFIXES,
  RULE_ADVISOR_CANNOT_BE_EXAMINER,
} from "./constants";

const clean = (v) => normalizePersianText(v);
const digits = (v) => normalizeDigits(v).trim();
const has = (v) => String(v ?? "").trim() !== "";

export const hasErrors = (errors) => Object.keys(errors).length > 0;
export const minLen = (v, n) => clean(v).length >= n;

// ───────────── پیام‌های استاندارد (یک پیام برای هر فیلد: چه خالی، چه نامعتبر) ─────────────
export const MSG = {
  name: "نام را با حروف فارسی وارد کنید.",
  nationalCode: "کدملی معتبر نیست.",
  phone: "شماره موبایل با فرمت 09123456789 وارد شود.",
  universityEmail: "ایمیل دانشگاهی وارد کنید (مثلاً name@university.ac.ir).",
  email: "ایمیل معتبر نیست.",
  username: "نام کاربری ۴ تا ۲۰ کاراکتر، با حرف انگلیسی شروع شود (حروف، عدد، _ و .).",
  password: "رمز عبور حداقل ۸ کاراکتر و شامل حرف و عدد باشد.",
  confirmPassword: "تکرار رمز مطابقت ندارد.",
  studentCode: "کد دانشجویی معتبر نیست.",
  entryYear: "سال ورود معتبر نیست.",
  academicRank: "مرتبه علمی را انتخاب کنید.",
  department: "گروه آموزشی را وارد کنید.",
  university: "دانشگاه را انتخاب کنید.",
  field: "رشته را انتخاب کنید.",
  degreeLevel: "مقطع را انتخاب کنید.",
  orientation: "گرایش را انتخاب کنید.",
};

// ───────────── اعتبارسنج‌های پایه ─────────────

/** ایمیل استاندارد: name@domain.tld (بدون نقطه‌ی پشت‌سرهم و بدون فاصله) */
export const isEmail = (v) =>
  /^(?!.*\.\.)[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)+$/.test(
    (v || "").trim()
  );

/** ایمیل دانشگاهی: دامنه باید به .ac.ir یا .edu ختم شود */
export function isUniversityEmail(v) {
  if (!isEmail(v)) return false;
  const domain = v.trim().split("@")[1].toLowerCase();
  return UNIVERSITY_EMAIL_SUFFIXES.some((s) => domain.endsWith(s));
}

/** موبایل: با 09 شروع شود و دقیقاً ۱۱ رقم باشد */
export const isPhone = (v) => /^09\d{9}$/.test(digits(v));

/** نام و نام خانوادگی: ۲ تا ۳۰ کاراکتر؛ فقط حروف فارسی، فاصله و نیم‌فاصله (با حرف شروع و تمام شود) */
const L = "\\u0621-\\u063A\\u0641-\\u064A\\u067E\\u0686\\u0698\\u06A9\\u06AF\\u06CC";
const NAME_RE = new RegExp(`^[${L}](?:[${L}\\u200C ]*[${L}])?$`);
export function isPersianName(v) {
  const s = clean(v);
  return s.length >= 2 && s.length <= 30 && NAME_RE.test(s);
}

/** کدملی: ۱۰ رقم، رقم کنترل صحیح، و همه‌ی ارقام یکسان نباشد */
export function isNationalCode(v) {
  const s = digits(v);
  if (!/^\d{10}$/.test(s) || /^(\d)\1{9}$/.test(s)) return false;
  const sum = s
    .slice(0, 9)
    .split("")
    .reduce((acc, d, i) => acc + Number(d) * (10 - i), 0);
  const r = sum % 11;
  return r < 2 ? Number(s[9]) === r : Number(s[9]) === 11 - r;
}

/** کد دانشجویی: ۵ تا ۱۵ رقم */
export const isStudentCode = (v) => /^\d{5,15}$/.test(digits(v));

export const isThesisCode = (v) =>
  new RegExp(`^\\d{${THESIS_CODE_LENGTH}}$`).test(digits(v));

/** نام کاربری: ۴ تا ۲۰ کاراکتر، با حرف انگلیسی شروع شود؛ حروف، عدد، _ و . */
export const isUsername = (v) => /^[A-Za-z][A-Za-z0-9_.]{3,19}$/.test((v || "").trim());

/** رمز عبور: ۸ تا ۶۴ کاراکتر، حداقل یک حرف و یک عدد */
export const isStrongPassword = (v) =>
  typeof v === "string" &&
  v.length >= 8 &&
  v.length <= 64 &&
  /[A-Za-z]/.test(v) &&
  /\d/.test(v);

// ───────────── ورود و بازیابی رمز ─────────────
/** در ورود قوانین رمز لو داده نمی‌شود؛ فقط پر بودن چک می‌شود */
export function validateLogin({ username, password }) {
  const errors = {};
  if (!has(username)) errors.username = "نام کاربری را وارد کنید.";
  if (!password) errors.password = "رمز عبور را وارد کنید.";
  return errors;
}

export function validateForgotPassword({ email }) {
  const errors = {};
  if (!isEmail(email)) errors.email = MSG.email;
  return errors;
}

export function validateResetPassword({ password, confirmPassword }) {
  const errors = {};
  if (!isStrongPassword(password)) errors.password = MSG.password;
  if (!confirmPassword || password !== confirmPassword)
    errors.confirmPassword = MSG.confirmPassword;
  return errors;
}

// ───────────── ثبت‌نام ─────────────
function validateCommon(v, { requireUniversityEmail, requireNationalCode = true }) {
  const errors = {};

  if (!isPersianName(v.firstName)) errors.firstName = MSG.name;
  if (!isPersianName(v.lastName)) errors.lastName = MSG.name;

  if (requireNationalCode || has(v.nationalCode)) {
    if (!isNationalCode(v.nationalCode)) errors.nationalCode = MSG.nationalCode;
  }

  if (requireUniversityEmail) {
    if (!isUniversityEmail(v.email)) errors.email = MSG.universityEmail;
  } else if (!isEmail(v.email)) {
    errors.email = MSG.email;
  }

  if (!isPhone(v.phone)) errors.phone = MSG.phone;
  if (!isUsername(v.username)) errors.username = MSG.username;
  if (!isStrongPassword(v.password)) errors.password = MSG.password;
  if (!v.confirmPassword || v.password !== v.confirmPassword)
    errors.confirmPassword = MSG.confirmPassword;

  return errors;
}

export function validateStudentRegister(v) {
  const errors = validateCommon(v, { requireUniversityEmail: REQUIRE_UNIVERSITY_EMAIL });

  if (!isStudentCode(v.studentCode)) errors.studentCode = MSG.studentCode;

  // دانشگاه، رشته، گرایش و مقطع باید از لیست انتخاب شوند
  if (!v.universityId) errors.universityId = MSG.university;
  if (!v.fieldId) errors.fieldId = MSG.field;
  if (!v.orientationId) errors.orientationId = MSG.orientation;
  if (!Object.values(DEGREE_LEVELS).includes(v.degreeLevel)) errors.degreeLevel = MSG.degreeLevel;

  // سال ورود: عدد صحیح ۴ رقمی، از ۱۲ سال پیش تا سال شمسی جاری
  const year = digits(v.entryYear);
  const now = currentJalaliYear();
  if (!/^\d{4}$/.test(year) || Number(year) < now - 12 || Number(year) > now)
    errors.entryYear = MSG.entryYear;

  return errors;
}

/**
 * ثبت‌نام استاد.
 * invited=true (داور خارجی با لینک دعوت): گروه آموزشی و ایمیل دانشگاهی الزامی نیست،
 * ایمیل و دانشگاه/سازمان از دعوت پر می‌شوند و کدملی اختیاری است.
 */
export function validateProfessorRegister(v, { invited = false } = {}) {
  const errors = validateCommon(v, {
    requireUniversityEmail: REQUIRE_UNIVERSITY_EMAIL && !invited,
    requireNationalCode: !invited,
  });

  if (!Object.values(ACADEMIC_RANKS).includes(v.academicRank))
    errors.academicRank = MSG.academicRank;
  if (!v.orientationId) errors.orientationId = MSG.orientation;

  if (!invited) {
    const dept = clean(v.department);
    if (dept.length < 2 || dept.length > 60) errors.department = "گروه آموزشی باید ۲ تا ۶۰ کاراکتر باشد.";
    if (!v.universityId) errors.universityId = MSG.university;
  }

  return errors;
}

// ───────────── ثبت و اصلاح درخواست دفاع ─────────────
/**
 * ساختار هر ردیف تیم (یک ردیف به‌ازای هر نقش):
 *  - نقش‌های داخلی: { role, professorId }
 *  - داور خارجی:    { role, name, email, universityId | universityName }
 * خروجی: خطاهای فیلدها + teamGeneral (خطای کلی تیم) + teamRows[index] (خطای هر ردیف)
 */
export function validateDefenseRequest(v, { today = todayDateOnly() } = {}) {
  const errors = {};

  const title = clean(v.title);
  if (title.length < 5) errors.title = "عنوان پایان‌نامه حداقل ۵ کاراکتر باشد.";
  else if (title.length > 250) errors.title = "عنوان پایان‌نامه حداکثر ۲۵۰ کاراکتر باشد.";

  if (clean(v.abstract).length < 30) errors.abstract = "چکیده حداقل ۳۰ کاراکتر باشد.";
  if (!isThesisCode(v.thesisCode)) errors.thesisCode = `کد پایان‌نامه باید ${THESIS_CODE_LENGTH} رقم باشد.`;

  const keywords = (v.keywords || []).map(clean).filter(Boolean);
  if (keywords.length === 0) errors.keywords = "حداقل یک کلمه کلیدی وارد کنید.";
  else if (keywords.length > 10) errors.keywords = "حداکثر ۱۰ کلمه کلیدی مجاز است.";

  // بازه‌ی پیشنهادی (yyyy-MM-dd)؛ بازه‌ی یک‌روزه مجاز است
  const startOk = isValidDateOnly(v.rangeStart);
  const endOk = isValidDateOnly(v.rangeEnd);
  if (!startOk) errors.rangeStart = "تاریخ شروع را انتخاب کنید.";
  else if (v.rangeStart < today) errors.rangeStart = "تاریخ شروع نباید در گذشته باشد.";
  if (!endOk) errors.rangeEnd = "تاریخ پایان را انتخاب کنید.";
  else if (startOk && v.rangeEnd < v.rangeStart) errors.rangeEnd = "تاریخ پایان نباید قبل از شروع باشد.";

  const rows = v.team || [];
  if (rows.length === 0) {
    errors.teamGeneral = "حداقل یک عضو تیم علمی اضافه کنید.";
    return errors;
  }

  const rowErrors = {};
  const seenPair = new Set();
  const seenExternalEmail = new Set();
  const rolesByProfessor = {};
  rows.forEach((r) => {
    if (r.professorId) (rolesByProfessor[r.professorId] ||= new Set()).add(r.role);
  });

  rows.forEach((r, i) => {
    const e = {};
    if (!Object.values(TEAM_ROLES).includes(r.role)) {
      e.role = "نقش را انتخاب کنید.";
    } else if (r.role === TEAM_ROLES.EXTERNAL_EXAMINER) {
      if (!isPersianName(r.name)) e.name = "نام و نام خانوادگی داور خارجی را وارد کنید.";
      if (!isEmail(r.email)) e.email = "ایمیل معتبر نیست.";
      else {
        const k = r.email.trim().toLowerCase();
        if (seenExternalEmail.has(k)) e.email = "این ایمیل قبلاً اضافه شده است.";
        seenExternalEmail.add(k);
      }
      if (!r.universityId && !clean(r.universityName))
        e.universityId = "دانشگاه/سازمان را انتخاب کنید یا نام آن را وارد کنید.";
    } else if (!r.professorId) {
      e.professorId = "استاد را از فهرست انتخاب کنید.";
    } else {
      const k = `${r.professorId}:${r.role}`;
      if (seenPair.has(k)) e.role = "این استاد قبلاً با همین نقش اضافه شده است.";
      seenPair.add(k);

      if (RULE_ADVISOR_CANNOT_BE_EXAMINER && r.role === TEAM_ROLES.INTERNAL_EXAMINER) {
        const roles = rolesByProfessor[r.professorId];
        if (roles.has(TEAM_ROLES.SUPERVISOR) || roles.has(TEAM_ROLES.ADVISOR))
          e.role = "راهنما یا مشاور نمی‌تواند داور همین پایان‌نامه باشد.";
      }
    }
    if (hasErrors(e)) rowErrors[i] = e;
  });

  if (hasErrors(rowErrors)) errors.teamRows = rowErrors;
  if (!rows.some((r) => r.role === TEAM_ROLES.SUPERVISOR))
    errors.teamGeneral = "حداقل یک استاد راهنما لازم است.";
  return errors;
}

// ───────────── پاسخ و زمان‌های استاد ─────────────
/** دلیل اجباری «نمی‌پذیرم» یا «در این بازه آزاد نیستم» */
export function validateReason(reason, { min = 5 } = {}) {
  const errors = {};
  if (clean(reason).length < min) errors.reason = `دلیل را بنویسید (حداقل ${min} کاراکتر).`;
  return errors;
}

/**
 * زمان‌های آزاد استاد: slots = [{ start, end }] (ISO)، range = { rangeStart, rangeEnd } (yyyy-MM-dd).
 * هر زمان باید درون بازه‌ی دانشجو باشد و زمان‌ها هم‌پوشانی نداشته باشند.
 */
export function validateFreeTimes(slots, { rangeStart, rangeEnd }) {
  const errors = {};
  if (!slots || slots.length === 0) {
    errors.slots = "حداقل یک زمان آزاد انتخاب کنید.";
    return errors;
  }
  const items = [];
  for (const s of slots) {
    const a = new Date(s.start);
    const b = new Date(s.end);
    if (Number.isNaN(a.getTime()) || Number.isNaN(b.getTime()) || a >= b) {
      errors.slots = "ساعت شروع هر زمان باید قبل از پایان آن باشد.";
      return errors;
    }
    if (toIranDateOnly(a) < rangeStart || toIranDateOnly(b) > rangeEnd) {
      errors.slots = "همه‌ی زمان‌ها باید درون بازه‌ی پیشنهادی دانشجو باشند.";
      return errors;
    }
    items.push([a, b]);
  }
  items.sort((x, y) => x[0] - y[0]);
  for (let i = 1; i < items.length; i++) {
    if (items[i][0] < items[i - 1][1]) {
      errors.slots = "زمان‌های انتخاب‌شده هم‌پوشانی دارند.";
      break;
    }
  }
  return errors;
}

// ───────────── ویرایش پروفایل ─────────────
/** ویرایش پروفایل دانشجو: نام، نام خانوادگی، دانشگاه، رشته، گرایش (الزامی) و سال ورود */
export function validateStudentProfile(v) {
  const errors = {};
  if (!isPersianName(v.firstName)) errors.firstName = MSG.name;
  if (!isPersianName(v.lastName)) errors.lastName = MSG.name;
  if ("universityId" in v && !v.universityId) errors.universityId = MSG.university;
  if ("fieldId" in v && !v.fieldId) errors.fieldId = MSG.field;
  if (!v.orientationId) errors.orientationId = MSG.orientation;
  if ("entryYear" in v) {
    const year = digits(v.entryYear);
    const now = currentJalaliYear();
    if (!/^\d{4}$/.test(year) || Number(year) < now - 12 || Number(year) > now) {
      errors.entryYear = MSG.entryYear;
    }
  }
  return errors;
}

/** ویرایش پروفایل استاد: نام، نام خانوادگی، دانشگاه، گرایش، مرتبه علمی و گروه آموزشی */
export function validateProfessorProfile(v, { isExternal = false } = {}) {
  const errors = {};
  if (!isPersianName(v.firstName)) errors.firstName = MSG.name;
  if (!isPersianName(v.lastName)) errors.lastName = MSG.name;
  if ("universityId" in v && !v.universityId) errors.universityId = MSG.university;
  if (!Object.values(ACADEMIC_RANKS).includes(v.academicRank)) errors.academicRank = MSG.academicRank;
  if (!v.orientationId) errors.orientationId = MSG.orientation;
  if (!isExternal) {
    const dept = clean(v.department);
    if (dept.length < 2 || dept.length > 60) {
      errors.department = "گروه آموزشی باید ۲ تا ۶۰ کاراکتر باشد.";
    }
  }
  return errors;
}

// ───────────── دانشگاه‌ها (کارشناس) ─────────────
export const UNIVERSITY_MSG = {
  name: "نام دانشگاه را وارد کنید (۳ تا ۱۰۰ کاراکتر؛ حروف، عدد و - ( ) . ،).",
  duplicate: "این دانشگاه قبلاً در فهرست وجود دارد.",
};

const UNIVERSITY_NAME_RE = /^[\u0621-\u063A\u0641-\u064A\u067E\u0686\u0698\u06A9\u06AF\u06CC\u200C\u060CA-Za-z0-9 ().,-]+$/;

/** کلید مقایسه: بدون فاصله، نیم‌فاصله و تفاوت حروف بزرگ/کوچک (برای تشخیص تکراری و جستجو) */
export const universityKey = (name) => clean(name).replace(/[\s\u200C]/g, "").toLowerCase();

/** existingNames: نام دانشگاه‌های موجود برای تشخیص تکراری */
export function validateUniversityName(name, existingNames = []) {
  const errors = {};
  const s = clean(name);
  if (s.length < 3 || s.length > 100 || !UNIVERSITY_NAME_RE.test(s)) {
    errors.universityName = UNIVERSITY_MSG.name;
  } else if (existingNames.some((n) => universityKey(n) === universityKey(s))) {
    errors.universityName = UNIVERSITY_MSG.duplicate;
  }
  return errors;
}