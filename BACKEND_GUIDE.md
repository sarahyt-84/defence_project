# راهنمای کامل پیاده‌سازی بک‌اند (گام‌های ۶ تا ۹)

این سند قرارداد دقیق API، ساختار داده، قوانین منطق کسب‌وکار، دیتابیس و امنیت مورد نیاز فرانت‌اند را برای تکمیل بخش‌های **۶ تا ۹** سامانه ثبت و هماهنگی زمان دفاع پایان‌نامه (ASP.NET Core + MySQL) مشخص می‌کند.

---

## استانداردهای مشترک

- **احراز هویت**: هدر `Authorization: Bearer <token>` روی همه‌ی مسیرها به‌جز مسیرهای عمومی (`/auth/*`, `/lookups/*`, `/invitations/{token}*`).
- **فرمت تاریخ**:
  - تاریخ بدون ساعت (مثل بازه‌ی پیشنهادی): `yyyy-MM-dd`
  - تاریخ و ساعت (زمان‌های آزاد، تاریخچه، انقضا، زمان نهایی): ISO 8601 UTC (مثل `2026-12-25T09:00:00Z`)
- **فرمت خطا**:
  ```json
  {
    "message": "پیام خطای فارسی خوانا برای کاربر",
    "errors": {
      "FieldName": ["پیام خطای فیلد"]
    }
  }
  ```
- **کدهای وضعیت استاندارد**: `400` اعتبارسنجی، `401` نشست نامعتبر/منقضی، `403` عدم دسترسی نقش، `404` یافت نشد، `409` تعارض وضعیت (مثلاً اقدام روی درخواستی که قبلاً تغییر کرده).
- **وضعیت‌های درخواست (۷ وضعیت یکپارچه)**:
  `pending_expert` | `pending_professors` | `needs_revision` | `pending_student_approval` | `pending_final_expert` | `approved` | `rejected_by_expert`
- **وضعیت‌های عضو تیم علمی (۶ وضعیت)**:
  `pending_response` | `pending_time` | `time_recorded` | `rejected` | `incompatible` | `replaced`
- **نقش‌های تیم علمی**:
  `supervisor` | `advisor` | `internal_examiner` | `external_examiner`

> **نکته هماهنگی با گام ۴ و ۵**: صفحات دانشجو (`MyRequestsPage`, `DefenseRequestDetailPage`) در کد فعلی وضعیت‌های PascalCase (`Submitted`, `NeedsRevision`, ...) و نقش `internal_referee` را چک می‌کنند؛ توصیه می‌شود بک‌اند و فرانت‌اند یک قرارداد واحد (snake_case بالا) داشته باشند.

---

## گام ۶: اعلان‌ها و پایان‌نامه‌های مرتبط استاد

### ۱. `GET /professor/collaboration-requests` (نقش: `professor`)
درخواست‌هایی را برمی‌گرداند که کارشناس آن‌ها را تأیید کرده (`pending_professors`) و استاد جاری در تیم علمی آن‌ها وضعیت `pending_response` دارد. **اگر استاد در یک درخواست چند نقش داشته باشد، یک آیتم با آرایه‌ی `roles` برگردد.**

**پاسخ `200 OK`**:
```json
[
  {
    "requestId": 12,
    "title": "تشخیص آتش با یادگیری عمیق",
    "thesisCode": "987654321",
    "abstract": "چکیده...",
    "studentName": "سارا حیات‌بخش",
    "roles": ["supervisor", "internal_examiner"],
    "defenseStartDate": "2027-01-10",
    "defenseEndDate": "2027-01-20",
    "memberStatus": "pending_response"
  }
]
```

### ۲. `POST /professor/collaboration-requests/{requestId}/accept` (نقش: `professor`)
- **قانون امنیتی حیاتی**: اگر استاد **داخلی** (`isExternal == false`) باشد و `isVerified == false`، خطای `403` برگردانید («ابتدا باید هویت شما توسط کارشناس احراز شود»). **داور خارجی معاف است.**
- تمام ردیف‌های `scientific_team` این استاد روی همین درخواست را از `pending_response` به `pending_time` تغییر دهید (یک پاسخ برای همه‌ی نقش‌ها).
- رویداد را در `history` و لاگ امنیتی ثبت کنید.
- اعلان برای دانشجو بسازید.

