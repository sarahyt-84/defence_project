import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { defenseRequests, reference, professors } from "../../../services/api.js";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import { Loading } from "../../../components/ui/Loading.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";
import { JalaliDatePicker } from "../../../components/ui/JalaliDatePicker.jsx";
import { TEAM_ROLES, TEAM_ROLE_LABELS } from "../../../lib/constants.js";
import { extractDateOnly } from "../../../lib/formatters.js";

const INTERNAL_ROLE_OPTIONS = [
  { value: TEAM_ROLES.SUPERVISOR, label: TEAM_ROLE_LABELS[TEAM_ROLES.SUPERVISOR] },
  { value: TEAM_ROLES.ADVISOR, label: TEAM_ROLE_LABELS[TEAM_ROLES.ADVISOR] },
  {
    value: TEAM_ROLES.INTERNAL_EXAMINER,
    label: TEAM_ROLE_LABELS[TEAM_ROLES.INTERNAL_EXAMINER],
  },
];

const normalizeRole = (role) => {
  if (role === "internal_referee") return TEAM_ROLES.INTERNAL_EXAMINER;
  if (role === "external_referee") return TEAM_ROLES.EXTERNAL_EXAMINER;
  return role || TEAM_ROLES.SUPERVISOR;
};

const toId = (v) =>
  v === "" || v == null ? null : /^\d+$/.test(String(v)) ? Number(v) : v;

const emptyMember = () => ({ role: TEAM_ROLES.SUPERVISOR, professorId: "" });

