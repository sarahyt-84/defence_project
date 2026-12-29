import { useEffect, useMemo, useState } from "react";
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
import { ChevronLeft, ChevronRight, MapPin, Clock } from "lucide-react";
import { EmptyState } from "../../../components/ui/EmptyState.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { Loading } from "../../../components/ui/Loading.jsx";
import { toPersianDigits } from "../../../lib/digits.js";
import { toDateOnly } from "../../../lib/dates.js";
import { toIranDateOnly } from "../../../lib/jalali.js";
import { formatDateTimeFa, formatTeamRoles } from "../../../lib/formatters.js";
import { professor } from "../../../services/api.js";

// شروع هفته در ایران: شنبه
const WEEKDAYS = ["ش", "ی", "د", "س", "چ", "پ", "ج"];
const toPersianWeekdayOffset = (jsDay) => (jsDay + 1) % 7;

/** تقویم دفاع‌های استاد (گام ۸): نمایش ماهانه شمسی جلسات نهایی‌شده */
export function ProfessorCalendarPage() {
  const [currentMonth, setCurrentMonth] = useState(() => new Date());
  const [selectedDay, setSelectedDay] = useState(() => new Date());
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");
    professor
      .calendar()
      .then((res) => {
        if (cancelled) return;
        const list = Array.isArray(res)
          ? res
          : Array.isArray(res?.items)
          ? res.items
          : [];
        setEvents(list);
      })
      .catch((err) => {
        if (!cancelled) setError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  const calendarDays = useMemo(() => {
    const start = startOfMonth(currentMonth);
    const end = endOfMonth(currentMonth);
    const leadingBlanks = toPersianWeekdayOffset(getDay(start));
    const days = eachDayOfInterval({ start, end });
    return { leadingBlanks, days };
  }, [currentMonth]);

  const eventsForDay = (day) => {
    const dayKey = toDateOnly(day);
    return events.filter((ev) => {
      const evKey = toIranDateOnly(ev.finalStart || ev.start || ev.defenseDate);
      return Boolean(evKey && evKey === dayKey);
    });
  };

  const selectedEvents = eventsForDay(selectedDay);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-800">تقویم دفاع‌ها</h1>
        <p className="mt-1 text-sm text-slate-500">
          مشاهده جلسات دفاع برنامه‌ریزی‌شده و جزئیات آن‌ها
        </p>
      </div>

      {loading ? (
        <Loading />
      ) : error ? (
        <ErrorBox message={error} onRetry={() => setReloadKey((k) => k + 1)} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[1.5fr_1fr]">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
                aria-label="ماه قبل"
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
              >
                <ChevronRight size={18} />
              </button>
              <div className="flex items-center gap-3">
                <h2 className="text-lg font-bold text-slate-800">
                  {toPersianDigits(format(currentMonth, "MMMM yyyy"))}
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    const today = new Date();
                    setCurrentMonth(today);
                    setSelectedDay(today);
                  }}
                  className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
                >
                  امروز
                </button>
              </div>
              <button
                type="button"
                onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
                aria-label="ماه بعد"
                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
              >
                <ChevronLeft size={18} />
              </button>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs font-semibold text-slate-500">
              {WEEKDAYS.map((w) => (
                <div key={w} className="py-2">
                  {w}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1.5">
              {Array.from({ length: calendarDays.leadingBlanks }).map((_, i) => (
                <div key={`blank-${i}`} className="h-14" />
              ))}
              {calendarDays.days.map((day) => {
                const dayEvents = eventsForDay(day);
                const selected = isSameDay(day, selectedDay);
                const today = isToday(day);
                return (
                  <button
                    key={day.toISOString()}
                    type="button"
                    onClick={() => setSelectedDay(day)}
                    className={`flex h-14 flex-col items-center justify-center rounded-xl border text-sm transition ${
                      selected
                        ? "border-brand-600 bg-brand-600 font-bold text-white"
                        : today
                        ? "border-brand-300 bg-brand-50 font-semibold text-brand-700"
                        : "border-slate-100 hover:bg-slate-50 text-slate-700"
                    }`}
                  >
                    <span>{toPersianDigits(format(day, "d"))}</span>
                    {dayEvents.length > 0 && (
                      <span
                        className={`mt-1 h-1.5 w-1.5 rounded-full ${
                          selected ? "bg-white" : "bg-emerald-500"
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-base font-bold text-slate-800">
              جلسات {toPersianDigits(format(selectedDay, "d MMMM yyyy"))}
            </h2>
            {selectedEvents.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">
                در این روز جلسه دفاعی ثبت نشده است.
              </p>
            ) : (
              <ul className="space-y-3">
                {selectedEvents.map((ev, i) => (
                  <li
                    key={ev.id || i}
                    className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 text-sm"
                  >
                    <p className="font-bold text-slate-800">{ev.title || "—"}</p>
                    <p className="mt-1 text-xs text-slate-600">
                      دانشجو: {ev.studentName || "—"}
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-brand-700">
                      نقش شما: {formatTeamRoles(ev.roles ?? ev.roleLabel ?? ev.role)}
                    </p>
                    <p className="mt-1.5 flex items-center gap-1.5 text-xs text-slate-600">
                      <Clock size={13} />
                      {formatDateTimeFa(ev.finalStart || ev.start || ev.defenseDate)}
                    </p>
                    {ev.location && (
                      <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-600">
                        <MapPin size={13} />
                        {ev.location}
                      </p>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}

      {!loading && !error && (
        <section className="space-y-3">
          <h2 className="text-lg font-bold text-slate-700">
            همه‌ی جلسات پیش‌رو ({toPersianDigits(events.length)})
          </h2>
          {events.length === 0 ? (
            <EmptyState
              title="جلسه دفاعی برنامه‌ریزی نشده است"
              description="پس از تأیید نهایی زمان و مکان توسط کارشناس، جلسات اینجا و در تقویم نمایش داده می‌شوند."
            />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2">
              {events.map((ev, i) => (
                <li
                  key={ev.id || i}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                >
                  <p className="font-bold text-slate-800">{ev.title || "—"}</p>
                  <p className="mt-1 text-xs text-slate-600">
                    دانشجو: {ev.studentName || "—"} · نقش شما:{" "}
                    {formatTeamRoles(ev.roles ?? ev.roleLabel ?? ev.role)}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {formatDateTimeFa(ev.finalStart || ev.start || ev.defenseDate)}
                    {ev.location ? ` — ${ev.location}` : ""}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