### ۳. `POST /professor/collaboration-requests/{requestId}/reject` (نقش: `professor`)
- **بدنه**: `{ "reason": "دلیل حداقل ۵ کاراکتر" }`
- همه‌ی ردیف‌های این استاد در این درخواست → `rejected` با ذخیره `reason`.
- وضعیت درخواست → `needs_revision`.
- اعلان همراه با دلیل رد برای دانشجو ثبت شود.
- لاگ امنیتی ثبت شود.

### ۴. `GET /professor/theses` (نقش: `professor`)
لیست پایان‌نامه‌هایی که استاد همکاری در آن‌ها را پذیرفته (`pending_time` یا `time_recorded`).

**پاسخ `200 OK`**:
```json
[
  {
    "requestId": 12,
    "title": "تشخیص آتش با یادگیری عمیق",
    "studentName": "سارا حیات‌بخش",
    "studentCode": "40213200022",
    "fieldName": "مهندسی کامپیوتر",
    "degreeLevel": "کارشناسی ارشد",
    "abstract": "چکیده...",
    "roles": ["supervisor"],
    "defenseStartDate": "2027-01-10",
    "defenseEndDate": "2027-01-20",
    "memberStatus": "pending_time",
    "freeTimes": [
      { "start": "2027-01-12T09:00:00Z", "end": "2027-01-12T11:00:00Z" }
    ]
  }
]
```

### ۵. `POST /professor/theses/{requestId}/free-times` (نقش: `professor`)
- **بدنه**: `{ "slots": [{ "start": "ISO", "end": "ISO" }] }`
- **اعتبارسنجی سمت سرور**:
  - حداقل یک اسلات، `start < end`.
  - همه‌ی اسلات‌ها درون `[defenseStartDate, defenseEndDate]` باشند.
  - هم‌پوشانی نداشته باشند.
  - فقط وقتی استاد در وضعیت `pending_time` یا `time_recorded` است مجاز باشد (در صورت `incompatible` / `rejected` → `409`).
- اسلات‌های قبلی این استاد برای همین درخواست جایگزین شده و وضعیت او → `time_recorded`.
- **محاسبه اشتراک زمانی**: اگر **تمام اعضای فعال (غیر `replaced`)** تیم وضعیت `time_recorded` داشتند:
  - اشتراک همه‌ی بازه‌های زمانی را محاسبه کنید (مثلاً گرانولاریتی ۳۰ یا ۶۰ دقیقه‌ای).
  - اگر ≥۱ زمان مشترک وجود داشت: اسلات‌های مشترک ذخیره شوند، وضعیت درخواست → `pending_student_approval` و اعلان به دانشجو ارسال شود.
  - اگر هیچ زمان مشترکی وجود نداشت: وضعیت درخواست → `needs_revision` و به کارشناس و دانشجو اطلاع‌رسانی شود.

### ۶. `POST /professor/theses/{requestId}/incompatible` (نقش: `professor`)
- **بدنه**: `{ "reason": "دلیل حداقل ۵ کاراکتر" }`
- این **رد همکاری نیست**! وضعیت عضو → `incompatible` با ذخیره `reason`.
- وضعیت درخواست → `needs_revision`.
- اعلان به دانشجو برای اصلاح بازه زمانی.
- **نکته**: وقتی دانشجو بازه را تغییر می‌دهد و درخواست دوباره تأیید می‌شود، تأیید همکاری اساتید قبلی حفظ شده اما `freeTimes` قبلی آن‌ها باطل می‌شود تا در بازه‌ی جدید مجدداً زمان ثبت کنند (`time_recorded` → `pending_time`).

---

## گام ۷: انتخاب زمان مشترک (دانشجو) + نهایی‌سازی و صورت‌جلسه (کارشناس)

### ۱. `GET /defense-requests/my` (افزودن `commonSlots`)
برای درخواست‌هایی که وضعیت آن‌ها `pending_student_approval` است، آرایه‌ی `commonSlots` را برگردانید:
```json
{
  "id": 12,
  "title": "...",
  "status": "pending_student_approval",
  "team": [{ "id": 1, "name": "...", "roles": ["supervisor"], "status": "time_recorded" }],
  "commonSlots": [
    { "id": "slot_1", "start": "2027-01-14T10:00:00Z", "end": "2027-01-14T12:00:00Z" }
  ]
}
```