export function EditDefensePage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();

  const [form, setForm] = useState({
    thesisCode: "",
    title: "",
    abstract: "",
    keywords: "",
    fieldId: "",
    orientationId: "",
    defenseStartDate: "",
    defenseEndDate: "",
  });

  const [initialRange, setInitialRange] = useState({ start: "", end: "" });
  const [team, setTeam] = useState([emptyMember()]);
  const [externalExaminer, setExternalExaminer] = useState({
    name: "",
    email: "",
    universityMode: "list", // "list" | "custom"
    universityId: "",
    universityName: "",
  });

  const [fields, setFields] = useState([]);
  const [orientations, setOrientations] = useState([]);
  const [professorList, setProfessorList] = useState([]);
  const [universities, setUniversities] = useState([]);

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});

  const orientationReq = useRef(0);

  // بارگذاری داده‌های اولیه (لیست‌ها + درخواست فعلی)
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setLoadError("");

    Promise.all([
      reference.fields(),
      professors.list(),
      reference.universities(),
      defenseRequests.getById(id),
    ])
      .then(([f, p, u, req]) => {
        if (cancelled) return;
        setFields(f || []);
        setProfessorList(p || []);
        setUniversities(u || []);

        if (!req) return;

        const startDate = extractDateOnly(req.defenseStartDate || req.defenseDate);
        const endDate = extractDateOnly(req.defenseEndDate);
        setInitialRange({ start: startDate, end: endDate });

        setForm({
          thesisCode: req.thesisCode || "",
          title: req.title || "",
          abstract: req.abstract || "",
          keywords: Array.isArray(req.keywords)
            ? req.keywords.join(", ")
            : req.keywords || "",
          fieldId: req.fieldId != null ? String(req.fieldId) : "",
          orientationId: req.orientationId != null ? String(req.orientationId) : "",
          defenseStartDate: startDate,
          defenseEndDate: endDate,
        });

        const internalRows = [];
        let extMember = null;

        if (Array.isArray(req.team)) {
          for (const m of req.team) {
            const rawRoles = Array.isArray(m.roles) && m.roles.length > 0
              ? m.roles
              : m.role
              ? [m.role]
              : [];
            const isExt =
              Boolean(m.isExternal) ||
              rawRoles.some(
                (r) =>
                  r === TEAM_ROLES.EXTERNAL_EXAMINER || r === "external_referee"
              );

            if (isExt) {
              if (!extMember) extMember = m;
              continue;
            }

            const profId = m.professorId != null ? String(m.professorId) : "";
            const rolesToAdd = rawRoles.length > 0 ? rawRoles : [TEAM_ROLES.SUPERVISOR];
            for (const r of rolesToAdd) {
              internalRows.push({
                role: normalizeRole(r),
                professorId: profId,
              });
            }
          }
        }

        setTeam(internalRows.length > 0 ? internalRows : [emptyMember()]);

        const extSource = extMember || req.externalReferee;
        if (extSource) {
          const hasUnivId = extSource.universityId != null && extSource.universityId !== "";
          setExternalExaminer({
            name: extSource.name || extSource.fullName || "",
            email: extSource.email || "",
            universityMode: hasUnivId ? "list" : extSource.universityName ? "custom" : "list",
            universityId: hasUnivId ? String(extSource.universityId) : "",
            universityName: hasUnivId ? "" : extSource.universityName || "",
          });
        }
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  // بارگذاری گرایش‌ها با تغییر رشته (بدون پاک کردن مقدار اولیه در لود)
  useEffect(() => {
    if (!form.fieldId) {
      setOrientations([]);
      return;
    }
    const reqId = ++orientationReq.current;
    reference
      .orientations(form.fieldId)
      .then((list) => {
        if (reqId === orientationReq.current) setOrientations(list || []);
      })
      .catch(() => {
        if (reqId === orientationReq.current) setOrientations([]);
      });
  }, [form.fieldId]);

  const handleFieldChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => {
      const next = { ...f, [name]: value };
      if (name === "fieldId") next.orientationId = "";
      return next;
    });
    setErrors((er) => ({ ...er, [name]: "" }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    setErrors((er) => ({ ...er, [name]: "" }));
  };

  const updateMember = (index, patch) => {
    setTeam((list) => list.map((m, i) => (i === index ? { ...m, ...patch } : m)));
    setErrors((er) => ({ ...er, team: "", supervisorId: "" }));
  };
  const addMember = () => setTeam((list) => [...list, emptyMember()]);
  const removeMember = (index) => {
    setTeam((list) => list.filter((_, i) => i !== index));
    setErrors((er) => ({ ...er, team: "", supervisorId: "" }));
  };

  const hasExternalInput = Boolean(
    externalExaminer.name.trim() ||
      externalExaminer.email.trim() ||
      externalExaminer.universityId ||
      externalExaminer.universityName.trim()
  );

  const rangeChanged =
    (initialRange.start && form.defenseStartDate !== initialRange.start) ||
    (initialRange.end && form.defenseEndDate !== initialRange.end);

  const validate = () => {
    const er = {};
    const thesisCode = form.thesisCode.trim();
    if (thesisCode.length > 20) er.thesisCode = "کد پایان‌نامه حداکثر ۲۰ کاراکتر است.";
    const title = form.title.trim();
    if (title.length < 3 || title.length > 255) {
      er.title = "عنوان پایان‌نامه باید بین ۳ تا ۲۵۵ کاراکتر باشد.";
    }
    if (form.abstract.trim().length > 500) {
      er.abstract = "چکیده حداکثر ۵۰۰ کاراکتر است.";
    }
    const kwList = form.keywords
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);
    if (kwList.length > 10) {
      er.keywords = "حداکثر ۱۰ کلمه کلیدی مجاز است.";
    } else if (kwList.some((k) => k.length > 60)) {
      er.keywords = "هر کلمه کلیدی حداکثر ۶۰ کاراکتر باشد.";
    }
    if (!form.fieldId) er.fieldId = "انتخاب رشته الزامی است.";
    if (!form.defenseStartDate) er.defenseStartDate = "تاریخ شروع الزامی است.";
    if (!form.defenseEndDate) er.defenseEndDate = "تاریخ پایان الزامی است.";
    if (
      form.defenseStartDate &&
      form.defenseEndDate &&
      form.defenseEndDate < form.defenseStartDate
    ) {
      er.defenseEndDate = "تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد.";
    }

    const activeInternal = team.filter((m) => m.professorId);
    const totalMembers = activeInternal.length + (hasExternalInput ? 1 : 0);
    if (totalMembers > 8) {
      er.team = "حداکثر ۸ عضو در تیم علمی مجاز است.";
    }

    const supervisors = activeInternal.filter(
      (m) => m.role === TEAM_ROLES.SUPERVISOR
    );
    if (supervisors.length === 0) {
      er.supervisorId = "انتخاب یک استاد راهنما الزامی است.";
    } else if (supervisors.length > 1) {
      er.supervisorId = "فقط یک استاد راهنما می‌تواند ثبت شود.";
    }

    const ids = activeInternal.map((m) => `${m.role}:${m.professorId}`);
    if (new Set(ids).size !== ids.length) {
      er.team = "نقش و استاد تکراری در تیم علمی مجاز نیست.";
    }

    if (hasExternalInput) {
      if (!externalExaminer.name.trim())
        er.externalName = "نام داور خارجی الزامی است.";
      if (!externalExaminer.email.trim())
        er.externalEmail = "ایمیل داور خارجی الزامی است.";
      if (externalExaminer.universityMode === "list") {
        if (!externalExaminer.universityId)
          er.externalUniversity = "دانشگاه داور خارجی را انتخاب کنید.";
      } else {
        if (!externalExaminer.universityName.trim())
          er.externalUniversity = "نام دانشگاه یا سازمان داور خارجی را بنویسید.";
      }
    }

    setErrors(er);
    return Object.keys(er).length === 0;
  };

  const buildPayload = () => {
    const teamPayload = team
      .filter((m) => m.professorId)
      .map((m) => ({ role: m.role, professorId: toId(m.professorId) }));

    if (hasExternalInput) {
      const extItem = {
        role: TEAM_ROLES.EXTERNAL_EXAMINER,
        name: externalExaminer.name.trim(),
        email: externalExaminer.email.trim(),
      };
      if (externalExaminer.universityMode === "list") {
        extItem.universityId = toId(externalExaminer.universityId);
      } else {
        extItem.universityName = externalExaminer.universityName.trim();
      }
      teamPayload.push(extItem);
    }

    const thesisCode = form.thesisCode.trim();
    return {
      ...(thesisCode ? { thesisCode } : {}),
      title: form.title.trim(),
      abstract: form.abstract.trim() || null,
      keywords: form.keywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean),
      fieldId: toId(form.fieldId),
      orientationId: form.orientationId ? toId(form.orientationId) : null,
      defenseStartDate: extractDateOnly(form.defenseStartDate) || null,
      defenseEndDate: extractDateOnly(form.defenseEndDate) || null,
      status: "submitted",
      team: teamPayload,
    };
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = buildPayload();
      await defenseRequests.update(id, payload);
      success("درخواست اصلاح و ارسال مجدد شد.");
      navigate(`/student/requests/${id}`);
    } catch (err) {
      toastError(err.message);
      if (err.errors && Object.keys(err.errors).length > 0) {
        setErrors((prev) => ({ ...prev, ...err.errors }));
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;
  if (loadError) return <ErrorBox message={loadError} />;

  return (
    <form onSubmit={handleSave} className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">اصلاح و ارسال مجدد درخواست</h1>
        <p className="mt-1 text-sm text-slate-500">موارد نیازمند اصلاح را بررسی کرده و پس از تکمیل مجدداً ارسال کنید.</p>
      </div>

      <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <h2 className="border-r-2 border-brand-600 pr-2.5 text-base font-bold text-slate-800">مشخصات پایان‌نامه</h2>
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">کد پایان‌نامه (اختیاری)</label>
          <input
            name="thesisCode"
            value={form.thesisCode}
            onChange={handleChange}
            maxLength={20}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all hover:border-slate-300 focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/15"
          />
          {errors.thesisCode && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.thesisCode}</p>}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">عنوان پایان‌نامه</label>
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all hover:border-slate-300 focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/15"
          />
          {errors.title && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.title}</p>}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">چکیده</label>
          <textarea
            name="abstract"
            value={form.abstract}
            onChange={handleChange}
            rows={4}
            maxLength={500}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all hover:border-slate-300 focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/15"
          />
          {errors.abstract && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.abstract}</p>}
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700">کلمات کلیدی (با کاما جدا کنید)</label>
          <input
            name="keywords"
            value={form.keywords}
            onChange={handleChange}
            className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all hover:border-slate-300 focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/15"
          />
          {errors.keywords && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.keywords}</p>}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">رشته</label>
            <select
              name="fieldId"
              value={form.fieldId}
              onChange={handleFieldChange}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all hover:border-slate-300 focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/15"
            >
              <option value="">انتخاب رشته</option>
              {fields.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
            {errors.fieldId && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.fieldId}</p>}
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">گرایش</label>
            <select
              name="orientationId"
              value={form.orientationId}
              onChange={handleChange}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all hover:border-slate-300 focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/15"
            >
              <option value="">انتخاب گرایش</option>
              {orientations.map((o) => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
            {errors.orientationId && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.orientationId}</p>}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="edit-defense-start-date" className="mb-1.5 block text-sm font-medium text-slate-700">تاریخ شروع بازه پیشنهادی (شمسی)</label>
            <JalaliDatePicker
              id="edit-defense-start-date"
              variant="form"
              value={form.defenseStartDate}
              onChange={(dateStr) => {
                setForm((f) => ({ ...f, defenseStartDate: dateStr }));
                setErrors((er) => ({ ...er, defenseStartDate: "", defenseEndDate: "" }));
              }}
              ariaLabel="انتخاب تاریخ شروع بازه پیشنهادی (شمسی)"
            />
            {errors.defenseStartDate && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.defenseStartDate}</p>}
          </div>
          <div>
            <label htmlFor="edit-defense-end-date" className="mb-1.5 block text-sm font-medium text-slate-700">تاریخ پایان بازه پیشنهادی (شمسی)</label>
            <JalaliDatePicker
              id="edit-defense-end-date"
              variant="form"
              min={form.defenseStartDate || undefined}
              value={form.defenseEndDate}
              onChange={(dateStr) => {
                setForm((f) => ({ ...f, defenseEndDate: dateStr }));
                setErrors((er) => ({ ...er, defenseEndDate: "" }));
              }}
              ariaLabel="انتخاب تاریخ پایان بازه پیشنهادی (شمسی)"
            />
            {errors.defenseEndDate && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.defenseEndDate}</p>}
          </div>
        </div>

        {rangeChanged && (
          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs leading-5 text-amber-800">
            با تغییر بازه پیشنهادی، زمان‌های آزاد ثبت‌شده توسط اساتید و زمان‌های مشترک قبلی باطل می‌شوند و پس از تأیید کارشناس، اعلان «تغییر بازه» برای اساتید ارسال می‌شود.
          </p>
        )}
      </div>

      <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="border-r-2 border-brand-600 pr-2.5 text-base font-bold text-slate-800">تیم علمی</h2>
            <p className="mt-1 text-xs text-slate-500">
              فقط یک استاد راهنما مجاز است. یک استاد می‌تواند چند نقش مجزا (به‌ازای هر نقش یک ردیف) داشته باشد.
            </p>
          </div>
          <button
            type="button"
            onClick={addMember}
            className="shrink-0 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2 text-xs font-semibold text-brand-700 transition hover:bg-brand-100"
          >
            افزودن عضو
          </button>
        </div>

        {team.map((m, idx) => (
          <div key={idx} className="grid gap-3 rounded-xl bg-slate-50/70 p-3 sm:grid-cols-[180px_1fr_auto]">
            <select
              value={m.role}
              onChange={(e) => updateMember(idx, { role: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
            >
              {INTERNAL_ROLE_OPTIONS.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            <select
              value={m.professorId}
              onChange={(e) => updateMember(idx, { professorId: e.target.value })}
              className="rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
            >
              <option value="">انتخاب استاد</option>
              {professorList.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.fullName || `${p.firstName ?? ""} ${p.lastName ?? ""}`.trim()}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => removeMember(idx)}
              className="rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-sm font-medium text-rose-600 transition hover:bg-rose-50"
            >
              حذف
            </button>
          </div>
        ))}
        {errors.supervisorId && <p className="text-xs font-medium text-rose-600">{errors.supervisorId}</p>}
        {errors.team && <p className="text-xs font-medium text-rose-600">{errors.team}</p>}
      </div>

      <div className="space-y-4 rounded-2xl border border-slate-200/90 bg-white p-6 shadow-xs">
        <h2 className="border-r-2 border-brand-600 pr-2.5 text-base font-bold text-slate-800">داور خارجی (اختیاری)</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">نام</label>
            <input
              value={externalExaminer.name}
              onChange={(e) => {
                setExternalExaminer((r) => ({ ...r, name: e.target.value }));
                setErrors((er) => ({ ...er, externalName: "" }));
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all hover:border-slate-300 focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/15"
            />
            {errors.externalName && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.externalName}</p>}
          </div>
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700">ایمیل</label>
            <input
              type="email"
              dir="ltr"
              value={externalExaminer.email}
              onChange={(e) => {
                setExternalExaminer((r) => ({ ...r, email: e.target.value }));
                setErrors((er) => ({ ...er, externalEmail: "" }));
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all hover:border-slate-300 focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/15"
            />
            {errors.externalEmail && <p className="mt-1.5 text-xs font-medium text-rose-600">{errors.externalEmail}</p>}
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
            <span className="font-semibold text-slate-700">دانشگاه / سازمان:</span>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="radio"
                name="extUnivMode"
                className="accent-brand-600"
                checked={externalExaminer.universityMode === "list"}
                onChange={() => {
                  setExternalExaminer((r) => ({
                    ...r,
                    universityMode: "list",
                    universityName: "",
                  }));
                  setErrors((er) => ({ ...er, externalUniversity: "" }));
                }}
              />
              انتخاب از فهرست
            </label>
            <label className="inline-flex cursor-pointer items-center gap-1.5">
              <input
                type="radio"
                name="extUnivMode"
                className="accent-brand-600"
                checked={externalExaminer.universityMode === "custom"}
                onChange={() => {
                  setExternalExaminer((r) => ({
                    ...r,
                    universityMode: "custom",
                    universityId: "",
                  }));
                  setErrors((er) => ({ ...er, externalUniversity: "" }));
                }}
              />
              در فهرست نیست (ورود دستی)
            </label>
          </div>

          {externalExaminer.universityMode === "list" ? (
            <select
              value={externalExaminer.universityId}
              onChange={(e) => {
                setExternalExaminer((r) => ({ ...r, universityId: e.target.value }));
                setErrors((er) => ({ ...er, externalUniversity: "" }));
              }}
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 outline-none transition-all hover:border-slate-300 focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/15"
            >
              <option value="">انتخاب دانشگاه</option>
              {universities.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
          ) : (
            <div>
              <input
                value={externalExaminer.universityName}
                onChange={(e) => {
                  setExternalExaminer((r) => ({ ...r, universityName: e.target.value }));
                  setErrors((er) => ({ ...er, externalUniversity: "" }));
                }}
                placeholder="مثلاً: پژوهشگاه دانش‌های بنیادی"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition-all hover:border-slate-300 focus:border-brand-500 focus:bg-white focus:ring-2 focus:ring-brand-500/15"
              />
              <p className="mt-1.5 text-xs text-slate-500">
                کارشناس آموزش پیش از تأیید درخواست، این نام را به فهرست دانشگاه‌ها متصل می‌کند.
              </p>
            </div>
          )}
          {errors.externalUniversity && (
            <p className="text-xs font-medium text-rose-600">{errors.externalUniversity}</p>
          )}
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="rounded-xl bg-brand-600 px-7 py-3 text-sm font-semibold text-white shadow-sm shadow-brand-900/15 transition hover:bg-brand-700 disabled:opacity-50"
      >
        {saving ? "در حال ارسال..." : "ذخیره و ارسال مجدد"}
      </button>
    </form>
  );
}