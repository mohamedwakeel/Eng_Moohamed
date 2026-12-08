import { LibraryComponentRecord } from '../library/types';
import { ComponentType } from '../sim/types';
import { getAndroidBridge } from './androidBridge';

export const ELAPPRO_PRO_PRICE_USD = 9.90;
export const ELAPPRO_PRO_PRICE_LABEL = '$9.90';
export const ELAPPRO_PRO_SKU = 'elappro_pro_full_990';

const STORAGE_KEY = 'elappro_pro_entitlement_v1';

export type ProToolFeatureId =
  | 'pdf_export'
  | 'multi_sheet'
  | 'component_editor'
  | 'export_pack'
  | 'tool_measure'
  | 'tool_box'
  | 'tool_note'
  | 'advanced_edit'
  | 'full_library'
  | 'ansi_standard';

export interface ProLockPrompt {
  titleAr: string;
  titleEn: string;
  detailAr?: string;
  detailEn?: string;
  kind: 'tool' | 'component';
}

export interface ProSubscriptionState {
  isPro: boolean;
  plan: 'free' | 'pro';
  activatedAt?: string;
  source?: 'google_play' | 'web_checkout' | 'preview';
}

/**
 * Exact 50% PRO split of the 61 core simulation components:
 * - 30 Classic Control & Core Components -> FREE (50%)
 * - 31 Advanced Industrial, Protection, Automation & Electronics Components -> PRO $9.90 (50%)
 */
export const PRO_CORE_COMPONENT_TYPES: ReadonlySet<ComponentType> = new Set<ComponentType>([
  // Advanced Power & Backup (4)
  'smps_24v',
  'gen_3p',
  'transformer_1p',
  'battery_24v',
  // Industrial Protection (3)
  'mccb_3p',
  'rccb_4p',
  'phase_relay',
  // Advanced Timers & Counters (3)
  'timer_tof',
  'timer_star_delta',
  'counter_up',
  // Industrial Switches & Sensors (7)
  'selector_3p',
  'limit_nc',
  'sensor_inductive',
  'sensor_capacitive',
  'sensor_photo',
  'float_switch',
  'pressure_switch',
  'thermostat',
  // Automation, Drives, Motors & Pneumatics (10)
  'motor_3p_6',
  'motor_1p',
  'vfd_drive',
  'plc_unit',
  'soft_starter',
  'ats_switch',
  'solenoid',
  'panel_meter',
  'pneumatic_valve',
  'pneumatic_cylinder',
  // Electronics (3)
  'resistor_1p',
  'capacitor_1p',
  'diode_1p',
]);

export const PRO_TOOL_META: Record<
  ProToolFeatureId,
  { nameAr: string; nameEn: string; descAr: string; descEn: string }
> = {
  pdf_export: {
    nameAr: 'تصدير PDF الاحترافي',
    nameEn: 'Multi-Page PDF Studio Export',
    descAr: 'تصدير المخططات بجودة متجهية A4/A3 مع جدول المعلومات الكامل.',
    descEn: 'Export vector A4/A3 sheets with engineering title blocks.',
  },
  multi_sheet: {
    nameAr: 'صفحات المخططات المتعددة',
    nameEn: 'Multi-Sheet Schematics',
    descAr: 'إنشاء ونسخ صفحات متعددة داخل نفس المشروع الكهربائي.',
    descEn: 'Add and duplicate multiple sheets within a single project.',
  },
  component_editor: {
    nameAr: 'محرر المكونات المخصصة 2D',
    nameEn: 'Custom 2D Component Editor',
    descAr: 'تصميم رموز كهربائية مخصصة وتحديد أطرافها وخصائصها.',
    descEn: 'Create custom 2D IEC/ANSI symbols with custom pins and rules.',
  },
  export_pack: {
    nameAr: 'تصدير PNG / SVG / JSON',
    nameEn: 'PNG, SVG & JSON Export Pack',
    descAr: 'حفظ المخططات كصور عالية الدقة وملفات متجهية ونسخ احتياطية.',
    descEn: 'Export high-res PNG, vector SVG, and JSON project files.',
  },
  tool_measure: {
    nameAr: 'أداة القياس الهندسي',
    nameEn: 'CAD Distance Measure Tool',
    descAr: 'قياس المسافات بدقة بالمليمتر على لوحة الرسم.',
    descEn: 'Measure exact millimeter distances across the schematic sheet.',
  },
  tool_box: {
    nameAr: 'أداة الإطارات وتحديد المجموعات',
    nameEn: 'Box Selection & Panel Frames',
    descAr: 'تحديد مجموعات متعددة وتنظيم مناطق اللوحة الكهربائية.',
    descEn: 'Multi-select components and organize schematic zones.',
  },
  tool_note: {
    nameAr: 'أداة الملاحظات والنصوص الهندسية',
    nameEn: 'Engineering Text Annotations',
    descAr: 'إضافة شروحات وعناوين وملاحظات فنية على المخطط.',
    descEn: 'Add technical callouts, titles, and engineering notes.',
  },
  advanced_edit: {
    nameAr: 'أدوات التحرير المتقدمة (محاذاة / نسخ / استبدال)',
    nameEn: 'Pro CAD Editing (Align / Copy-Paste / Replace)',
    descAr: 'محاذاة تلقائية للعناصر ونسخ/لصق واستبدال مع حفظ الأسلاك.',
    descEn: 'Auto-align components, copy/paste groups, and swap with wiring intact.',
  },
  full_library: {
    nameAr: 'موسوعة القطع والمواصفات الكاملة',
    nameEn: 'Full Engineering Datasheets Catalog',
    descAr: 'تصفح ومقارنة المواصفات الصناعية الكاملة لجميع المكونات.',
    descEn: 'Browse full technical datasheets, models, and comparisons.',
  },
  ansi_standard: {
    nameAr: 'تبديل معيار ANSI / IEEE',
    nameEn: 'ANSI / IEEE Symbol Standard',
    descAr: 'التبديل بين المعيار الأوروبي IEC 60617 والمعيار الأمريكي ANSI.',
    descEn: 'Switch seamlessly between IEC 60617 and ANSI/IEEE schematics.',
  },
};