### ۲. `POST /defense-requests/{id}/select-slot` (نقش: `student`)
- **بدنه**: `{ "slotId": "slot_1" }`
- بررسی کنید درخواست متعلق به همین دانشجو و در وضعیت `pending_student_approval` باشد (`409` در غیر این صورت).
- بررسی کنید `slotId` در `commonSlots` همان درخواست باشد.
- زمان انتخابی در درخواست ذخیره شود، وضعیت → `pending_final_expert`.
- اعلان برای کارشناس ایجاد شود.

### ۳. `GET /expert/defenses?tab=pending_final|approved` (نقش: `expert`)
- `pending_final`: درخواست‌های `pending_final_expert`.
- `approved`: درخواست‌های نهایی‌شده (`approved`).

**پاسخ `200 OK`**:
```json
[
  {
    "id": 12,
    "title": "...",
    "studentName": "سارا حیات‌بخش",
    "studentCode": "40213200022",
    "finalStart": "2027-01-14T10:00:00Z",
    "finalEnd": "2027-01-14T12:00:00Z",
    "location": "تالار دفاع ۲",
    "team": [{ "id": 1, "name": "دکتر ...", "roles": ["supervisor"] }],
    "minutes": {
      "version": 1,
      "fileUrl": "https://api.example.com/files/minutes-12-v1.pdf",
      "uploadedAt": "2027-01-14T14:00:00Z"
    }
  }
]
```

### ۴. `POST /expert/defenses/{id}/finalize` (نقش: `expert`)
- **بدنه**: `{ "location": "دانشکده مهندسی، تالار دفاع شماره ۲" }`
- بررسی وضعیت `pending_final_expert`.
- ذخیره `location`، تغییر وضعیت → `approved`.
- ایجاد اعلان (و ایمیل) برای دانشجو و همه‌ی اعضای فعال تیم علمی.
- ثبت در تقویم دفاع‌ها و لاگ امنیتی.

### ۵. `POST /expert/defenses/{id}/minutes` (نقش: `expert`, `multipart/form-data`)
- فیلد فایل: `file` (فقط PDF، بررسی magic bytes و حداکثر حجم مثلاً 10MB).
- ذخیره امن فایل خارج از webroot (با نام تصادفی UUID)، ثبت در جدول `defense_minutes` با افزایش `version` (`max+1`), `uploaded_by`, `uploaded_at`.
- بازگرداندن شیء `minutes` جدید (`{ version, fileUrl, uploadedAt }`).
- **امنیت**: مسیر دانلود فایل باید احراز هویت شده و مجاز برای دانشجو همان دفاع، تیم علمی همان دفاع، کارشناس و مدیر باشد.

---

## گام ۸: دعوت داور خارجی + تقویم استاد + دفاع‌های من

### ۱. ایجاد دعوت پس از تأیید کارشناس (`POST /expert/requests/{id}/approve`)
برای هر عضو `external_examiner` در درخواست:
- اگر ایمیل مدعو از قبل حساب کاربری دارد → حساب را مستقیم متصل کنید (`professor_id` پر شود)، دعوت ثبت‌نام نسازید و فقط اعلان عادی بفرستید.
- اگر حساب ندارد → توکن تصادفی حداقل **۳۲ بایت** (`RandomNumberGenerator.GetBytes(32)`) بسازید، **فقط هش SHA-256 آن** را در دیتابیس ذخیره کنید (هرگز توکن خام ذخیره نشود!).
- لینک ایمیل: `{FRONTEND_URL}/register/invited/{rawToken}`
- هنگام اصلاح درخواست: اگر داور خارجی عوض شده بود، دعوت قبلی `revoked` شود و پس از تأیید مجدد کارشناس فقط برای داور جدید دعوت ارسال شود.

### ۲. `GET /expert/invitations?status=all|sent|accepted|expired|revoked&search=` (نقش: `expert`)
```json
[
  {
    "id": 5,
    "inviteeName": "دکتر رضایی",
    "inviteeEmail": "rezaei@other.ac.ir",
    "universityName": "دانشگاه صنعتی شریف",
    "thesisTitle": "...",
    "sentAt": "2027-01-01T08:00:00Z",
    "expiresAt": "2027-01-08T08:00:00Z",
    "status": "sent"
  }
]
```

