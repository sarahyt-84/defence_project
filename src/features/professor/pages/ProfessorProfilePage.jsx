import { Field, TextInput } from "../../../components/ui/Field.jsx";
import { Select } from "../../../components/ui/Select.jsx";
import { InfoGrid } from "../../profile/components/InfoGrid.jsx";
import { ProfileShell } from "../../profile/components/ProfileShell.jsx";
import {
  ACADEMIC_RANKS,
  ACADEMIC_RANK_LABELS,
  VERIFICATION_STATUS,
  VERIFICATION_STATUS_LABELS,
} from "../../../lib/constants.js";
import { validateProfessorProfile } from "../../../lib/validation.js";
import { reference } from "../../../services/api.js";

const RANK_OPTIONS = Object.values(ACADEMIC_RANKS).map((value) => ({
  id: value,
  name: ACADEMIC_RANK_LABELS[value],
}));

// توابع ثابتِ سطح ماژول (ProfileShell به ثابت بودن loadLookups نیاز دارد)
const loadLookups = async () => ({ orientations: await reference.orientations() });

const toForm = (p) => ({
  firstName: p.firstName ?? "",
  lastName: p.lastName ?? "",
  phone: p.phone ?? "",
  email: p.email ?? "",
  academicRank: p.academicRank ?? "",
  department: p.department ?? "",
  orientationId: p.orientationId == null ? "" : String(p.orientationId),
});

const validate = (data, p) => validateProfessorProfile(data, { isExternal: p.isExternal });

// فقط فیلدهای قابل‌ویرایش؛ داور خارجی گروه آموزشی ندارد
const buildPayload = (d, p) => ({
  firstName: d.firstName,
  lastName: d.lastName,
  phone: d.phone,
  email: d.email,
  academicRank: d.academicRank,
  orientationId: d.orientationId,
  ...(p.isExternal ? {} : { department: d.department }),
});

function VerificationBadge({ status }) {
  const verified = status === VERIFICATION_STATUS.VERIFIED;
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-medium ${
        verified ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"
      }`}
    >
      {VERIFICATION_STATUS_LABELS[status] ?? status}
    </span>
  );
}

function renderView(p) {
  const scientific = [
    { label: "مرتبه علمی", value: ACADEMIC_RANK_LABELS[p.academicRank] ?? p.academicRank },
    { label: "گرایش تحصیلی", value: p.orientationName },
  ];
  if (p.isExternal) {
    scientific.push({ label: "دانشگاه/سازمان", value: p.universityName });
  } else {
    scientific.push(
      { label: "گروه آموزشی", value: p.department },
      { label: "نام دانشگاه", value: p.universityName },
      {
        label: "وضعیت احراز هویت",
        value: <VerificationBadge status={p.verificationStatus} />,
      }
    );
  }

  return (
    <>
      <InfoGrid
        title="اطلاعات شخصی:"
        items={[
          { label: "نام", value: p.firstName },
          { label: "نام خانوادگی", value: p.lastName },
          { label: "کدملی", value: p.nationalCode, ltr: true },
          { label: "شماره تلفن", value: p.phone, ltr: true },
          { label: "ایمیل", value: p.email, ltr: true },
          { label: "نام کاربری", value: p.username, ltr: true },
        ]}
      />
      <hr className="border-slate-200" />
      <InfoGrid title="اطلاعات علمی:" items={scientific} />
    </>
  );
}

function renderForm({ form, errors, isSubmitted, handleChange, lookups, profile }) {
  return (
    <>
      <div>
        <h3 className="mb-4 text-sm font-bold text-slate-700">اطلاعات شخصی:</h3>
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          <Field label="نام" error={errors.firstName} required isSubmitted={isSubmitted}>
            <TextInput name="firstName" value={form.firstName} onChange={handleChange} />
          </Field>
          <Field label="نام خانوادگی" error={errors.lastName} required isSubmitted={isSubmitted}>
            <TextInput name="lastName" value={form.lastName} onChange={handleChange} />
          </Field>
          <Field label="شماره تلفن" error={errors.phone} required isSubmitted={isSubmitted}>
            <TextInput name="phone" value={form.phone} onChange={handleChange} dir="ltr" placeholder="09123456789" />
          </Field>
          <Field
            label={profile.isExternal ? "ایمیل" : "ایمیل دانشگاهی"}
            error={errors.email}
            required
            hint={profile.isExternal ? undefined : "name@university.ac.ir"}
            isSubmitted={isSubmitted}
          >
            <TextInput name="email" value={form.email} onChange={handleChange} dir="ltr" />
          </Field>
        </div>
      </div>
      <hr className="border-slate-200" />
      <div>
        <h3 className="mb-4 text-sm font-bold text-slate-700">اطلاعات علمی:</h3>
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          <Field label="مرتبه علمی" error={errors.academicRank} required isSubmitted={isSubmitted}>
            <Select name="academicRank" value={form.academicRank} onChange={handleChange} options={RANK_OPTIONS} />
          </Field>
          {!profile.isExternal && (
            <Field label="گروه آموزشی" error={errors.department} required isSubmitted={isSubmitted}>
              <TextInput name="department" value={form.department} onChange={handleChange} />
            </Field>
          )}
          {/* گرایش برای استاد اجباری است */}
          <Field label="گرایش تحصیلی" error={errors.orientationId} required isSubmitted={isSubmitted}>
            <Select
              name="orientationId"
              value={form.orientationId}
              onChange={handleChange}
              options={lookups.orientations ?? []}
            />
          </Field>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          کدملی، نام کاربری و دانشگاه قابل ویرایش نیستند؛ برای تغییر آن‌ها با کارشناس آموزش
          تماس بگیرید.
        </p>
      </div>
    </>
  );
}

export function ProfessorProfilePage() {
  return (
    <ProfileShell
      loadLookups={loadLookups}
      toForm={toForm}
      validate={validate}
      buildPayload={buildPayload}
      renderView={renderView}
      renderForm={renderForm}
    />
  );
}