// ───────────── نقش‌های سیستمی ─────────────
export const SYSTEM_ROLES = {
  STUDENT: "student",
  PROFESSOR: "professor",
  EXPERT: "expert",
  ADMIN: "admin",
};

export const SYSTEM_ROLE_LABELS = {
  [SYSTEM_ROLES.STUDENT]: "دانشجو",
  [SYSTEM_ROLES.PROFESSOR]: "استاد",
  [SYSTEM_ROLES.EXPERT]: "کارشناس آموزش",
  [SYSTEM_ROLES.ADMIN]: "مدیر سامانه",
};

/** صفحه‌ی اصلی هر نقش بعد از ورود */
export const ROLE_HOME_PATH = {
  [SYSTEM_ROLES.STUDENT]: "/student",
  [SYSTEM_ROLES.PROFESSOR]: "/professor",
  [SYSTEM_ROLES.EXPERT]: "/expert",
  [SYSTEM_ROLES.ADMIN]: "/admin",
};

// ───────────── نقش در تیم علمی ─────────────
export const TEAM_ROLES = {
  SUPERVISOR: "supervisor",
  ADVISOR: "advisor",
  INTERNAL_EXAMINER: "internal_examiner",
  EXTERNAL_EXAMINER: "external_examiner",
};

export const TEAM_ROLE_LABELS = {
  [TEAM_ROLES.SUPERVISOR]: "استاد راهنما",
  [TEAM_ROLES.ADVISOR]: "استاد مشاور",
  [TEAM_ROLES.INTERNAL_EXAMINER]: "داور داخلی",
  [TEAM_ROLES.EXTERNAL_EXAMINER]: "داور خارجی",
};

// ───────────── وضعیت درخواست (۹ وضعیت) ─────────────
export const REQUEST_STATUS = {
  DRAFT: "draft",
  PENDING_EXPERT: "pending_expert",
  PENDING_PROFESSORS: "pending_professors",
  NEEDS_REVISION: "needs_revision",
  PENDING_STUDENT_APPROVAL: "pending_student_approval",
  PENDING_FINAL_EXPERT: "pending_final_expert",
  APPROVED: "approved",
  REJECTED_BY_EXPERT: "rejected_by_expert",
  CANCELLED: "cancelled",
};

export const REQUEST_STATUS_LABELS = {
  [REQUEST_STATUS.DRAFT]: "پیش‌نویس",
  [REQUEST_STATUS.PENDING_EXPERT]: "در انتظار تأیید کارشناس",
  [REQUEST_STATUS.PENDING_PROFESSORS]: "در انتظار پاسخ اساتید",
  [REQUEST_STATUS.NEEDS_REVISION]: "نیازمند اصلاح",
  [REQUEST_STATUS.PENDING_STUDENT_APPROVAL]: "در انتظار تأیید دانشجو",
  [REQUEST_STATUS.PENDING_FINAL_EXPERT]: "در انتظار تأیید نهایی کارشناس",
  [REQUEST_STATUS.APPROVED]: "تأیید شده",
  [REQUEST_STATUS.REJECTED_BY_EXPERT]: "رد شده توسط کارشناس",
  [REQUEST_STATUS.CANCELLED]: "لغو شده",
};

export const REQUEST_STATUS_COLORS = {
  [REQUEST_STATUS.DRAFT]: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-200",
  [REQUEST_STATUS.PENDING_EXPERT]: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
  [REQUEST_STATUS.PENDING_PROFESSORS]: "bg-brand-50 text-brand-800 ring-1 ring-inset ring-brand-200",
  [REQUEST_STATUS.NEEDS_REVISION]: "bg-orange-50 text-orange-800 ring-1 ring-inset ring-orange-200",
  [REQUEST_STATUS.PENDING_STUDENT_APPROVAL]: "bg-violet-50 text-violet-800 ring-1 ring-inset ring-violet-200",
  [REQUEST_STATUS.PENDING_FINAL_EXPERT]: "bg-indigo-50 text-indigo-800 ring-1 ring-inset ring-indigo-200",
  [REQUEST_STATUS.APPROVED]: "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
  [REQUEST_STATUS.REJECTED_BY_EXPERT]: "bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-200",
  [REQUEST_STATUS.CANCELLED]: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200",
};

// ───────────── وضعیت هر عضو تیم (۶ وضعیت) ─────────────
export const MEMBER_STATUS = {
  PENDING_RESPONSE: "pending_response",
  PENDING_TIME: "pending_time",
  TIME_RECORDED: "time_recorded",
  REJECTED: "rejected",
  INCOMPATIBLE: "incompatible",
  REPLACED: "replaced",
};

export const MEMBER_STATUS_LABELS = {
  [MEMBER_STATUS.PENDING_RESPONSE]: "در انتظار پاسخ همکاری",
  [MEMBER_STATUS.PENDING_TIME]: "در انتظار ثبت زمان",
  [MEMBER_STATUS.TIME_RECORDED]: "زمان‌ها ثبت شد",
  [MEMBER_STATUS.REJECTED]: "رد شده",
  [MEMBER_STATUS.INCOMPATIBLE]: "ناسازگار با بازه",
  [MEMBER_STATUS.REPLACED]: "جایگزین شده",
};

