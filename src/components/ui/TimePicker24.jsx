import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Clock } from "lucide-react";
import { normalizeDigits, toPersianDigits } from "../../lib/digits.js";

const HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));

const POPOVER_WIDTH = 208;
const POPOVER_ESTIMATED_HEIGHT = 290;
const VIEWPORT_MARGIN = 8;

function parseTime(value) {
  const match = /^(\d{1,2}):(\d{1,2})/.exec(normalizeDigits(value || "").trim());
  if (!match) return { hour: "00", minute: "00", valid: false };
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h < 0 || h > 23 || m < 0 || m > 59) {
    return { hour: "00", minute: "00", valid: false };
  }
  return {
    hour: String(h).padStart(2, "0"),
    minute: String(m).padStart(2, "0"),
    valid: true,
  };
}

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
 * انتخاب‌گر ساعت ۲۴ساعته (بدون AM/PM) با نمایش ارقام فارسی و خروجی استاندارد `HH:mm`.
 */
export function TimePicker24({
  id,
  value = "09:00",
  onChange,
  placeholder = "انتخاب ساعت",
  disabled = false,
  className = "",
  ariaLabel,
}) {
  const [open, setOpen] = useState(false);
  const [popoverStyle, setPopoverStyle] = useState({});

  const triggerRef = useRef(null);
  const popoverRef = useRef(null);
  const hourListRef = useRef(null);
  const minuteListRef = useRef(null);

  const parsed = useMemo(() => parseTime(value), [value]);
  const displayValue = parsed.valid
    ? toPersianDigits(`${parsed.hour}:${parsed.minute}`)
    : "";

  const toggleOpen = () => {
    if (disabled) return;
    if (open) {
      setOpen(false);
      return;
    }
    setPopoverStyle(computePopoverStyle(triggerRef.current));
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return;

    const scrollToSelected = (container, attrValue) => {
      if (!container) return;
      const el = container.querySelector(`[data-value="${attrValue}"]`);
      if (!el) return;
      container.scrollTop =
        el.offsetTop - container.clientHeight / 2 + el.clientHeight / 2;
    };

    scrollToSelected(hourListRef.current, parsed.hour);
    scrollToSelected(minuteListRef.current, parsed.minute);

    const handleOutside = (e) => {
      if (
        triggerRef.current?.contains(e.target) ||
        popoverRef.current?.contains(e.target)
      ) {
        return;
      }
      setOpen(false);
    };

    // در فاز capture تا کلید Escape فقط انتخاب‌گر ساعت را ببندد، نه مودال والد را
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
  }, [open, parsed.hour, parsed.minute]);

  const selectHour = (hour) => {
    onChange?.(`${hour}:${parsed.minute}`);
  };

  const selectMinute = (minute) => {
    onChange?.(`${parsed.hour}:${minute}`);
  };

  const closeAndFocus = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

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
        className={`flex w-full items-center justify-between gap-2 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-right text-sm outline-none transition hover:border-slate-300 focus:border-brand-500 disabled:cursor-not-allowed disabled:opacity-50 ${
          open ? "border-brand-500 ring-2 ring-brand-200" : ""
        } ${className}`}
      >
        <span
          dir="ltr"
          className={`truncate tabular-nums ${
            displayValue ? "font-medium text-slate-800" : "text-slate-400"
          }`}
        >
          {displayValue || placeholder}
        </span>
        <Clock size={15} className="shrink-0 text-slate-400" />
      </button>

      {open &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="انتخاب ساعت ۲۴ساعته"
            style={popoverStyle}
            dir="rtl"
            className="fixed z-[80] rounded-2xl border border-slate-200 bg-white p-3 shadow-xl"
          >
            <div dir="ltr" className="grid grid-cols-2 gap-2">
              <div>
                <div className="mb-1.5 text-center text-[11px] font-semibold text-slate-500">
                  ساعت
                </div>
                <div
                  ref={hourListRef}
                  className="max-h-48 space-y-0.5 overflow-y-auto px-1"
                >
                  {HOURS.map((h) => {
                    const selected = h === parsed.hour;
                    return (
                      <button
                        key={h}
                        type="button"
                        data-value={h}
                        onClick={() => selectHour(h)}
                        aria-pressed={selected}
                        className={`flex h-8 w-full items-center justify-center rounded-lg text-xs tabular-nums transition ${
                          selected
                            ? "bg-brand-600 font-bold text-white shadow-sm"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {toPersianDigits(h)}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-l border-slate-100 pl-2">
                <div className="mb-1.5 text-center text-[11px] font-semibold text-slate-500">
                  دقیقه
                </div>
                <div
                  ref={minuteListRef}
                  className="max-h-48 space-y-0.5 overflow-y-auto px-1"
                >
                  {MINUTES.map((m) => {
                    const selected = m === parsed.minute;
                    return (
                      <button
                        key={m}
                        type="button"
                        data-value={m}
                        onClick={() => selectMinute(m)}
                        aria-pressed={selected}
                        className={`flex h-8 w-full items-center justify-center rounded-lg text-xs tabular-nums transition ${
                          selected
                            ? "bg-brand-600 font-bold text-white shadow-sm"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {toPersianDigits(m)}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-2">
              <span
                dir="ltr"
                className="text-xs font-semibold tabular-nums text-slate-700"
              >
                {toPersianDigits(`${parsed.hour}:${parsed.minute}`)}
              </span>
              <button
                type="button"
                onClick={closeAndFocus}
                className="rounded-lg bg-brand-600 px-3 py-1 text-xs font-semibold text-white transition hover:bg-brand-700"
              >
                تأیید
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
