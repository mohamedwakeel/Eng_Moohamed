import React, { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Share,
  ShieldCheck,
  Smartphone,
  Store,
  X,
} from 'lucide-react';
import { AppLanguage } from '../sim/types';
import { ELAPPRO_PRO_PRICE_LABEL, ELAPPRO_PRO_SKU } from '../utils/subscription';
import { ElapproLogoMark } from './ElapproLogo';

interface InstallAndPlayModalProps {
  open: boolean;
  lang: AppLanguage;
  isInstallable: boolean;
  isInstalled: boolean;
  isNativeAndroid: boolean;
  isIOS: boolean;
  onInstallApp: () => Promise<boolean>;
  onClose: () => void;
}

const ANDROID_PACKAGE_ID = 'com.engmohammad.electricalsimulator';

export const InstallAndPlayModal: React.FC<InstallAndPlayModalProps> = ({
  open,
  lang,
  isInstallable,
  isInstalled,
  isNativeAndroid,
  isIOS,
  onInstallApp,
  onClose,
}) => {
  const isEn = lang === 'en';
  const [activeTab, setActiveTab] = useState<'install' | 'play'>('install');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [installing, setInstalling] = useState(false);

  if (!open) return null;

  const privacyPolicyUrl =
    typeof window !== 'undefined' && window.location.origin.startsWith('http')
      ? `${window.location.origin}/privacy-policy.html`
      : 'https://ais-pre-kky7bkyt256hne7qaorqbc-103310909257.europe-west2.run.app/privacy-policy.html';

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((cur) => (cur === key ? null : cur)), 1800);
    } catch {
      // Clipboard fallback ignored if restricted
    }
  };

  const handleInstallClick = async () => {
    setInstalling(true);
    try {
      await onInstallApp();
    } finally {
      setInstalling(false);
    }
  };

  const playFields = [
    {
      key: 'package',
      labelAr: 'معرّف التطبيق (Android Package ID)',
      labelEn: 'Android Application / Package ID',
      value: ANDROID_PACKAGE_ID,
    },
    {
      key: 'sku',
      labelAr: 'معرّف منتج الدفع في Google Play (Product ID / SKU)',
      labelEn: 'Google Play Billing Product ID (SKU)',
      value: ELAPPRO_PRO_SKU,
    },
    {
      key: 'price',
      labelAr: 'سعر النسخة الكاملة ELAPPRO PRO',
      labelEn: 'ELAPPRO PRO Full Version Price',
      value: `${ELAPPRO_PRO_PRICE_LABEL} USD`,
    },
    {
      key: 'privacy',
      labelAr: 'رابط سياسة الخصوصية الجاهز (Privacy Policy URL)',
      labelEn: 'Live Privacy Policy URL',
      value: privacyPolicyUrl,
    },
  ];

  return (
    <div
      dir={isEn ? 'ltr' : 'rtl'}
      className="no-print fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-2xl bg-[#141519] border border-[#2b2e39] shadow-2xl text-slate-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-4 py-3.5 border-b border-[#252832] bg-[#181920]">
          <div className="flex items-center gap-2.5 min-w-0">
            <ElapproLogoMark size={30} className="shrink-0" />
            <div className="min-w-0">
              <h2 className="text-sm font-extrabold text-white truncate">
                {isEn ? 'Install ELAPPRO & Google Play Setup' : 'تثبيت ELAPPRO والنشر على Google Play'}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {isEn
                  ? 'Direct App Install + Google Play Console & Billing Config'
                  : 'تثبيت مباشر على جهازك + بيانات ربط الدفع والنشر في Google Play'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-[#252833] cursor-pointer"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-3 pb-0">
          <button
            type="button"
            onClick={() => setActiveTab('install')}
            className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
              activeTab === 'install'
                ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
                : 'bg-[#1a1c24] border-[#272a35] text-slate-300 hover:bg-[#222530]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5 shrink-0" />
            <span>{isEn ? 'Install on Device' : 'تثبيت على جهازي'}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('play')}
            className={`py-2 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 border transition-colors cursor-pointer ${
              activeTab === 'play'
                ? 'bg-emerald-600/20 border-emerald-500/50 text-emerald-300'
                : 'bg-[#1a1c24] border-[#272a35] text-slate-300 hover:bg-[#222530]'
            }`}
          >
            <Store className="w-3.5 h-3.5 shrink-0" />
            <span>{isEn ? 'Google Play & Billing' : 'نشر وربط Google Play'}</span>
          </button>
        </div>

        <div className="p-4 space-y-4">
          {activeTab === 'install' ? (
            <>
              {isInstalled ? (
                <div className="rounded-xl bg-emerald-950/35 border border-emerald-500/40 p-4 flex items-start gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs">
                    <div className="font-bold text-emerald-200">
                      {isNativeAndroid
                        ? isEn
                          ? 'Running as Native Android App'
                          : 'التطبيق يعمل بنسخة Android الأصلية'
                        : isEn
                          ? 'ELAPPRO is Installed on This Device'
                          : 'تم تثبيت تطبيق ELAPPRO على جهازك بنجاح'}
                    </div>
                    <p className="text-slate-300 leading-relaxed">
                      {isEn
                        ? 'Your circuits are saved locally and the simulator works in standalone full-screen mode even without internet.'
                        : 'مشاريعك محفوظة محلياً والتطبيق يعمل بوضع الشاشة الكاملة وحتى بدون اتصال بالإنترنت.'}
                    </p>
                  </div>
                </div>
              ) : isInstallable ? (
                <div className="rounded-xl bg-[#191b23] border border-emerald-500/35 p-4 space-y-3">
                  <div className="space-y-1">
                    <h3 className="text-sm font-bold text-white">
                      {isEn ? '1-Tap Direct Installation Ready' : 'جاهز للتثبيت المباشر على جهازك الآن'}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      {isEn
                        ? 'Install ELAPPRO to your home screen as a fast standalone app with offline simulation and local project storage.'
                        : 'ثبّت ELAPPRO مباشرة على الشاشة الرئيسية لهاتفك أو حاسوبك كتطبيق مستقل يعمل بسرعة كاملة ويدعم العمل بدون إنترنت.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={installing}
                    onClick={handleInstallClick}
                    className="w-full py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-extrabold flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Download className="w-4 h-4" />
                    <span>
                      {installing
                        ? isEn
                          ? 'Opening Installer...'
                          : 'جاري فتح نافذة التثبيت...'
                        : isEn
                          ? 'Install ELAPPRO App Now'
                          : 'تثبيت تطبيق ELAPPRO الآن'}
                    </span>
                  </button>
                </div>
              ) : isIOS ? (
                <div className="rounded-xl bg-[#191b23] border border-[#2c303c] p-4 space-y-2.5 text-xs">
                  <div className="font-bold text-white flex items-center gap-2">
                    <Share className="w-4 h-4 text-emerald-400" />
                    <span>{isEn ? 'Install on iPhone / iPad (Safari)' : 'التثبيت على iPhone / iPad (متصفح Safari)'}</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-300 leading-relaxed">
                    <li>
                      {isEn
                        ? 'Tap the Share button at the bottom of Safari.'
                        : 'اضغط على زر المشاركة (Share) أسفل متصفح Safari.'}
                    </li>
                    <li>
                      {isEn
                        ? 'Scroll down and tap "Add to Home Screen", then tap "Add".'
                        : 'اختر «إضافة إلى الشاشة الرئيسية / Add to Home Screen» ثم اضغط «إضافة».'}
                    </li>
                  </ol>
                </div>
              ) : (
                <div className="rounded-xl bg-[#191b23] border border-[#2c303c] p-4 space-y-2.5 text-xs">
                  <div className="font-bold text-white flex items-center gap-2">
                    <Download className="w-4 h-4 text-emerald-400" />
                    <span>{isEn ? 'Install on Android / Chrome' : 'التثبيت على هاتف Android (Chrome)'}</span>
                  </div>
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-300 leading-relaxed">
                    <li>
                      {isEn
                        ? 'Open ELAPPRO in Google Chrome outside the preview frame.'
                        : 'افتح رابط التطبيق في متصفح Google Chrome على هاتفك.'}
                    </li>
                    <li>
                      {isEn
                        ? 'Tap the browser menu (⋮) and choose "Install app" or "Add to Home screen".'
                        : 'اضغط قائمة المتصفح (⋮) بالأعلى واختر «تثبيت التطبيق / Install app» ليظهر كأيقونة ELAPPRO على هاتفك.'}
                    </li>
                  </ol>
                </div>
              )}

              <div className="rounded-xl bg-[#181920] border border-[#252832] p-3.5 flex items-center justify-between gap-3">
                <div className="text-xs text-slate-300">
                  {isEn
                    ? 'Want to publish ELAPPRO on Google Play Store & collect $9.90 payments?'
                    : 'هل تريد نشر ELAPPRO على متجر Google Play وربط حساب استلام أرباح 9.90$؟'}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTab('play')}
                  className="shrink-0 px-3 py-1.5 rounded-lg bg-[#232632] hover:bg-[#2c303f] text-emerald-300 text-[11px] font-bold cursor-pointer"
                >
                  {isEn ? 'View Play Setup' : 'عرض بيانات النشر'}
                </button>
              </div>
            </>
          ) : (
            <>
              {/* Exact Google Play Console Identifiers (1-Click Copy) */}
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-200">
                  {isEn
                    ? 'Connected App & Billing Identifiers (Already Built into ELAPPRO)'
                    : 'بيانات الربط المبرمجة مسبقاً داخل التطبيق (اضغط للنسخ)'}
                </div>
                {playFields.map((field) => (
                  <div
                    key={field.key}
                    className="rounded-xl bg-[#191b23] border border-[#282b36] p-2.5 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[10.5px] text-slate-400">
                        {isEn ? field.labelEn : field.labelAr}
                      </div>
                      <div dir="ltr" className="text-xs font-mono text-emerald-300 font-semibold truncate mt-0.5">
                        {field.value}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleCopy(field.key, field.value)}
                      className="shrink-0 px-2.5 py-1.5 rounded-lg bg-[#232632] hover:bg-[#2d3140] text-slate-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                    >
                      {copiedKey === field.key ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{isEn ? 'Copied' : 'تم النسخ'}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Copy' : 'نسخ'}</span>
                        </>
                      )}
                    </button>
                  </div>
                ))}
              </div>

              {/* Step-by-step Play Console Merchant & Billing Linking */}
              <div className="rounded-xl bg-[#191b23] border border-[#282b36] p-3.5 space-y-2.5 text-xs">
                <div className="font-bold text-white">
                  {isEn
                    ? 'Steps to Publish & Connect Your Google Play Payout Account'
                    : 'خطوات النشر وربط حساب الدفع في Google Play Console'}
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-slate-300 leading-relaxed">
                  <li>
                    {isEn
                      ? 'Sign in to Google Play Console (play.google.com/console) and link your Google Payments Merchant Profile & bank account under Setup → Payments profile.'
                      : 'سجّل الدخول إلى حسابك في Google Play Console، ومن «الإعداد ← ملف الدفع» اربط حسابك البنكي كملف تاجر (Merchant Profile) لاستلام أرباح المبيعات.'}
                  </li>
                  <li>
                    {isEn
                      ? `Create your app with Package ID "${ANDROID_PACKAGE_ID}" and paste the Privacy Policy URL above.`
                      : `أنشئ تطبيقاً جديداً باسم ELAPPRO ومعرّف الحزمة ${ANDROID_PACKAGE_ID} وأضف رابط سياسة الخصوصية أعلاه.`}
                  </li>
                  <li>
                    {isEn
                      ? `Under Monetize → Products (In-app products or Subscriptions), create Product ID "${ELAPPRO_PRO_SKU}" priced at $9.90 USD and click Activate.`
                      : `من «تحقيق الربح ← المنتجات داخل التطبيق أو الاشتراكات» أنشئ منتجاً بالمعرّف الدقيق ${ELAPPRO_PRO_SKU} بسعر 9.90$ ثم اضغط تفعيل.`}
                  </li>
                  <li>
                    {isEn
                      ? 'Build the signed app-release.aab (via Android Studio or the included GitHub Actions workflow) and upload it to Google Play Console.'
                      : 'استخرج ملف app-release.aab الموقّع (عبر Android Studio أو عبر GitHub Actions الجاهز داخل المشروع) وارفعه في إصدار الإنتاج على Google Play.'}
                  </li>
                </ol>
              </div>

              {/* Security & External Links */}
              <div className="rounded-xl bg-amber-950/20 border border-amber-500/30 p-3 flex items-start gap-2.5 text-[11px] text-amber-200/90 leading-relaxed">
                <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                <span>
                  {isEn
                    ? 'For your financial security, never enter bank credentials or Google Play signing keys inside the app. Link payouts directly inside Google Play Console.'
                    : 'حفاظاً على أمانك المالي، لا تُدخل بيانات حسابك البنكي أو مفاتيح توقيع المتجر داخل التطبيق؛ بل اربطها مباشرة داخل لوحة Google Play Console الرسمية.'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={privacyPolicyUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-lg bg-[#222530] hover:bg-[#2c303e] text-slate-200 text-xs font-bold flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{isEn ? 'Preview Privacy Policy' : 'معاينة سياسة الخصوصية'}</span>
                </a>
                <a
                  href="https://play.google.com/console"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-emerald-200 text-xs font-bold flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Google Play Console</span>
                </a>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
