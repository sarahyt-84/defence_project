import {
    Activity,
    Bell,
    Building2,
    Calendar,
    ClipboardList,
    FilePlus,
    FileText,
    Mail,
    ShieldCheck,
    User,
    Users,
  } from "lucide-react";
  import { SYSTEM_ROLES } from "../../lib/constants.js";
  
  /**
   * منوی هر نقش (هم برای منوی کناری و هم کارت‌های داشبورد).
   * ready: false یعنی صفحه‌ی آن هنوز ساخته نشده و «به‌زودی» نمایش داده می‌شود.
   * وقتی صفحه‌ای ساخته شد، فقط ready آن را true کن.
   */
  export const NAV_ITEMS = {
    [SYSTEM_ROLES.STUDENT]: [
      { to: "/student/profile", label: "پروفایل", description: "مشاهده و ویرایش اطلاعات شخصی و تحصیلی", icon: User, ready: true },
      { to: "/student/new-defense", label: "ثبت دفاع جدید", description: "ارسال درخواست برگزاری جلسه دفاع", icon: FilePlus, ready: true },
      { to: "/student/defenses", label: "دفاع‌های من", description: "جلسات دفاع تأییدشده و جزئیات آن‌ها", icon: Calendar, ready: false },
      { to: "/student/requests", label: "درخواست‌های من", description: "پیگیری وضعیت درخواست‌های ارسال‌شده", icon: ClipboardList, ready: true },
      { to: "/student/notifications", label: "اعلان‌ها", description: "پیام‌های سامانه و انتخاب زمان مشترک", icon: Bell, ready: false },
    ],
    [SYSTEM_ROLES.PROFESSOR]: [
      { to: "/professor/profile", label: "پروفایل", description: "مشاهده و ویرایش اطلاعات شخصی و علمی", icon: User, ready: true },
      { to: "/professor/theses", label: "پایان‌نامه‌های مرتبط", description: "درخواست‌های همکاری و ثبت زمان‌های آزاد", icon: FileText, ready: false },
      { to: "/professor/calendar", label: "تقویم دفاع‌ها", description: "جلسات دفاع برنامه‌ریزی‌شده", icon: Calendar, ready: false },
      { to: "/professor/notifications", label: "اعلان‌ها", description: "درخواست‌های جدید و پیام‌های سامانه", icon: Bell, ready: false },
    ],
    [SYSTEM_ROLES.EXPERT]: [
      { to: "/expert/requests", label: "درخواست‌ها", description: "بررسی و تأیید درخواست‌های دانشجویان", icon: ClipboardList, ready: true },
      { to: "/expert/defenses", label: "دفاع‌ها", description: "تأیید نهایی زمان و مکان، ثبت صورت‌جلسه", icon: Calendar, ready: false },
      { to: "/expert/verification", label: "احراز هویت اساتید", description: "تأیید هویت اساتید ثبت‌نام‌شده", icon: ShieldCheck, ready: true },
      { to: "/expert/invitations", label: "دعوت‌ها", description: "دعوت‌نامه‌های داوران خارجی", icon: Mail, ready: false },
      { to: "/expert/universities", label: "دانشگاه‌ها", description: "فهرست دانشگاه‌ها و افزودن مورد جدید", icon: Building2, ready: true },
    ],
    [SYSTEM_ROLES.ADMIN]: [
      { to: "/admin/users", label: "کاربران", description: "مدیریت و فعال/غیرفعال کردن کاربران", icon: Users, ready: false },
      { to: "/admin/monitoring", label: "پایش سامانه", description: "نمای کلی وضعیت سامانه", icon: Activity, ready: false },
    ],
  };
  
  /** مسیر اعلان‌ها برای زنگ هدر (فقط نقش‌هایی که اعلان دارند) */
  export const NOTIFICATIONS_PATH = {
    [SYSTEM_ROLES.STUDENT]: "/student/notifications",
    [SYSTEM_ROLES.PROFESSOR]: "/professor/notifications",
  };