/**
 * Deterministic fast hash to split extended library items evenly 50% Free / 50% PRO.
 */
function stableHash(str: string): number {
  let hash = 2166136261;
  for (let i = 0; i < str.length; i++) {
    hash ^= str.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return Math.abs(hash);
}

export function isCoreComponentPro(type: ComponentType): boolean {
  return PRO_CORE_COMPONENT_TYPES.has(type);
}

export function isLibraryRecordPro(record: LibraryComponentRecord): boolean {
  if (record.isCustom) return true;
  if (record.simType && record.simType !== 'generic_symbol') {
    return isCoreComponentPro(record.simType);
  }
  // Exact deterministic 50% split across extended symbol database records
  return stableHash(record.id) % 2 === 1;
}

export function isProToolLocked(feature: ProToolFeatureId, isPro: boolean): boolean {
  if (isPro) return false;
  return Boolean(PRO_TOOL_META[feature]);
}

/**
 * Strictly validates an optional external web checkout URL (HTTPS only).
 */
export function getSafeCheckoutUrl(): string | null {
  const raw = (import.meta.env?.VITE_PRO_CHECKOUT_URL as string | undefined)?.trim();
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol !== 'https:') return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

/**
 * Reads the localized Google Play price when running inside the native Android app,
 * falling back to the official $9.90 USD price label.
 */
export function getProDisplayPrice(): string {
  const bridge = getAndroidBridge();
  if (bridge && typeof bridge.getProPriceLabel === 'function') {
    try {
      const label = bridge.getProPriceLabel();
      if (label && label.trim().length > 0) return label.trim();
    } catch {
      // Fallback to default price label
    }
  }
  return ELAPPRO_PRO_PRICE_LABEL;
}

export function formatGooglePlayStatus(
  statusCode: string | undefined,
  lang: 'ar' | 'en'
): string | null {
  if (!statusCode) return null;
  const isEn = lang === 'en';
  switch (statusCode) {
    case 'PURCHASED':
      return isEn
        ? 'Google Play payment confirmed! ELAPPRO PRO is now unlocked.'
        : 'تم تأكيد الدفع عبر Google Play بنجاح! تم فتح النسخة الكاملة ELAPPRO PRO.';
    case 'RESTORED':
      return isEn
        ? 'Your Google Play purchase has been restored.'
        : 'تمت استعادة اشتراكك من حساب Google Play بنجاح.';
    case 'CANCELED':
      return isEn
        ? 'Google Play purchase was canceled.'
        : 'تم إلغاء عملية الدفع في Google Play.';
    case 'NO_ACTIVE_PURCHASE':
      return isEn
        ? 'No previous ELAPPRO PRO purchase was found on this Google account.'
        : 'لم يتم العثور على اشتراك سابق لـ ELAPPRO PRO في حساب Google الحالي.';
    case 'PRODUCT_NOT_FOUND':
    case 'PLAY_STORE_UNAVAILABLE':
      return isEn
        ? `Google Play product (${ELAPPRO_PRO_SKU}) is not active yet on Google Play Console.`
        : `منتج Google Play (${ELAPPRO_PRO_SKU}) غير مفعّل بعد في لوحة مطوري Google Play Console.`;
    default:
      return isEn
        ? 'Unable to complete Google Play billing right now. Please try again.'
        : 'تعذر إتمام الدفع عبر Google Play حالياً. يرجى المحاولة مرة أخرى.';
  }
}

export function loadSubscriptionState(): ProSubscriptionState {
  // 1. Check Native Android Play Billing bridge first when inside APK/AAB
  const bridge = getAndroidBridge();
  if (bridge && typeof bridge.isProUnlocked === 'function') {
    try {
      if (bridge.isProUnlocked()) {
        return { isPro: true, plan: 'pro', source: 'google_play' };
      }
      // On native Android, Google Play is the source of truth
      return { isPro: false, plan: 'free' };
    } catch {
      // Fall through to local persisted state
    }
  }

  // 2. Read validated local state (for web preview)
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { isPro: false, plan: 'free' };
    const parsed = JSON.parse(raw) as Partial<ProSubscriptionState>;
    if (parsed && typeof parsed.isPro === 'boolean' && parsed.isPro) {
      return {
        isPro: true,
        plan: 'pro',
        activatedAt: typeof parsed.activatedAt === 'string' ? parsed.activatedAt : undefined,
        source:
          parsed.source === 'google_play' ||
          parsed.source === 'web_checkout' ||
          parsed.source === 'preview'
            ? parsed.source
            : 'google_play',
      };
    }
  } catch {
    // Ignore malformed data
  }
  return { isPro: false, plan: 'free' };
}

export function saveSubscriptionState(state: ProSubscriptionState): void {
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        isPro: state.isPro,
        plan: state.isPro ? 'pro' : 'free',
        activatedAt: state.activatedAt,
        source: state.source,
      })
    );
  } catch {
    // Ignore storage quota errors
  }
}