### ۳. `POST /expert/invitations/{id}/resend` (نقش: `expert`)
- لینک و هش قبلی باطل می‌شود، توکن جدید ۳۲ بایتی ساخته و هش جدید + `sentAt`/`expiresAt` جدید ذخیره و ایمیل مجدداً ارسال می‌شود.
- ثبت در لاگ امنیتی.

### ۴. `POST /expert/invitations/{id}/revoke` (نقش: `expert`)
- وضعیت → `revoked` و توکن دیگر معتبر نیست.
- ثبت در لاگ امنیتی.

### ۵. `GET /invitations/{token}` (عمومی)
- هش `token` ورودی را با دیتابیس مقایسه کنید.
- اگر یافت نشد / `revoked` / `accepted` / منقضی شده → `404` یا `410` با پیام فارسی دقیق.
- **پاسخ `200 OK`**:
  ```json
  {
    "inviteeName": "دکتر رضایی",
    "email": "rezaei@other.ac.ir",
    "universityName": "دانشگاه صنعتی شریف",
    "thesisTitle": "..."
  }
  ```

### ۶. `POST /invitations/{token}/register` (عمومی)
- اعتبارسنجی مجدد توکن در یک تراکنش (یک‌بارمصرف!).
- **بدنه**: `{ firstName, lastName, nationalCode?, academicRank, orientationId, phone, username, password }`
- ایمیل و دانشگاه **حتماً از رکورد دعوت** خوانده شوند (نه از بدنه کاربر!).
- الزام ایمیل دانشگاهی و گروه آموزشی (`department`) برای داور خارجی برداشته شود.
- ساخت کاربر با نقش سیستمی `professor` و پرچم `isExternal = true`، اتصال `professor_id` به رکورد `scientific_team` مربوطه، تغییر وضعیت دعوت → `accepted`.

### ۷. `GET /professor/calendar` (نقش: `professor`)
همه‌ی دفاع‌های نهایی‌شده (`approved`) که استاد عضو فعال تیم علمی آن‌هاست:
```json
[
  {
    "id": 12,
    "title": "...",
    "studentName": "سارا حیات‌بخش",
    "roles": ["supervisor"],
    "finalStart": "2027-01-14T10:00:00Z",
    "finalEnd": "2027-01-14T12:00:00Z",
    "location": "تالار دفاع ۲"
  }
]
```

### ۸. `GET /defense-requests/defenses` (نقش: `student`)
همه‌ی دفاع‌های نهایی‌شده (`approved`) متعلق به دانشجوی جاری:
```json
[
  {
    "id": 12,
    "title": "...",
    "thesisCode": "987654321",
    "status": "approved",
    "finalStart": "2027-01-14T10:00:00Z",
    "finalEnd": "2027-01-14T12:00:00Z",
    "location": "تالار دفاع ۲",
    "team": [{ "id": 1, "name": "دکتر ...", "roles": ["supervisor"] }],
    "minutes": { "version": 1, "fileUrl": "..." }
  }
]
```

---

## گام ۹: سیستم اعلان کامل، فراموشی رمز، پنل مدیر و آماده‌سازی استقرار

### ۱. سیستم اعلان کامل (دانشجو و استاد)
- `GET /notifications/unread-count` → `{ "count": 3 }`
- `GET /notifications?unreadOnly=false` →
  ```json
  [
    {
      "id": 101,
      "title": "تأیید درخواست دفاع",
      "message": "درخواست شما توسط کارشناس تأیید و برای اساتید ارسال شد.",
      "requestId": 12,
      "isRead": false,
      "createdAt": "2027-01-05T10:20:00Z"
    }
  ]
  ```
- `POST /notifications/{id}/read` → علامت‌گذاری یک اعلان (فقط اگر متعلق به کاربر جاری است).
- `POST /notifications/read-all` → علامت‌گذاری همه‌ی اعلان‌های کاربر جاری.

### ۲. فراموشی و بازیابی رمز عبور
- `POST /auth/forgot-password` — بدنه: `{ "email": "..." }`
  - **همیشه پاسخ `200 OK` یکسان برگردانید** تا وجود/عدم‌وجود ایمیل لو نرود.
  - در صورت وجود حساب: توکن تصادفی ۳۲ بایتی (هش SHA-256 در جدول `password_reset_tokens` با انقضای ۳۰ دقیقه‌ای) ساخته و ایمیل `{FRONTEND_URL}/reset-password?token={rawToken}` ارسال شود.
