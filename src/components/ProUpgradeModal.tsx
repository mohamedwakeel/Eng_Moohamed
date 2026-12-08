import React, { useState } from 'react';
import {
  Check,
  Crown,
  Info,
  Loader2,
  Lock,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import { AppLanguage } from '../sim/types';
import { getAndroidBridge } from '../utils/androidBridge';
import {
  ELAPPRO_PRO_SKU,
  getProDisplayPrice,
  ProLockPrompt,
  ProSubscriptionState,
} from '../utils/subscription';
import { ElapproLogoMark } from './ElapproLogo';

interface ProUpgradeModalProps {
  open: boolean;
  lang: AppLanguage;
  subscription: ProSubscriptionState;
  prompt: ProLockPrompt | null;
  billingNotice?: string | null;
  onClose: () => void;
  onActivatePro: (source: 'google_play' | 'web_checkout' | 'preview') => void;
  onRevertToFree: () => void;
}

/** Crisp Google Play vector mark */
const GooglePlayMark: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M3.6 2.3A1.6 1.6 0 0 0 3 3.6v16.8a1.6 1.6 0 0 0 .6 1.3l9.2-9.7L3.6 2.3z"
    />
    <path
      fill="#34A853"
      d="M16.1 8.6L12.8 12l3.3 3.4 3.9-2.2c.9-.5.9-1.9 0-2.4l-3.9-2.2z"
    />
    <path
      fill="#FBBC04"
      d="M3.6 21.7c.4.3 1 .4 1.6.1l10.9-6.4-3.3-3.4-9.2 9.7z"
    />
    <path
      fill="#EA4335"
      d="M16.1 8.6L5.2 2.2c-.6-.3-1.2-.2-1.6.1l9.2 9.7 3.3-3.4z"
    />
  </svg>
);

