# Ehab ATS — منصة السير الذاتية الذكية والمعتمدة (Monorepo)

منصة احترافية متكاملة لإنشاء وتطوير وإدارة السير الذاتية المتوافقة بنسبة 100% مع أنظمة الفرز الآلي (ATS)، ومخصصة لسوق العمل السعودي والخليجي باللغتين العربية والإنجليزية.

---

## 🏛️ هيكل المشروع (Monorepo Architecture)

```
Ehab-ATS/
├── frontend/             # تطبيق React 18 + TypeScript + Vite للواجهة الأمامية
│   ├── src/              # المكونات، القوالب، فاحص ATS، وعميل API
│   ├── public/           # الأيقونات والخطوط وملفات PWA
│   └── package.json
│
├── api/                  # دوال Vercel Serverless Functions الخادمة الآمنة
│   ├── auth.ts           # المصادقة والجلسات المشفرة
│   ├── clients.ts        # إدارة العملاء
│   ├── resumes.ts        # إدارة السير الذاتية والإصدارات
│   ├── ai.ts             # وسيط الذكاء الاصطناعي الخادمي
│   └── health.ts         # فحص صحة النظام
│
├── shared/               # الأنواع والمخططات المشتركة
│   ├── types.ts          # واجهات TypeScript المشتركة
│   └── validation.ts     # مخططات التحقق الصارمة Zod
│
├── database/             # قاعدة البيانات والترحيل
│   ├── schema.sql        # المخطط الكامل للجداول
│   ├── migrations/       # ترحيلات SQL المتسلسلة
│   └── migrate.ts        # أداة تشغيل والرجوع عن الـ Migrations
│
├── tests/                # حزمة الاختبارات الأمنية المؤتمتة
│   └── security.test.mjs
│
├── .github/workflows/    # خطوط الأتمتة CI/CD وفحص الأمان
│   └── ci.yml
│
├── vercel.json           # إعدادات النشر على Vercel والرؤوس الأمنية
├── .env.example          # نموذج متغيرات البيئة
├── README.md             # دليل التشغيل والنشر
└── SECURITY.md           # سياسة الأمان وتدوير المفاتيح
```

---

## 🚀 1. التثبيت والتشغيل المحلي (Local Development)

### المتطلبات الأساسية:
- **Node.js**: الإصدار `18.x` أو `20.x` أو أحدث.
- **npm**: الإصدار `9.x` أو أحدث.

### خطوات التثبيت:
```bash
# 1. استنساخ المستودع
git clone https://github.com/ehab6847-commits/Ehab-ATS.git
cd Ehab-ATS

# 2. تثبيت الحزم للمشروع بالكامل
npm install
cd frontend && npm install && cd ..

# 3. إعداد ملف البيئة المحلي (اختياري للتطوير)
cp .env.example .env
```

### أوامر التشغيل:
```bash
# تشغيل خادم التطوير الشامل:
npm run dev

# تشغيل واجهة React فقط:
npm run dev:frontend

# تشغيل الفحوصات والاختبارات الأمنية:
npm test

# فحص الأنواع (TypeScript Typecheck):
npm run typecheck

# بناء المشروع للإنتاج:
npm run build
```

---

## 🗄️ 2. إدارة قاعدة البيانات والترحيل (Database & Migrations)

يدعم النظام قواعد بيانات SQL المتوافقة (Cloudflare D1, SQLite, PostgreSQL, Turso):

```bash
# تشغيل الترحيل وتطبيق أحدث التحديثات (Migrate UP):
npm run migrate

# الرجوع عن الترحيل الأخير (Rollback / Migrate DOWN):
npm run migrate:down
```

---

## 🔑 3. إعداد متغيرات البيئة في Vercel (Environment Variables)

توجه إلى لوحة تحكم مشروعك في Vercel: **Project Settings > Environment Variables** وأضف المتغيرات التالية:

| اسم المتغير | الوصف | مثال لقيمة وهمية |
| :--- | :--- | :--- |
| `ADMIN_KEY` | مفتاح دخول المدير العام الأساسي (Super Admin) | `Secr3t_Adm1n_Key_2026_x9#` |
| `SESSION_SECRET` | مفتاح تشفير HMAC لجلسات الكوكيز (32+ حرف عشوائي) | `c9f8a3b2e1d04765a8e9f2b1c3d4e5f6` |
| `AI_PROVIDER_API_KEY` | مفتاح API لمزود الذكاء الاصطناعي (DeepSeek) | `sk-xxxxxxxxxxxxxxxxxxxxxxxx` |
| `GEMINI_API_KEY` | مفتاح API لخدمة Google Gemini السحابية | `AIzaxxxxxxxxxxxxxxxxxxxxxxxx` |
| `ALLOWED_ORIGINS` | النطاقات المسموح لها بالاتصال عبر CORS | `https://ehab-ats.vercel.app` |
| `DATABASE_URL` | رابط الاتصال بقاعدة البيانات السحابية | `postgres://user:pass@host/db` |

---

## ☁️ 4. طريقة النشر على Vercel (Vercel Deployment)

1. تأكد من رفع الفرع إلى المستودع:
   ```bash
   git push origin security/vercel-fullstack-hardening
   ```
2. قم بربط مستودع GitHub في Vercel.
3. يتم بناء الواجهة تلقائياً باستخدام:
   - **Build Command**: `cd frontend && npm install && npm run build`
   - **Output Directory**: `frontend/dist`
   - **Serverless API**: تكتشف Vercel مجلد `/api` وتشغله تلقائياً كـ Serverless Functions.

---

## 🛡️ 5. معايير الأمان الدفاعية (Security Hardening)

- **HttpOnly Cookies**: تخزين الجلسات في كوكيز آمنة ومشفرة غير قابلة للوصول عبر JavaScript لمنع هجمات XSS.
- **PBKDF2 Password Hashing**: تشفير كلمات المرور باستخدام 100,000 تكرار مع ملح فريد لكل حساب.
- **Server-side RBAC**: حظر أي وصول غير مصرح للمختصين إلى وظائف الإدارة.
- **Rate Limiting**: حماية مسارات تسجيل الدخول والذكاء الاصطناعي من هجمات القوة الغاشمة (Brute-force).
- **Zod Validation**: فحص وتطهير كافة المدخلات لمنع حقن النصوص البرمجية والاستعلامات.
