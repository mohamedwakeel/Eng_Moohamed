# دليل نشر تطبيق ELAPPRO على Google Play Console

## 1. بيانات التطبيق الرسمية
- **اسم التطبيق (App Name):** `ELAPPRO - Electrical Simulator`
- **معرّف الحزمة (Package ID):** `com.engmohammad.electricalsimulator`
- **العلامة الفرعية:** `Electrical Design & Simulation — Powered by Eng Mohammad`
- **الإصدار الأول:** `versionCode = 1`, `versionName = 1.0.0`
- **الحد الأدنى والمستهدف:** `minSdk = 26 (Android 8.0)` · `targetSdk = 35 (Android 15)`

---

## 2. نصوص المتجر الجاهزة للنسخ (Store Listing)

### الوصف المختصر — العربية (80 حرف كحد أقصى)
`رسم ومحاكاة الدوائر الكهربائية والصناعية 2D بمعيار IEC مع تصدير PDF`

### Short Description — English (80 chars max)
`2D IEC/ANSI electrical schematic CAD editor & real-time industrial simulator.`

### الوصف الكامل — العربية
```text
ELAPPRO — Electrical Design & Simulation (Powered by Eng Mohammad)

بيئة هندسية متكاملة لرسم وتصميم ومحاكاة الدوائر الكهربائية والصناعية ثنائية الأبعاد (2D) بدقة عالية وبمعيار IEC 60617 وANSI/IEEE على الهاتف والتابلت.

أبرز المميزات:
• محرر مخططات كهربائية احترافي 2D مع لوحة رسم داكنة دقيقة وتكبير/تصغير باللمس المتعدد (Pinch to Zoom & Pan).
• محرك محاكاة كهربائية حي: تشغيل المحركات (DOL، عكس حركة، ستار دلتا)، الكونتاكتورات، الأوفرلود الحراري، القواطع، المؤقتات الزمنية، الحساسات، PLC، VFD، البادئ الناعم، وATS.
• كشف تلقائي للأعطال (القصر الكهربائي، فقدان الفاز، عكس الفازات، زيادة التيار).
• إدارة المشاريع مع حفظ تلقائي محلي دائم (Room SQLite) يعمل بدون إنترنت.
• تصدير مخططات PDF متجهية متعددة الصفحات مع جدول المعلومات الهندسي، وتصدير PNG وSVG وJSON.
• 50% من الرموز والأدوات الأساسية مجانية بالكامل، ويمكن فتح النسخة الكاملة ELAPPRO PRO (100% من الأدوات والرموز) باشتراك عبر Google Play بسعر 9.90$.
```

### Full Description — English
```text
ELAPPRO — Electrical Design & Simulation (Powered by Eng Mohammad)

A professional 2D electrical schematic CAD editor and real-time circuit simulator built for electrical engineers, technicians, and students.

Key Features:
• Precision 2D IEC 60617 & ANSI/IEEE electrical symbol library on a crisp dark CAD canvas with multi-touch Pinch-to-Zoom and Pan.
• Live electrical simulation engine: DOL, Forward/Reverse, Star-Delta starters, contactors, thermal overload relays, MCB/MCCB/RCCB breakers, timers, sensors, PLC, VFD, Soft Starters, Generators, and ATS.
• Built-in fault diagnostics: short-circuit detection, single-phasing, phase reversal, and overcurrent breaker trips.
• Permanent offline project storage (Room SQLite) with automatic saving.
• Multi-page vector PDF Studio export with title blocks, plus PNG, SVG, and JSON backup export.
• 50% of core classic-control tools and symbols are free forever. Unlock 100% of industrial symbols and Pro CAD tools with ELAPPRO PRO ($9.90) via Google Play Billing.
```

---

## 3. إعداد الدفع عبر Google Play Console ($9.90)
1. داخل **Google Play Console** افتح تطبيقك ثم انتقل إلى **Monetize with Play → Products**.
2. أنشئ منتج **Subscription (اشتراك)** أو **In-app product (شراء داخل التطبيق)** بالمعرّف الدقيق التالي:
   - **Product ID:** `elappro_pro_full_990`
   - **السعر (Price):** `$9.90` USD
   - **الاسم:** `ELAPPRO PRO — Full Version`
3. اضغط **Activate** لتفعيل المنتج. (الكود في `GooglePlayBillingManager.kt` يدعم تلقائياً كلاً من `SUBS` و`INAPP` بنفس المعرّف `elappro_pro_full_990`).

---

## 4. تجهيز وتوقيع ملف المتجر (app-release.aab)

### الطريقة أ — عبر Android Studio (الأسرع على جهازك)
1. أنشئ مفتاح التوقيع (`Build → Generate Signed App Bundle / APK → Android App Bundle`).
2. اختر مجلد `android-app` وأنشئ ملف `release-key.jks` واحفظ كلمة المرور بأمان.
3. سيخرج ملف `android-app/app/build/outputs/bundle/release/app-release.aab` جاهزاً للرفع المباشر.

### الطريقة ب — بناء تلقائي عبر GitHub Actions (بدون تثبيت Android Studio)
1. ارفع المشروع على مستودع GitHub.
2. أنشئ مفتاح التوقيع (`keytool -genkey -v -keystore release-key.jks -keyalg RSA -keysize 2048 -validity 10000 -alias elappro`) وحوّله إلى Base64.
3. أضف الأسرار التالية في `Settings → Secrets → Actions`:
   - `KEYSTORE_BASE64`
   - `KEYSTORE_PASSWORD`
   - `KEY_ALIAS`
   - `KEY_PASSWORD`
4. شغّل Workflow باسم **Build Android APK & Signed Google Play AAB** وحمّل ملف `app-release.aab` الجاهز للرفع.

---

## 5. متطلبات Google Play الإلزامية قبل النشر
- **رابط سياسة الخصوصية (Privacy Policy URL):** متوفر جاهزاً في `/privacy-policy.html` على رابط موقع تطبيقك.
- **نموذج أمان البيانات (Data Safety):**
  - لا يجمع التطبيق بيانات شخصية أو يشاركها مع أطراف ثالثة.
  - عمليات الدفع تتم عبر Google Play Billing فقط.
- **أيقونة المتجر (512×512):** متوفرة في `android-app/play-store-assets/app_icon_hi_res.jpg`.
- **لقطات الشاشة (Screenshots):** التقط 4–6 صور واضحة للوحة الرسم والمكتبة والمحاكاة ونافذة PDF من الهاتف والتابلت (16:9 أو 9:16) وصورة غلاف **Feature Graphic (1024×500)**.
- **الاختبار المغلق (Closed Testing):** لحسابات المطورين الشخصية الجديدة على Google Play، ارفع ملف `app-release.aab` أولاً في مسار **Closed Testing** مع 12 مختبراً لمدة 14 يوماً ثم قدّمه للنشر العام **Production**.
