import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { defenseRequests, reference, professors } from "../../../services/api.js";
import { useToast } from "../../../components/layout/ToastProvider.jsx";
import { Loading } from "../../../components/ui/Loading.jsx";
import { ErrorBox } from "../../../components/ui/ErrorBox.jsx";

const TEAM_ROLES = [
  { value: "supervisor", label: "استاد راهنما" },
  { value: "advisor", label: "استاد مشاور" },
  { value: "internal_referee", label: "داور داخلی" },
];

const toId = (v) =>
  v === "" || v == null ? null : /^\d+$/.test(String(v)) ? Number(v) : v;

const emptyMember = () => ({ role: "supervisor", professorId: "" });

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

  const [team, setTeam] = useState([emptyMember()]);
  const [externalReferee, setExternalReferee] = useState({
    name: "",
    email: "",
    universityId: "",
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

        setForm({
          thesisCode: req.thesisCode || "",
          title: req.title || "",
          abstract: req.abstract || "",
          keywords: Array.isArray(req.keywords) ? req.keywords.join(", ") : (req.keywords || ""),
          fieldId: req.fieldId != null ? String(req.fieldId) : "",
          orientationId: req.orientationId != null ? String(req.orientationId) : "",
          defenseStartDate: req.defenseStartDate || req.defenseDate || "",
          defenseEndDate: req.defenseEndDate || "",
        });

        if (Array.isArray(req.team) && req.team.length > 0) {
          setTeam(
            req.team.map((m) => ({
              role: m.role || "supervisor",
              professorId: m.professorId != null ? String(m.professorId) : "",
            }))
          );
        } else {
          setTeam([emptyMember()]);
        }

        if (req.externalReferee) {
          setExternalReferee({
            name: req.externalReferee.name || "",
            email: req.externalReferee.email || "",
            universityId:
              req.externalReferee.universityId != null
                ? String(req.externalReferee.universityId)
                : "",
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
      // فقط وقتی کاربر رشته را عوض می‌کند، گرایش پاک شود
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
  };
  const addMember = () => setTeam((list) => [...list, emptyMember()]);
  const removeMember = (index) =>
    setTeam((list) => list.filter((_, i) => i !== index));

  const validate = () => {
    const er = {};
    if (!form.thesisCode.trim()) er.thesisCode = "کد پایان‌نامه الزامی است.";
    if (!form.title.trim()) er.title = "عنوان پایان‌نامه الزامی است.";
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

    const supervisors = team.filter((m) => m.role === "supervisor" && m.professorId);
    if (supervisors.length === 0) er.team = "حداقل یک استاد راهنما انتخاب کنید.";

    const ids = team
      .map((m) => `${m.role}:${m.professorId}`)
      .filter((x) => !x.endsWith(":"));
    if (new Set(ids).size !== ids.length) er.team = "اعضای تیم تکراری هستند.";

    if (externalReferee.name || externalReferee.email || externalReferee.universityId) {
      if (!externalReferee.name.trim()) er.externalName = "نام داور خارجی الزامی است.";
      if (!externalReferee.email.trim()) er.externalEmail = "ایمیل داور خارجی الزامی است.";
      if (!externalReferee.universityId) er.externalUniversity = "دانشگاه داور خارجی الزامی است.";
    }

    setErrors(er);
    return Object.keys(er).length === 0;
  };

  const buildPayload = () => {
    const teamPayload = team
      .filter((m) => m.professorId)
      .map((m) => ({ role: m.role, professorId: toId(m.professorId) }));

    const payload = {
      thesisCode: form.thesisCode.trim(),
      title: form.title.trim(),
      abstract: form.abstract.trim() || null,
      keywords: form.keywords
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean),
      fieldId: toId(form.fieldId),
      orientationId: form.orientationId ? toId(form.orientationId) : null,
      defenseStartDate: form.defenseStartDate || null,
      defenseEndDate: form.defenseEndDate || null,
      team: teamPayload,
    };

    if (externalReferee.name || externalReferee.email || externalReferee.universityId) {
      payload.externalReferee = {
        name: externalReferee.name.trim(),
        email: externalReferee.email.trim(),
        universityId: toId(externalReferee.universityId),
      };
    }
    return payload;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (saving) return;
    if (!validate()) return;

    setSaving(true);
    try {
      const payload = buildPayload();
      await defenseRequests.update(id, payload);
      await defenseRequests.submit(id);
      success("درخواست اصلاح و ارسال مجدد شد.");
      navigate(`/student/requests/${id}`);
    } catch (err) {
      toastError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loading />;
  if (loadError) return <ErrorBox message={loadError} />;

  return (
    <form onSubmit={handleSave} className="max-w-3xl space-y-6">
      <h1 className="text-2xl font-extrabold text-slate-800">اصلاح و ارسال مجدد درخواست</h1>

      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">کد پایان‌نامه</label>
          <input
            name="thesisCode"
            value={form.thesisCode}
            onChange={handleChange}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
          {errors.thesisCode && <p className="mt-1 text-xs text-red-600">{errors.thesisCode}</p>}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">عنوان پایان‌نامه</label>
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
          {errors.title && <p className="mt-1 text-xs text-red-600">{errors.title}</p>}
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">چکیده</label>
          <textarea
            name="abstract"
            value={form.abstract}
            onChange={handleChange}
            rows={4}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-slate-700">کلمات کلیدی (با کاما جدا کنید)</label>
          <input
            name="keywords"
            value={form.keywords}
            onChange={handleChange}
            className="w-full rounded-lg border border-slate-300 px-3 py-2"
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">رشته</label>
            <select
              name="fieldId"
              value={form.fieldId}
              onChange={handleFieldChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="">انتخاب رشته</option>
              {fields.map((f) => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
            {errors.fieldId && <p className="mt-1 text-xs text-red-600">{errors.fieldId}</p>}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">گرایش</label>
            <select
              name="orientationId"
              value={form.orientationId}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="">انتخاب گرایش</option>
              {orientations.map((o) => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">تاریخ شروع بازه پیشنهادی</label>
            <input
              type="date"
              name="defenseStartDate"
              value={form.defenseStartDate}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
            {errors.defenseStartDate && <p className="mt-1 text-xs text-red-600">{errors.defenseStartDate}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">تاریخ پایان بازه پیشنهادی</label>
            <input
              type="date"
              name="defenseEndDate"
              value={form.defenseEndDate}
              onChange={handleChange}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
            {errors.defenseEndDate && <p className="mt-1 text-xs text-red-600">{errors.defenseEndDate}</p>}
          </div>
        </div>
      </div>

      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-slate-800">تیم علمی</h2>
          <button
            type="button"
            onClick={addMember}
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            افزودن عضو
          </button>
        </div>

        {team.map((m, idx) => (
          <div key={idx} className="grid gap-3 sm:grid-cols-[180px_1fr_auto]">
            <select
              value={m.role}
              onChange={(e) => updateMember(idx, { role: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2"
            >
              {TEAM_ROLES.map((r) => (
                <option key={r.value} value={r.value}>{r.label}</option>
              ))}
            </select>
            <select
              value={m.professorId}
              onChange={(e) => updateMember(idx, { professorId: e.target.value })}
              className="rounded-lg border border-slate-300 px-3 py-2"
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
              className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
            >
              حذف
            </button>
          </div>
        ))}
        {errors.team && <p className="text-xs text-red-600">{errors.team}</p>}
      </div>

      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="text-lg font-bold text-slate-800">داور خارجی (اختیاری)</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">نام</label>
            <input
              value={externalReferee.name}
              onChange={(e) => setExternalReferee((r) => ({ ...r, name: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
            {errors.externalName && <p className="mt-1 text-xs text-red-600">{errors.externalName}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">ایمیل</label>
            <input
              type="email"
              value={externalReferee.email}
              onChange={(e) => setExternalReferee((r) => ({ ...r, email: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            />
            {errors.externalEmail && <p className="mt-1 text-xs text-red-600">{errors.externalEmail}</p>}
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-slate-700">دانشگاه</label>
            <select
              value={externalReferee.universityId}
              onChange={(e) => setExternalReferee((r) => ({ ...r, universityId: e.target.value }))}
              className="w-full rounded-lg border border-slate-300 px-3 py-2"
            >
              <option value="">انتخاب دانشگاه</option>
              {universities.map((u) => (
                <option key={u.id} value={u.id}>{u.name}</option>
              ))}
            </select>
            {errors.externalUniversity && <p className="mt-1 text-xs text-red-600">{errors.externalUniversity}</p>}
          </div>
        </div>
      </div>

      <button
        type="submit"
        disabled={saving}
        className="rounded-lg bg-brand-600 px-6 py-2.5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
      >
        {saving ? "در حال ارسال..." : "ذخیره و ارسال مجدد"}
      </button>
    </form>
  );
}