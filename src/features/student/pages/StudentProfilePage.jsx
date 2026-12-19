import { Field, TextInput } from "../../../components/ui/Field.jsx";
import { Select } from "../../../components/ui/Select.jsx";
import { InfoGrid } from "../../profile/components/InfoGrid.jsx";
import { ProfileShell } from "../../profile/components/ProfileShell.jsx";
import { DEGREE_LEVEL_LABELS } from "../../../lib/constants.js";
import { validateStudentProfile } from "../../../lib/validation.js";
import { reference } from "../../../services/api.js";

// توابع ثابتِ سطح ماژول (ProfileShell به ثابت بودن loadLookups نیاز دارد)
const loadLookups = async (p) => ({
  orientations: await reference.orientations(p.fieldId),
});

const toForm = (p) => ({
  firstName: p.firstName ?? "",
  lastName: p.lastName ?? "",
  phone: p.phone ?? "",
  email: p.email ?? "",
  orientationId: p.orientationId == null ? "" : String(p.orientationId),
});

// فقط فیلدهای قابل‌ویرایش ارسال می‌شود (کدملی، کد دانشجویی، رشته و ... فقط توسط کارشناس تغییر می‌کند)
const buildPayload = (d) => ({
  firstName: d.firstName,
  lastName: d.lastName,
  phone: d.phone,
  email: d.email,
  orientationId: d.orientationId,
});

function renderView(p) {
  return (
    <>
      <InfoGrid
        title="اطلاعات شخصی:"
        items={[
          { label: "نام", value: p.firstName },
          { label: "نام خانوادگی", value: p.lastName },
          { label: "کدملی", value: p.nationalCode, ltr: true },
          { label: "شماره تلفن", value: p.phone, ltr: true },
          { label: "ایمیل دانشگاهی", value: p.email, ltr: true },
          { label: "نام کاربری", value: p.username, ltr: true },
        ]}
      />
      <hr className="border-slate-200" />
      <InfoGrid
        title="اطلاعات تحصیلی:"
        items={[
          { label: "کد دانشجویی", value: p.studentCode, ltr: true },
          { label: "نام دانشگاه", value: p.universityName },
          { label: "رشته", value: p.fieldName },
          { label: "مقطع", value: DEGREE_LEVEL_LABELS[p.degreeLevel] ?? p.degreeLevel },
          { label: "گرایش تحصیلی", value: p.orientationName },
          { label: "سال ورود", value: p.entryYear, ltr: true },
        ]}
      />
    </>
  );
}

function renderForm({ form, errors, isSubmitted, handleChange, lookups }) {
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
            label="ایمیل دانشگاهی"
            error={errors.email}
            required
            hint="name@university.ac.ir"
            isSubmitted={isSubmitted}
          >
            <TextInput name="email" value={form.email} onChange={handleChange} dir="ltr" />
          </Field>
        </div>
      </div>
      <hr className="border-slate-200" />
      <div>
        <h3 className="mb-4 text-sm font-bold text-slate-700">اطلاعات تحصیلی:</h3>
        <div className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
          {/* گرایش برای دانشجو اختیاری است */}
          <Field label="گرایش تحصیلی" error={errors.orientationId} isSubmitted={isSubmitted}>
            <Select
              name="orientationId"
              value={form.orientationId}
              onChange={handleChange}
              options={lookups.orientations ?? []}
            />
          </Field>
        </div>
        <p className="mt-2 text-xs text-slate-400">
          کدملی، کد دانشجویی، نام کاربری، دانشگاه، رشته، مقطع و سال ورود قابل ویرایش نیستند؛
          برای تغییر آن‌ها با کارشناس آموزش تماس بگیرید.
        </p>
      </div>
    </>
  );
}

export function StudentProfilePage() {
  return (
    <ProfileShell
      loadLookups={loadLookups}
      toForm={toForm}
      validate={validateStudentProfile}
      buildPayload={buildPayload}
      renderView={renderView}
      renderForm={renderForm}
    />
  );
}