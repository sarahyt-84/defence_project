import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  format,
  getDay,
  isSameDay,
  isToday,
  startOfMonth,
  subMonths,
} from "date-fns-jalali";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import { dateOnlyToDate, toDateOnly } from "../../lib/dates.js";
import { toPersianDigits } from "../../lib/digits.js";
import { dateOnlyToJalali } from "../../lib/jalali.js";

// شروع هفته در تقویم ایران: شنبه
const WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
const toPersianWeekdayOffset = (jsDay) => (jsDay + 1) % 7;

const POPOVER_WIDTH = 288;
const POPOVER_ESTIMATED_HEIGHT = 350;
const VIEWPORT_MARGIN = 8;

function computePopoverStyle(triggerEl) {
  if (!triggerEl) return { top: 0, left: 0, width: POPOVER_WIDTH };
  const rect = triggerEl.getBoundingClientRect();
  const vw = window.innerWidth;
  const vh = window.innerHeight;

  const width = Math.min(POPOVER_WIDTH, vw - VIEWPORT_MARGIN * 2);

  // هم‌تراز با لبه راست دکمه در چیدمان RTL
  let left = rect.right - width;
  if (left < VIEWPORT_MARGIN) left = VIEWPORT_MARGIN;
  if (left + width > vw - VIEWPORT_MARGIN) {
    left = vw - width - VIEWPORT_MARGIN;
  }

  const spaceBelow = vh - rect.bottom - VIEWPORT_MARGIN;
  const spaceAbove = rect.top - VIEWPORT_MARGIN;
  const openAbove =
    spaceBelow < POPOVER_ESTIMATED_HEIGHT && spaceAbove > spaceBelow;

  const top = openAbove
    ? Math.max(VIEWPORT_MARGIN, rect.top - 6)
    : Math.min(vh - VIEWPORT_MARGIN, rect.bottom + 6);

  return {
    top,
    left,
    width,
    transform: openAbove ? "translateY(-100%)" : undefined,
  };
}

/**
 * انتخاب‌گر تاریخ شمسی (UI کاملاً شمسی) با مقدار ورودی و خروجی میلادی `yyyy-MM-dd`
 * تا داده‌ی ارسالی به بک‌اند دقیقاً به همان قالب میلادی باقی بماند.
 */