export const MEMBER_STATUS_COLORS = {
  [MEMBER_STATUS.PENDING_RESPONSE]: "bg-amber-50 text-amber-800 ring-1 ring-inset ring-amber-200",
  [MEMBER_STATUS.PENDING_TIME]: "bg-brand-50 text-brand-800 ring-1 ring-inset ring-brand-200",
  [MEMBER_STATUS.TIME_RECORDED]: "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
  [MEMBER_STATUS.REJECTED]: "bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-200",
  [MEMBER_STATUS.INCOMPATIBLE]: "bg-orange-50 text-orange-800 ring-1 ring-inset ring-orange-200",
  [MEMBER_STATUS.REPLACED]: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200",
};

// ───────────── دعوت داور خارجی ─────────────
export const INVITATION_STATUS = {
  SENT: "sent",
  ACCEPTED: "accepted",
  EXPIRED: "expired",
  REVOKED: "revoked",
};

export const INVITATION_STATUS_LABELS = {
  [INVITATION_STATUS.SENT]: "ارسال‌شده",
  [INVITATION_STATUS.ACCEPTED]: "پذیرفته‌شده",
  [INVITATION_STATUS.EXPIRED]: "منقضی‌شده",
  [INVITATION_STATUS.REVOKED]: "لغوشده",
};

export const INVITATION_STATUS_COLORS = {
  [INVITATION_STATUS.SENT]: "bg-brand-50 text-brand-800 ring-1 ring-inset ring-brand-200",
  [INVITATION_STATUS.ACCEPTED]: "bg-emerald-50 text-emerald-800 ring-1 ring-inset ring-emerald-200",
  [INVITATION_STATUS.EXPIRED]: "bg-slate-100 text-slate-600 ring-1 ring-inset ring-slate-200",
  [INVITATION_STATUS.REVOKED]: "bg-rose-50 text-rose-800 ring-1 ring-inset ring-rose-200",
};

// ───────────── احراز هویت استاد توسط کارشناس ─────────────
// داور خارجی معاف است: ایمیل دعوت همان تأیید هویت است.
export const VERIFICATION_STATUS = {
  PENDING: "pending",
  VERIFIED: "verified",
};

export const VERIFICATION_STATUS_LABELS = {
  [VERIFICATION_STATUS.PENDING]: "در انتظار احراز هویت",
  [VERIFICATION_STATUS.VERIFIED]: "احراز هویت شده",
};

// ───────────── مقادیر فرم‌ها ─────────────
export const ACADEMIC_RANKS = {
  INSTRUCTOR: "instructor",
  ASSISTANT: "assistant_professor",
  ASSOCIATE: "associate_professor",
  FULL: "professor",
};

export const ACADEMIC_RANK_LABELS = {
  [ACADEMIC_RANKS.INSTRUCTOR]: "مربی",
  [ACADEMIC_RANKS.ASSISTANT]: "استادیار",
  [ACADEMIC_RANKS.ASSOCIATE]: "دانشیار",
  [ACADEMIC_RANKS.FULL]: "استاد تمام",
};

export const DEGREE_LEVELS = {
  MASTER: "master",
  PHD: "phd",
};

export const DEGREE_LEVEL_LABELS = {
  [DEGREE_LEVELS.MASTER]: "کارشناسی ارشد",
  [DEGREE_LEVELS.PHD]: "دکتری",
};

// ───────────── تنظیمات قابل‌تغییر قواعد ─────────────
/** طول کد پایان‌نامه */
export const THESIS_CODE_LENGTH = 9;

/** ایمیل دانشگاهی برای دانشجو و استاد داخلی الزامی است (داور خارجی معاف است) */
export const REQUIRE_UNIVERSITY_EMAIL = true;
export const UNIVERSITY_EMAIL_SUFFIXES = [".ac.ir", ".edu"];

/**
 * قانون ۸ (پیشنهادی و تأییدنشده): راهنما/مشاور داور همان درخواست نباشد.
 * مستند فنی چندنقشه بودن استاد را مجاز می‌داند، پس تا تأیید نهایی خاموش است.
 */
export const RULE_ADVISOR_CANNOT_BE_EXAMINER = false;

/** رویداد داخلی برای به‌روزرسانی زنده‌ی شمارنده اعلان‌ها در هدر */
export const NOTIFICATIONS_UPDATED_EVENT = "notifications:updated";

/** نگاشت کمکی برای نام‌های جایگزین نقش‌ها در برخی پاسخ‌های بک‌اند */
export const TEAM_ROLE_LABEL_EXTENDED = {
  ...TEAM_ROLE_LABELS,
  internal_referee: "داور داخلی",
  external_referee: "داور خارجی",
};

