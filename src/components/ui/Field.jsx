import {
  Children,
  cloneElement,
  isValidElement,
  useEffect,
  useRef,
  useState,
} from "react";
import { INPUT_RULES } from "../../lib/inputFilters.js";

export function Field({ label, error, required, hint, isSubmitted, children }) {
  // اگر صفحه isSubmitted نداد، فقط وجود خطا ملاک نمایش است
  const submitted = isSubmitted ?? Boolean(error);
  const showError = submitted && Boolean(error);

  // مقدار فیلد را از فرزند می‌خوانیم تا ستاره‌ی فیلد خالی نمایش داده شود
  let value = "";
  Children.forEach(children, (child) => {
    if (isValidElement(child) && child.props.value !== undefined) {
      value = child.props.value;
    }
  });
  const showStar = submitted && required && String(value ?? "").trim() === "";

  return (
    <label className="mb-4 block">
      <span className="mb-1.5 block text-sm font-medium text-slate-700">
        {label} {showStar && <span className="text-red-500">*</span>}
      </span>

      {/* وضعیت خطا به TextInput / Select منتقل می‌شود تا کادر قرمز شود */}
      {Children.map(children, (child) =>
        isValidElement(child) && typeof child.type !== "string"
          ? cloneElement(child, { error: showError })
          : child
      )}

      {hint && !showError && (
        <span className="mt-1 block text-xs text-slate-400">{hint}</span>
      )}

      {showError && (
        <span role="alert" className="mt-1 block text-xs text-red-500">
          {error}
        </span>
      )}
    </label>
  );
}

// تعداد حرف‌های غیرفاصله؛ برای تشخیص اینکه کاراکتر واقعاً رد شده (نه فقط فاصله‌ی اضافه)
const visibleLength = (s) => s.replace(/[\s\u200C]/g, "").length;

/**
 * فیلد متنی. بر اساس name، فیلتر کاراکتر و ویژگی‌هایی مثل maxLength و inputMode
 * از INPUT_RULES اعمال می‌شود. وقتی کاراکتر غیرمجاز تایپ شود، چند ثانیه راهنما نشان می‌دهد
 * (اعداد فارسی بی‌صدا به انگلیسی تبدیل می‌شوند و راهنما نمی‌آید).
 */
export function TextInput({ error, className = "", name, onChange, ...props }) {
  const { filter, hint, maxLength, ...attrs } = INPUT_RULES[name] ?? {};
  const [rejected, setRejected] = useState(false);
  const timer = useRef(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  const handleChange = filter
    ? (e) => {
        const raw = e.target.value;
        const cleaned = filter(raw);
        if (visibleLength(cleaned) < visibleLength(raw)) {
          setRejected(true);
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setRejected(false), 2500);
        }
        onChange?.({ target: { name, value: cleaned } });
      }
    : onChange;

  const state = error
    ? "border-red-400 focus:border-red-500 focus:ring-red-500"
    : "border-slate-300 focus:border-brand-500 focus:ring-brand-500";

  return (
    <>
      <input
        name={name}
        aria-invalid={error ? true : undefined}
        className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-800 outline-none transition-colors focus:ring-1 ${state} ${className}`}
        {...attrs}
        // اگر فیلتر داریم، طول را خودِ فیلتر محدود می‌کند؛ maxLength مرورگر متن paste شده را
        // قبل از پاک‌سازی می‌برد (مثلاً «0912-345 6789» یک رقم کم می‌آورد)
        maxLength={filter ? undefined : maxLength}
        {...props}
        onChange={handleChange}
      />
      {rejected && hint && (
        <span role="status" className="mt-1 block text-xs text-amber-600">
          {hint}
        </span>
      )}
    </>
  );
}