- `POST /auth/reset-password` — بدنه: `{ "token": "...", "password": "..." }`
  - بررسی هش توکن، منقضی نبودن و استفاده نشدن.
  - هش کردن رمز جدید (Argon2id یا bcrypt/PBKDF2)، باطل کردن توکن، باطل کردن نشست‌های قبلی کاربر و ثبت در لاگ امنیتی.

### ۳. پنل مدیر (نقش: `admin`)
- `GET /admin/users?role=&active=&search=&page=1&pageSize=20`:
  ```json
  {
    "items": [
      {
        "id": 1,
        "fullName": "علی رضایی",
        "username": "student1",
        "email": "ali@uni.ac.ir",
        "systemRole": "student",
        "isActive": true,
        "createdAt": "2026-11-01T10:00:00Z"
      }
    ],
    "total": 120
  }
  ```
- `POST /admin/users/{id}/status` — بدنه: `{ "isActive": false }`
  - کاربر غیرفعال نباید بتواند لاگین کند و توکن فعلی‌اش هم باید در middleware رد شود (`401`).
  - مدیر نباید بتواند حساب خودش را غیرفعال کند.
- `GET /admin/monitoring`:
  ```json
  {
    "stats": {
      "studentsCount": 140,
      "professorsCount": 32,
      "pendingVerificationsCount": 4,
      "activeRequestsCount": 19,
      "scheduledDefensesCount": 8,
      "pendingInvitationsCount": 3
    },
    "recentLogs": [
      {
        "id": 501,
        "at": "2027-01-14T10:00:00Z",
        "action": "تأیید نهایی دفاع",
        "actorName": "سعید نوری",
        "details": "درخواست #12 — تالار دفاع ۲"
      }
    ]
  }
  ```

---

## تغییرات دیتابیس (MySQL)

- **`notifications`**: `id`, `user_id`, `title`, `message`, `request_id (nullable)`, `is_read`, `created_at`
- **`scientific_team`** (تکمیل ستون‌های دعوت و وضعیت): `status (6 values)`, `reject_reason`, `invitee_name`, `invitee_email`, `invitee_university_id (nullable)`, `invitee_university_text (nullable)`, `invite_token_hash (nullable)`, `invite_status`, `invite_sent_at`, `invite_expires_at`, `invite_accepted_at`
- **`professor_free_times`**: `id`, `defense_request_id`, `professor_id`, `start_at`, `end_at`, `created_at`
- **`common_slots`**: `id`, `defense_request_id`, `start_at`, `end_at`, `is_selected`
- **`defense_minutes`**: `id`, `defense_request_id`, `file_path`, `version`, `uploaded_by`, `uploaded_at`
- **`password_reset_tokens`**: `id`, `user_id`, `token_hash`, `expires_at`, `used_at`
- **`audit_logs`**: `id`, `actor_user_id`, `action`, `target_type`, `target_id`, `details`, `created_at`

---

## چک‌لیست امنیت و استقرار (Deployment)

1. **متغیرهای محیطی فرانت‌اند**: تنظیم `VITE_API_URL=https://api.yourdomain.ir` هنگام `npm run build` (مقدار پیش‌فرض در `.env.example` موجود است).
2. **SPA Fallback**: روی Nginx / Apache / Cloudflare همه‌ی مسیرها به `index.html` هدایت شوند تا مسیرهایی مثل `/register/invited/:token` و `/reset-password` بعد از refresh خطای 404 ندهند.
3. **CORS**: فقط دامنه واقعی فرانت‌اند مجاز باشد (نه `*`).
4. **HTTPS**: ارتباط فرانت و بک فقط روی HTTPS؛ هدرهای امنیتی (`HSTS`, `X-Content-Type-Options: nosniff`).
5. **لاگ امنیتی**: ثبت رویدادهای مهم (تأیید/رد درخواست، تغییر زمان، ارسال مجدد/لغو دعوت داور خارجی، بارگذاری صورت‌جلسه، تغییر وضعیت کاربر، بازیابی رمز).
6. **آپلود فایل**: اعتبارسنجی پسوند + MIME + magic bytes فایل PDF، محدودیت حجم، ذخیره خارج از پوشه عمومی وب‌سرور.
7. **توکن‌ها**: استفاده از هش SHA-256 برای توکن دعوت و توکن بازیابی رمز، انقضای مشخص، یک‌بارمصرف بودن و Rate Limiting روی `/auth/*` و `/invitations/*`.
