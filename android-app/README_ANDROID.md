# ELAPPRO — Electrical Design & Simulation (Native Android · Kotlin & Jetpack Compose)
**Powered by Eng Mohammad**

مشروع Android أصلي ومستقل لتطبيق **ELAPPRO** مبني باستخدام **Kotlin + Jetpack Compose + Material 3 + Room SQLite**، ويحافظ على كافة ميزات محرر المخططات الكهربائية 2D ومحرك المحاكاة ومكتبة الرموز الشاملة وتصدير PDF مع إبقاء نسخة الويب كما هي دون تعديل.

## البنية المعمارية (Architecture)
- **Kotlin + Jetpack Compose (`MainActivity.kt`, `SimulatorScreen.kt`)**: واجهة كاملة بدون شريط متصفح (Edge-to-Edge)، تدعم الهواتف والتابلت والأجهزة القابلة للطي، مع دعم اللمس المتعدد (Pinch to Zoom & Pan) وزر الرجوع الأصلي.
- **تخزين محلي دائم وآمن (`AppDatabase.kt`, `ProjectEntity.kt`, `ProjectDao.kt`)**: قاعدة بيانات **Room SQLite** بوضع WAL مع `allowBackup=true` وعدم استخدام `fallbackToDestructiveMigration` لضمان عدم فقدان مشاريع المستخدم أبداً عند تحديث التطبيق أو العمل بدون إنترنت.
- **تصدير PDF وملفات المخططات (`NativeExportManager.kt`)**: حفظ مباشر بصيغ PDF (A4–A0) وPNG وSVG وJSON داخل مجلد `Downloads/ELAPPRO/` مع إشعار فتح ومشاركة فوري عبر `FileProvider` ودعم الطباعة المباشرة `PrintManager`.
- **أيقونة ELAPPRO المعتمدة**: Adaptive Vector Icon (`mipmap-anydpi-v26/ic_launcher.xml`) + نسخة عالية الدقة جاهزة لمتجر Google Play في `play-store-assets/`.
- **تحديث المحتوى الأوفلاين**: جميع ملفات محرك الرسم والمحاكاة مدمجة أوفلاين في `app/src/main/assets/www/`.

---

## 1. مزامنة أحدث تعديلات المحرر إلى مشروع Android
من المجلد الرئيسي للمشروع:
```bash
npm run sync:android
```

## 2. بناء ملف APK للتثبيت المباشر على الهاتف
افتح مجلد `android-app` في **Android Studio** أو نفّذ من داخل `android-app/`:
```bash
# نسخة تجريبية للتثبيت السريع (Debug APK)
gradle assembleDebug

# نسخة إصدار نهائية (Release APK)
gradle assembleRelease
```
مسار الملف الناتج:
`android-app/app/build/outputs/apk/release/app-release.apk`

## 3. بناء نسخة Google Play بصيغة AAB
1. انسخ `keystore.properties.example` إلى `keystore.properties` وأضف بيانات مفتاح التوقيع الخاص بك (`release-key.jks`).
2. نفّذ الأمر:
```bash
gradle bundleRelease
```
مسار حزمة المتجر الناتجة:
`android-app/app/build/outputs/bundle/release/app-release.aab`

## 4. البناء التلقائي عبر GitHub Actions
يوجد ملف سير عمل جاهز في `.github/workflows/build-android.yml` يقوم تلقائياً ببناء وتحميل ملفي **APK** و**AAB** عند رفعه على GitHub دون الحاجة لتثبيت Android Studio محلياً.