export const ProUpgradeModal: React.FC<ProUpgradeModalProps> = ({
  open,
  lang,
  subscription,
  prompt,
  billingNotice,
  onClose,
  onActivatePro,
  onRevertToFree,
}) => {
  const [waitingGooglePlay, setWaitingGooglePlay] = useState(false);

  if (!open) return null;
  const isEn = lang === 'en';
  const bridge = getAndroidBridge();
  const hasNativeGoogleBilling = Boolean(bridge && typeof bridge.purchaseProSku === 'function');
  const priceLabel = getProDisplayPrice();

  const freeHighlights = isEn
    ? [
        '30 core Classic Control & 3-phase symbols (50%)',
        'Live real-time electrical simulation engine',
        'Orthogonal wiring, zoom, pan & rotate 90°',
        'Project manager & automatic offline saving',
      ]
    : [
        '30 رمزاً أساسياً للتحكم الكلاسيكي والقدرة (50%)',
        'محرك المحاكاة الكهربائية الحية بالكامل',
        'توصيل الأسلاك والتكبير والتحريك والتدوير 90°',
        'إدارة المشاريع والحفظ التلقائي المستمر',
      ];

  const proHighlights = isEn
    ? [
        'All 100% of symbols: PLC, VFD, Soft Starter, ATS, Generator, Sensors & Electronics',
        'Multi-Page Vector PDF Studio Export & Title Blocks',
        'Unlimited Multi-Sheet Schematics & Sheet Duplication',
        'Custom 2D Component & Symbol Editor + Full Datasheets',
        'PNG, SVG & JSON Export + Measure, Box, Notes & Auto-Align',
        'IEC 60617 + ANSI/IEEE Dual Standard Switching',
      ]
    : [
        'فتح 100% من الرموز: PLC، VFD، البادئ الناعم، ATS، المولدات، الحساسات والإلكترونيات',
        'تصدير PDF متجهي متعدد الصفحات مع جدول المعلومات الكامل',
        'إنشاء ونسخ صفحات مخططات متعددة داخل المشروع الواحد',
        'محرر المكونات المخصصة 2D + موسوعة القطع والمواصفات الكاملة',
        'تصدير PNG وSVG وJSON + أدوات القياس والإطارات والملاحظات والمحاذاة',
        'التبديل الكامل بين معيار IEC 60617 ومعيار ANSI/IEEE',
      ];

  const handleGooglePlaySubscribe = () => {
    if (hasNativeGoogleBilling && bridge?.purchaseProSku) {
      setWaitingGooglePlay(true);
      const launched = bridge.purchaseProSku(ELAPPRO_PRO_SKU);
      window.setTimeout(() => setWaitingGooglePlay(false), 2500);
      if (launched) return;
    }
    // Web preview simulation of Google Play Billing activation
    onActivatePro('google_play');
  };

  const handleRestoreGooglePlay = () => {
    if (hasNativeGoogleBilling && bridge?.restoreProPurchases) {
      setWaitingGooglePlay(true);
      bridge.restoreProPurchases();
      window.setTimeout(() => setWaitingGooglePlay(false), 2000);
      return;
    }
    onActivatePro('google_play');
  };

  return (
    <div
      className="no-print fixed inset-0 z-[70] flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        dir={isEn ? 'ltr' : 'rtl'}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl rounded-xl bg-[#16171d] border border-[#2d303c] shadow-2xl overflow-hidden flex flex-col max-h-[92dvh]"
      >
        {/* Top Header */}
        <div className="px-5 py-4 bg-[#121317] border-b border-[#262830] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
              <ElapproLogoMark size={26} />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold tracking-wide text-white truncate">
                  ELAPPRO <span className="text-amber-400">PRO</span>
                </h2>
                <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-400/40 text-amber-300 text-[10px] font-mono-num font-bold">
                  {priceLabel}
                </span>
              </div>
              <p className="text-[11px] text-neutral-400 truncate">
                {isEn
                  ? 'Google Play Billing · Full Version Unlock · Powered by Eng Mohammad'
                  : 'الدفع الآمن عبر Google Play · النسخة الكاملة 100% · Powered by Eng Mohammad'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'إغلاق'}
            className="p-1.5 rounded-lg bg-[#20222a] hover:bg-[#2a2d37] text-neutral-300 cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Context Banner when triggered by clicking a locked tool or symbol */}
          {prompt && !subscription.isPro && (
            <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-400/35 flex items-start gap-2.5">
              <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <div className="min-w-0">
                <div className="text-xs font-bold text-amber-200">
                  {isEn ? prompt.titleEn : prompt.titleAr}
                </div>
                <p className="text-[11px] text-neutral-300 mt-0.5 leading-relaxed">
                  {isEn
                    ? prompt.detailEn ||
                      `This feature is part of the 50% PRO engineering suite. Subscribe via Google Play (${priceLabel}) to unlock all tools and symbols.`
                    : prompt.detailAr ||
                      `هذه الميزة ضمن الـ 50% المدفوعة في النسخة الاحترافية. اشترك عبر Google Play مقابل ${priceLabel} لفتح جميع الأدوات والرموز.`}
                </p>
              </div>
            </div>
          )}

          {/* Live Google Play Billing Status Feedback */}
          {billingNotice && (
            <div className="p-2.5 rounded-lg bg-[#1d222c] border border-sky-500/35 flex items-start gap-2 text-[11px] text-sky-200">
              <Info className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" />
              <span>{billingNotice}</span>
            </div>
          )}

          {/* Active Pro Status Banner */}
          {subscription.isPro && (
            <div className="p-3.5 rounded-lg bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <Crown className="w-5 h-5 text-emerald-400 shrink-0" />
                <div>
                  <div className="text-xs font-bold text-emerald-200">
                    {isEn ? 'ELAPPRO PRO Active via Google Play' : 'اشتراك ELAPPRO PRO مفعل عبر Google Play'}
                  </div>
                  <div className="text-[11px] text-neutral-300">
                    {isEn
                      ? '100% of electrical symbols, PDF export, and CAD tools are unlocked.'
                      : 'جميع الرموز الكهربائية (100%) وتصدير PDF وكافة الأدوات الاحترافية مفعّلة.'}
                  </div>
                </div>
              </div>
              {!hasNativeGoogleBilling && (
                <button
                  type="button"
                  onClick={onRevertToFree}
                  className="px-2.5 py-1.5 rounded-md bg-[#20222a] hover:bg-[#2a2d37] border border-[#343846] text-[10.5px] font-semibold text-neutral-300 shrink-0 cursor-pointer"
                  title={isEn ? 'Switch back to Free (50%) tier to preview locks' : 'العودة للوضع المجاني (50%) لمعاينة الأقفال'}
                >
                  {isEn ? 'Test Free 50%' : 'تجربة المجاني 50%'}
                </button>
              )}
            </div>
          )}

          {/* Plan Comparison Cards: 50% Free vs 100% Full Pro ($9.90) */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Free 50% Tier */}
            <div className="p-3.5 rounded-xl bg-[#121317] border border-[#262830] flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-neutral-200">
                    {isEn ? 'Free Plan (50%)' : 'النسخة المجانية (50%)'}
                  </span>
                  <span className="text-xs font-mono-num font-bold text-neutral-400">$0</span>
                </div>
                <ul className="space-y-1.5">
                  {freeHighlights.map((item) => (
                    <li key={item} className="flex items-start gap-1.5 text-[11px] text-neutral-400">
                      <Check className="w-3.5 h-3.5 text-[#82cfa0] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-2 border-t border-[#22242c] text-[10.5px] text-neutral-500">
                {isEn ? '50% of tools & symbols included free' : '50% من الأدوات والرموز مجانية بالكامل'}
              </div>
            </div>

            {/* Full PRO Tier ($9.90) */}
            <div className="p-3.5 rounded-xl bg-[#1a1c24] border border-amber-400/50 flex flex-col justify-between space-y-3 relative">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-extrabold text-amber-300 flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Full Version PRO (100%)' : 'النسخة الكاملة PRO (100%)'}</span>
                  </span>
                  <span className="text-base font-mono-num font-extrabold text-white">
                    {priceLabel}
                  </span>
                </div>
                <ul className="space-y-1.5">
                  {proHighlights.map((item) => (
                    <li key={item} className="flex items-start gap-1.5 text-[11px] text-neutral-200">
                      <Sparkles className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="pt-2 border-t border-amber-400/20 text-[10.5px] font-semibold text-amber-300/90 flex items-center justify-between">
                <span>
                  {isEn
                    ? 'Billed via Google Play'
                    : 'الدفع والاشتراك عبر Google Play'}
                </span>
                <span className="font-mono-num text-[9.5px] text-neutral-400">{ELAPPRO_PRO_SKU}</span>
              </div>
            </div>
          </div>

          {/* Google Play Primary Purchase & Restore Actions */}
          {!subscription.isPro && (
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                disabled={waitingGooglePlay}
                onClick={handleGooglePlaySubscribe}
                className="w-full py-3 px-4 rounded-xl bg-white hover:bg-neutral-100 active:scale-[0.99] text-[#141519] font-extrabold text-sm flex items-center justify-center gap-2.5 shadow-lg transition-all cursor-pointer disabled:opacity-70"
              >
                {waitingGooglePlay ? (
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                ) : (
                  <GooglePlayMark className="w-5 h-5 shrink-0" />
                )}
                <span>
                  {isEn
                    ? `Subscribe with Google Play — ${priceLabel}`
                    : `الدفع والاشتراك عبر Google Play — ${priceLabel}`}
                </span>
              </button>

              <div className="flex items-center justify-between gap-2 text-[11px] text-neutral-400 pt-1">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  <span>
                    {hasNativeGoogleBilling
                      ? isEn
                        ? '100% secured by Google Play Billing · Synced to your Google account'
                        : 'محمي بالكامل عبر Google Play · مرتبط بحسابك في جوجل'
                      : isEn
                        ? 'Google Play Billing ready (Web preview mode — click to test Pro)'
                        : 'جاهز لفوترة Google Play على أندرويد (معاينة فورية على الويب)'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleRestoreGooglePlay}
                  className="flex items-center gap-1 text-emerald-400 hover:text-emerald-300 font-semibold shrink-0 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>{isEn ? 'Restore' : 'استعادة'}</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