export function JalaliDatePicker({
  id,
  value = "",
  onChange,
  min,
  max,
  placeholder = "انتخاب تاریخ",
  disabled = false,
  className = "",
  ariaLabel,
  variant = "compact",
}) {
  const [open, setOpen] = useState(false);
  const [viewMonth, setViewMonth] = useState(() => new Date());
  const [popoverStyle, setPopoverStyle] = useState({});

  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  const selectedDate = useMemo(() => dateOnlyToDate(value), [value]);
  const displayValue = useMemo(
    () => (value ? dateOnlyToJalali(value, { persianDigits: true }) : ""),
    [value]
  );

  const todayKey = toDateOnly(new Date());
  const todayInRange =
    !(min && todayKey < min) && !(max && todayKey > max);

  const isDayDisabled = useCallback(
    (dayKey) => Boolean((min && dayKey < min) || (max && dayKey > max)),
    [min, max]
  );

  const calendarDays = useMemo(() => {
    const start = startOfMonth(viewMonth);
    const end = endOfMonth(viewMonth);
    const leadingBlanks = toPersianWeekdayOffset(getDay(start));
    const days = eachDayOfInterval({ start, end });
    return { leadingBlanks, days };
  }, [viewMonth]);

  const prevMonthDisabled = useMemo(() => {
    if (!min) return false;
    const prevEnd = toDateOnly(endOfMonth(subMonths(viewMonth, 1)));
    return Boolean(prevEnd && prevEnd < min);
  }, [viewMonth, min]);

  const nextMonthDisabled = useMemo(() => {
    if (!max) return false;
    const nextStart = toDateOnly(startOfMonth(addMonths(viewMonth, 1)));
    return Boolean(nextStart && nextStart > max);
  }, [viewMonth, max]);

  const toggleOpen = () => {
    if (disabled) return;
    if (open) {
      setOpen(false);
      return;
    }
    const anchor =
      dateOnlyToDate(value) ||
      dateOnlyToDate(min) ||
      dateOnlyToDate(max) ||
      new Date();
    setViewMonth(anchor);
    setPopoverStyle(computePopoverStyle(triggerRef.current));
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;

    const handleOutside = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        popoverRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };

    // در فاز capture تا کلید Escape فقط تقویم را ببندد، نه مودال والد را
    const handleKey = (e) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    const handleReposition = () => {
      setPopoverStyle(computePopoverStyle(triggerRef.current));
    };

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKey, true);
    window.addEventListener("resize", handleReposition);
    window.addEventListener("scroll", handleReposition, true);

    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKey, true);
      window.removeEventListener("resize", handleReposition);
      window.removeEventListener("scroll", handleReposition, true);
    };
  }, [open]);

  const handleSelectDay = (day) => {
    const key = toDateOnly(day);
    if (!key || isDayDisabled(key)) return;
    onChange?.(key);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleSelectToday = () => {
    if (!todayInRange) return;
    const today = new Date();
    const key = toDateOnly(today);
    setViewMonth(today);
    if (key) onChange?.(key);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const triggerClasses =
    variant === "form"
      ? `flex w-full items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-right text-sm outline-none transition-all hover:border-slate-300 focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/15 disabled:cursor-not-allowed disabled:opacity-50 ${
          open ? "border-brand-500 bg-white ring-2 ring-brand-500/15" : ""
        }`
      : `flex w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-right text-sm outline-none transition hover:border-slate-300 focus:border-brand-500 disabled:cursor-not-allowed disabled:opacity-50 ${
          open ? "border-brand-500 ring-2 ring-brand-200" : ""
        }`;

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={toggleOpen}
        aria-label={ariaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={`${triggerClasses} ${className}`}
      >
        <span
          className={`truncate tabular-nums ${
            displayValue ? "font-medium text-slate-800" : "text-slate-400"
          }`}
        >
          {displayValue || placeholder}
        </span>
        <Calendar size={15} className="shrink-0 text-slate-400" />
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="انتخاب تاریخ شمسی"
            style={popoverStyle}
            dir="rtl"
            className="fixed z-[80] rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl"
          >
            {/* هدر ماه و سال شمسی */}
            <div className="mb-3 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setViewMonth((m) => subMonths(m, 1))}
                disabled={prevMonthDisabled}
                aria-label="ماه قبل"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronRight size={16} />
              </button>

              <span className="text-sm font-bold text-slate-800">
                {toPersianDigits(format(viewMonth, "MMMM yyyy"))}
              </span>

              <button
                type="button"
                onClick={() => setViewMonth((m) => addMonths(m, 1))}
                disabled={nextMonthDisabled}
                aria-label="ماه بعد"
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-35"
              >
                <ChevronLeft size={16} />
              </button>
            </div>

            {/* نام روزهای هفته */}
            <div className="mb-1 grid grid-cols-7 gap-1 text-center text-[11px] font-semibold text-slate-500">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-1">
                  {w}
                </div>
              ))}
            </div>

            {/* شبکه روزهای ماه */}
            <div className="grid grid-cols-7 gap-1">
              {Array.from({ length: calendarDays.leadingBlanks }).map((_, i) => (
                <div key={`blank-${i}`} className="h-9" />
              ))}
              {calendarDays.days.map((day) => {
                const key = toDateOnly(day);
                const dayDisabled = isDayDisabled(key);
                const selected = selectedDate ? isSameDay(day, selectedDate) : false;
                const today = isToday(day);
                const hasRange = Boolean(min && max);

                return (
                  <button
                    key={key}
                    type="button"
                    disabled={dayDisabled}
                    onClick={() => handleSelectDay(day)}
                    aria-label={toPersianDigits(format(day, "EEEE d MMMM yyyy"))}
                    aria-pressed={selected}
                    className={`flex h-9 items-center justify-center rounded-lg text-xs tabular-nums transition ${
                      selected
                        ? "bg-brand-600 font-bold text-white shadow-sm"
                        : dayDisabled
                        ? "cursor-not-allowed text-slate-300 opacity-45"
                        : today
                        ? "border border-brand-300 bg-brand-50 font-bold text-brand-700 hover:bg-brand-100"
                        : hasRange
                        ? "bg-brand-50/40 font-medium text-slate-800 hover:bg-brand-100 hover:text-brand-800"
                        : "text-slate-700 hover:bg-slate-100"
                    }`}
                  >
                    {toPersianDigits(format(day, "d"))}
                  </button>
                );
              })}
            </div>

            {/* پاورقی تقویم */}
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-2.5">
              <span className="truncate text-[11px] text-slate-500">
                {selectedDate
                  ? toPersianDigits(format(selectedDate, "EEEE d MMMM yyyy"))
                  : "یک روز را انتخاب کنید"}
              </span>
              <button
                type="button"
                disabled={!todayInRange}
                onClick={handleSelectToday}
                className="shrink-0 rounded-md border border-slate-200 px-2 py-1 text-[11px] font-semibold text-brand-700 transition hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                امروز
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
