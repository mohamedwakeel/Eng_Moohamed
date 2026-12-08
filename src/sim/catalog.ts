import { LibraryComponentRecord } from '../library/types';
import { CatalogItem, ComponentCategory, ComponentType, GenericBehavior, PinDef } from './types';

export const GRID_SIZE = 20;

export const CATEGORY_LABELS: Record<ComponentCategory, { label: string; short: string }> = {
  power: { label: 'مصادر القدرة', short: 'القدرة' },
  protection: { label: 'القواطع والحماية', short: 'الحماية' },
  control: { label: 'الكونتاكتورات والمؤقتات', short: 'السيطرة' },
  switches: { label: 'الأزرار والمفاتيح', short: 'المفاتيح' },
  sensors: { label: 'الحساسات الصناعية', short: 'الحساسات' },
  loads: { label: 'المحركات والأحمال', short: 'الأحمال' },
};

export const COMPONENT_CATALOG: Record<ComponentType, CatalogItem> = {
  // ==================== 1. POWER SOURCES ====================
  source_l1: {
    type: 'source_l1',
    category: 'power',
    nameAr: 'فاز أول L1 (أحمر)',
    shortAr: 'فاز L1',
    iecCode: 'L1',
    defaultTagPrefix: 'L1',
    width: 40,
    height: 40,
    pins: [{ id: 'out', label: '', dx: 0, dy: 20 }],
    defaultParams: {},
    descriptionAr: 'خط طور أول 220/380 فولت تيار متردد (50Hz).',
  },
  source_l2: {
    type: 'source_l2',
    category: 'power',
    nameAr: 'فاز ثاني L2 (أصفر)',
    shortAr: 'فاز L2',
    iecCode: 'L2',
    defaultTagPrefix: 'L2',
    width: 40,
    height: 40,
    pins: [{ id: 'out', label: '', dx: 0, dy: 20 }],
    defaultParams: {},
    descriptionAr: 'خط طور ثاني 220/380 فولت بفرق زاوية 120 درجة.',
  },
  source_l3: {
    type: 'source_l3',
    category: 'power',
    nameAr: 'فاز ثالث L3 (أزرق)',
    shortAr: 'فاز L3',
    iecCode: 'L3',
    defaultTagPrefix: 'L3',
    width: 40,
    height: 40,
    pins: [{ id: 'out', label: '', dx: 0, dy: 20 }],
    defaultParams: {},
    descriptionAr: 'خط طور ثالث 220/380 فولت بفرق زاوية 240 درجة.',
  },
  source_n: {
    type: 'source_n',
    category: 'power',
    nameAr: 'الخط البارد N (نيوترال)',
    shortAr: 'بارد N',
    iecCode: 'N',
    defaultTagPrefix: 'N',
    width: 40,
    height: 40,
    pins: [{ id: 'out', label: '', dx: 0, dy: 20 }],
    defaultParams: {},
    descriptionAr: 'خط التعادل (البارد) لدوائر التحكم والأحمال أحادية الطور.',
  },
  source_pe: {
    type: 'source_pe',
    category: 'power',
    nameAr: 'التأريض الوقائي PE',
    shortAr: 'أرضي PE',
    iecCode: 'PE',
    defaultTagPrefix: 'PE',
    width: 40,
    height: 40,
    pins: [{ id: 'out', label: '', dx: 0, dy: 20 }],
    defaultParams: {},
    descriptionAr: 'خط التأريض لحماية الأجسام المعدنية والمحركات.',
  },
  source_24v: {
    type: 'source_24v',
    category: 'power',
    nameAr: 'مصدر +24V DC (موجب)',
    shortAr: '+24V DC',
    iecCode: '+24V',
    defaultTagPrefix: '+24V',
    width: 40,
    height: 40,
    pins: [{ id: 'out', label: '', dx: 0, dy: 20 }],
    defaultParams: {},
    descriptionAr: 'تغذية مستمرة موجبة 24 فولت للحساسات ومرحلات التحكم.',
  },
  source_0v: {
    type: 'source_0v',
    category: 'power',
    nameAr: 'مصدر 0V DC (سالب)',
    shortAr: '0V DC',
    iecCode: '0V',
    defaultTagPrefix: '0V',
    width: 40,
    height: 40,
    pins: [{ id: 'out', label: '', dx: 0, dy: 20 }],
    defaultParams: {},
    descriptionAr: 'خط الرجوع السالب 0 فولت لدوائر التيار المستمر 24V.',
  },
  source_3p: {
    type: 'source_3p',
    category: 'power',
    nameAr: 'مجموعة أطراف ثلاثية الطور L1-L2-L3',
    nameEn: 'Grouped 3-Phase Supply (L1-L2-L3)',
    shortAr: 'فازات L1-L2-L3',
    iecCode: 'L1-3',
    defaultTagPrefix: 'X3P',
    width: 120,
    height: 60,
    pins: [
      { id: 'L1', label: 'L1', dx: -40, dy: -20, labelSide: 'right', kind: 'power' },
      { id: 'L2', label: 'L2', dx: 0, dy: -20, labelSide: 'right', kind: 'power' },
      { id: 'L3', label: 'L3', dx: 40, dy: -20, labelSide: 'right', kind: 'power' },
    ],
    defaultParams: { poles: 3, ratedVoltage: 400, ratedFrequencyHz: 50, pinSpacing: 40 },
    descriptionAr: 'مجموعة تغذية ثلاثية الطور معزولة كهربائياً (L1, L2, L3) يمكن تحريكها وتدويرها معاً أو فصلها لأطراف مستقلة.',
  },
  source_3pn: {
    type: 'source_3pn',
    category: 'power',
    nameAr: 'مجموعة أطراف ثلاثية الطور + بارد L1-L2-L3-N',
    nameEn: 'Grouped 3-Phase + Neutral (L1-L2-L3-N)',
    shortAr: 'فازات L1-L3+N',
    iecCode: 'L1-N',
    defaultTagPrefix: 'X3PN',
    width: 160,
    height: 60,
    pins: [
      { id: 'L1', label: 'L1', dx: -60, dy: -20, labelSide: 'right', kind: 'power' },
      { id: 'L2', label: 'L2', dx: -20, dy: -20, labelSide: 'right', kind: 'power' },
      { id: 'L3', label: 'L3', dx: 20, dy: -20, labelSide: 'right', kind: 'power' },
      { id: 'N', label: 'N', dx: 60, dy: -20, labelSide: 'right', kind: 'power' },
    ],
    defaultParams: { poles: 4, ratedVoltage: 400, ratedFrequencyHz: 50, pinSpacing: 40 },
    descriptionAr: 'مجموعة تغذية ثلاثية الطور مع النيوترال (L1, L2, L3, N) معزولة كهربائياً مع إمكانية الفصل وإعادة التجميع.',
  },
  smps_24v: {
    type: 'smps_24v',
    category: 'power',
    nameAr: 'محول قدرة 220V AC → 24V DC',
    shortAr: 'باور سبلاي 24V',
    iecCode: 'PS',
    defaultTagPrefix: 'G',
    width: 100,
    height: 80,
    pins: [
      { id: 'L', label: 'L', dx: -20, dy: -40, labelSide: 'right' },
      { id: 'N', label: 'N', dx: 20, dy: -40, labelSide: 'right' },
      { id: 'p24', label: '+24', dx: -20, dy: 40, labelSide: 'right' },
      { id: 'p0', label: '0V', dx: 20, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { ratedVoltage: 24, ratedCurrent: 10 },
    descriptionAr: 'مزود طاقة صناعي يحول 220V متردد إلى 24V مستمر لتغذية الحساسات.',
  },
  gen_3p: {
    type: 'gen_3p',
    category: 'power',
    nameAr: 'مولد كهربائي ثلاثي الطور (3~ Generator)',
    nameEn: '3-Phase Generator',
    shortAr: 'مولد 3 فاز G',
    iecCode: 'G',
    defaultTagPrefix: 'G',
    width: 140,
    height: 100,
    pins: [
      { id: 'L1', label: 'L1', dx: -40, dy: 40, labelSide: 'right', kind: 'power' },
      { id: 'L2', label: 'L2', dx: -20, dy: 40, labelSide: 'right', kind: 'power' },
      { id: 'L3', label: 'L3', dx: 20, dy: 40, labelSide: 'right', kind: 'power' },
      { id: 'N', label: 'N', dx: 40, dy: 40, labelSide: 'right', kind: 'power' },
    ],
    defaultParams: { generatorMode: 'RUN', generatorKva: 50, ratedVoltage: 400, ratedFrequencyHz: 50 },
    descriptionAr: 'مولد كهربائي احتياطي ثلاثي الطور 400/230V بوضعيات RUN و AUTO و STOP.',
  },
  transformer_1p: {
    type: 'transformer_1p',
    category: 'power',
    nameAr: 'محول تحكم وعزل أحادي الطور',
    nameEn: 'Control Isolation Transformer',
    shortAr: 'محول عزل T',
    iecCode: 'T',
    defaultTagPrefix: 'T',
    width: 100,
    height: 80,
    pins: [
      { id: 'P1', label: 'P1', dx: -20, dy: -40, labelSide: 'left', kind: 'power' },
      { id: 'P2', label: 'P2', dx: 20, dy: -40, labelSide: 'right', kind: 'power' },
      { id: 'S1', label: 'S1', dx: -20, dy: 40, labelSide: 'left', kind: 'control' },
      { id: 'S2', label: 'S2', dx: 20, dy: 40, labelSide: 'right', kind: 'control' },
    ],
    defaultParams: { transformerPrimaryV: 400, transformerSecondaryV: 230, transformerVa: 500 },
    descriptionAr: 'محول عزل وخفض جهد أحادي الطور لتغذية دوائر التحكم.',
  },
  battery_24v: {
    type: 'battery_24v',
    category: 'power',
    nameAr: 'بطارية صناعية 24V DC',
    nameEn: '24V DC Backup Battery',
    shortAr: 'بطارية 24V',
    iecCode: 'GB',
    defaultTagPrefix: 'GB',
    width: 80,
    height: 80,
    pins: [
      { id: 'p24', label: '+', dx: -20, dy: 40, labelSide: 'left', kind: 'power' },
      { id: 'p0', label: '-', dx: 20, dy: 40, labelSide: 'right', kind: 'power' },
    ],
    defaultParams: { ratedVoltage: 24, batteryAh: 12, closed: true },
    descriptionAr: 'مصدر بطارية تيار مستمر 24V DC للتغذية الاحتياطية وأنظمة التحكم.',
  },
  junction_node: {
    type: 'junction_node',
    category: 'power',
    nameAr: 'نقطة تفريع أسلاك (Junction)',
    nameEn: 'Wire Junction Node',
    shortAr: 'نقطة تفرع X',
    iecCode: 'X',
    defaultTagPrefix: 'X',
    width: 40,
    height: 40,
    pins: [
      { id: 'T', label: '', dx: 0, dy: -20, kind: 'power' },
      { id: 'B', label: '', dx: 0, dy: 20, kind: 'power' },
      { id: 'L', label: '', dx: -20, dy: 0, kind: 'power' },
      { id: 'R', label: '', dx: 20, dy: 0, kind: 'power' },
    ],
    defaultParams: {},
    descriptionAr: 'نقطة وصل وتفريع رباعية الاتجاه لتنظيم المسارات والخطوط.',
  },

  // ==================== 2. BREAKERS & PROTECTION ====================
  mcb_3p: {
    type: 'mcb_3p',
    category: 'protection',
    nameAr: 'قاطع ثلاثي الطور (3P MCB)',
    shortAr: 'قاطع ثلاثي Q',
    iecCode: 'Q',
    defaultTagPrefix: 'Q',
    width: 120,
    height: 80,
    pins: [
      { id: '1', label: '1', dx: -40, dy: -40, labelSide: 'right' },
      { id: '3', label: '3', dx: 0, dy: -40, labelSide: 'right' },
      { id: '5', label: '5', dx: 40, dy: -40, labelSide: 'right' },
      { id: '2', label: '2', dx: -40, dy: 40, labelSide: 'right' },
      { id: '4', label: '4', dx: 0, dy: 40, labelSide: 'right' },
      { id: '6', label: '6', dx: 40, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { closed: true },
    descriptionAr: 'قاطع حماية مغناطيسي حراري ثلاثي الأقطاب لدائرة القوى.',
  },
  mcb_1p: {
    type: 'mcb_1p',
    category: 'protection',
    nameAr: 'قاطع أحادي الطور (1P MCB)',
    shortAr: 'قاطع أحادي Q',
    iecCode: 'Q',
    defaultTagPrefix: 'Q',
    width: 60,
    height: 80,
    pins: [
      { id: '1', label: '1', dx: 0, dy: -40, labelSide: 'right' },
      { id: '2', label: '2', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { closed: true, breakerType: 'MCB', poles: 1, ratedCurrent: 10, tripCurve: 'C', breakingCapacityKa: 6, ratedVoltage: 230 },
    descriptionAr: 'قاطع حماية أحادي القطب مخصص لدائرة السيطرة.',
  },
  mccb_3p: {
    type: 'mccb_3p',
    category: 'protection',
    nameAr: 'قاطع مقولب ثلاثي الطور (3P MCCB)',
    nameEn: '3P Molded Case Circuit Breaker',
    shortAr: 'قاطع مقولب MCCB',
    iecCode: 'QF',
    defaultTagPrefix: 'QF',
    width: 120,
    height: 80,
    pins: [
      { id: '1', label: '1', dx: -40, dy: -40, labelSide: 'right', kind: 'power' },
      { id: '3', label: '3', dx: 0, dy: -40, labelSide: 'right', kind: 'power' },
      { id: '5', label: '5', dx: 40, dy: -40, labelSide: 'right', kind: 'power' },
      { id: '2', label: '2', dx: -40, dy: 40, labelSide: 'right', kind: 'power' },
      { id: '4', label: '4', dx: 0, dy: 40, labelSide: 'right', kind: 'power' },
      { id: '6', label: '6', dx: 40, dy: 40, labelSide: 'right', kind: 'power' },
    ],
    defaultParams: { closed: true, breakerType: 'MCCB', poles: 3, ratedCurrent: 100, tripCurve: 'D', breakingCapacityKa: 36, ratedVoltage: 400 },
    descriptionAr: 'قاطع مقولب للقدرات العالية بحماية مغناطيسية حرارية وسعة قطع 36kA.',
  },
  rccb_4p: {
    type: 'rccb_4p',
    category: 'protection',
    nameAr: 'قاطع تفاضلي رباعي (4P RCCB 30mA)',
    nameEn: '4P Residual Current Circuit Breaker',
    shortAr: 'قاطع تفاضلي RCCB',
    iecCode: 'QFD',
    defaultTagPrefix: 'QFD',
    width: 140,
    height: 80,
    pins: [
      { id: '1', label: '1', dx: -60, dy: -40, labelSide: 'right', kind: 'power' },
      { id: '3', label: '3', dx: -20, dy: -40, labelSide: 'right', kind: 'power' },
      { id: '5', label: '5', dx: 20, dy: -40, labelSide: 'right', kind: 'power' },
      { id: 'N1', label: 'N', dx: 60, dy: -40, labelSide: 'right', kind: 'power' },
      { id: '2', label: '2', dx: -60, dy: 40, labelSide: 'right', kind: 'power' },
      { id: '4', label: '4', dx: -20, dy: 40, labelSide: 'right', kind: 'power' },
      { id: '6', label: '6', dx: 20, dy: 40, labelSide: 'right', kind: 'power' },
      { id: 'N2', label: 'N', dx: 60, dy: 40, labelSide: 'right', kind: 'power' },
    ],
    defaultParams: { closed: true, breakerType: 'RCCB', poles: 4, ratedCurrent: 40, residualCurrentMa: 30, ratedVoltage: 400 },
    descriptionAr: 'قاطع حماية تفاضلية رباعي الأقطاب ضد التسريب الأرضي والصعق الكهربائي.',
  },
  fuse_1p: {
    type: 'fuse_1p',
    category: 'protection',
    nameAr: 'فيوز حماية (Fuse)',
    shortAr: 'فيوز F',
    iecCode: 'FU',
    defaultTagPrefix: 'FU',
    width: 50,
    height: 80,
    pins: [
      { id: '1', label: '1', dx: 0, dy: -40, labelSide: 'right' },
      { id: '2', label: '2', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { closed: true },
    descriptionAr: 'منصهر حماية سريع ضد القصر الكهربائي في دوائر التحكم.',
  },
  overload_3p: {
    type: 'overload_3p',
    category: 'protection',
    nameAr: 'أوفرلود حراري ثلاثي (القوى)',
    shortAr: 'أوفرلود قوى F',
    iecCode: 'F',
    defaultTagPrefix: 'F',
    width: 120,
    height: 80,
    pins: [
      { id: '1', label: '1', dx: -40, dy: -40, labelSide: 'right' },
      { id: '3', label: '3', dx: 0, dy: -40, labelSide: 'right' },
      { id: '5', label: '5', dx: 40, dy: -40, labelSide: 'right' },
      { id: '2', label: '2', dx: -40, dy: 40, labelSide: 'right' },
      { id: '4', label: '4', dx: 0, dy: 40, labelSide: 'right' },
      { id: '6', label: '6', dx: 40, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { tripCurrent: 5.0 },
    linkableTag: true,
    descriptionAr: 'مرحل حماية حرارية للمحرك مع زر اختبار TEST وإعادة ضبط RESET.',
  },
  overload_nc: {
    type: 'overload_nc',
    category: 'protection',
    nameAr: 'نقطة أوفرلود مغلقة (95-96 NC)',
    shortAr: 'أوفرلود 95-96',
    iecCode: '95-96',
    defaultTagPrefix: 'F',
    width: 60,
    height: 80,
    pins: [
      { id: '95', label: '95', dx: 0, dy: -40, labelSide: 'right' },
      { id: '96', label: '96', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: {},
    linkableTag: true,
    descriptionAr: 'ملامس حراري مغلق يفتح تلقائياً عند فصل الأوفرلود لإيقاف الكونتاكتور.',
  },
  overload_no: {
    type: 'overload_no',
    category: 'protection',
    nameAr: 'نقطة أوفرلود مفتوحة (97-98 NO)',
    shortAr: 'أوفرلود 97-98',
    iecCode: '97-98',
    defaultTagPrefix: 'F',
    width: 60,
    height: 80,
    pins: [
      { id: '97', label: '97', dx: 0, dy: -40, labelSide: 'right' },
      { id: '98', label: '98', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: {},
    linkableTag: true,
    descriptionAr: 'ملامس حراري مفتوح يغلق عند حدوث عطل أوفرلود لتشغيل مصباح أو جرس الإنذار.',
  },
  phase_relay: {
    type: 'phase_relay',
    category: 'protection',
    nameAr: 'جهاز حماية الفازات (Phase Failure)',
    shortAr: 'حماية فازات',
    iecCode: 'KP',
    defaultTagPrefix: 'KP',
    width: 120,
    height: 80,
    pins: [
      { id: 'L1', label: 'L1', dx: -40, dy: -40, labelSide: 'right' },
      { id: 'L2', label: 'L2', dx: 0, dy: -40, labelSide: 'right' },
      { id: 'L3', label: 'L3', dx: 40, dy: -40, labelSide: 'right' },
      { id: '11', label: '11', dx: -20, dy: 40, labelSide: 'right' },
      { id: '14', label: '14', dx: 20, dy: 40, labelSide: 'right' },
    ],
    defaultParams: {},
    linkableTag: true,
    descriptionAr: 'يراقب وجود الفازات الثلاثة L1-L2-L3 ويغلق ملامس 11-14 عند سلامة التغذية.',
  },

  // ==================== 3. CONTACTORS, RELAYS & TIMERS ====================
  contactor_3p: {
    type: 'contactor_3p',
    category: 'control',
    nameAr: 'ملامسات قوى كونتاكتور (3P KM)',
    shortAr: 'قوى كونتاكتور',
    iecCode: 'KM',
    defaultTagPrefix: 'KM',
    width: 120,
    height: 80,
    pins: [
      { id: '1', label: '1', dx: -40, dy: -40, labelSide: 'right' },
      { id: '3', label: '3', dx: 0, dy: -40, labelSide: 'right' },
      { id: '5', label: '5', dx: 40, dy: -40, labelSide: 'right' },
      { id: '2', label: '2', dx: -40, dy: 40, labelSide: 'right' },
      { id: '4', label: '4', dx: 0, dy: 40, labelSide: 'right' },
      { id: '6', label: '6', dx: 40, dy: 40, labelSide: 'right' },
    ],
    defaultParams: {},
    linkableTag: true,
    descriptionAr: 'ملامسات رئيسية ثلاثية الطور تعمل بالتزامن مع ملف الكونتاكتور بنفس الرمز.',
  },
  coil_km: {
    type: 'coil_km',
    category: 'control',
    nameAr: 'ملف كونتاكتور (Coil KM)',
    shortAr: 'ملف KM',
    iecCode: 'KM',
    defaultTagPrefix: 'KM',
    width: 70,
    height: 80,
    pins: [
      { id: 'A1', label: 'A1', dx: 0, dy: -40, labelSide: 'right' },
      { id: 'A2', label: 'A2', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: {},
    linkableTag: true,
    descriptionAr: 'الملف الكهرومغناطيسي للكونتاكتور (A1-A2) يتحكم بجميع الملامسات المرتبطة بنفس الرمز.',
  },
  aux_no: {
    type: 'aux_no',
    category: 'control',
    nameAr: 'ملامس مساعد مفتوح (NO 13-14)',
    shortAr: 'مساعد NO',
    iecCode: '13-14',
    defaultTagPrefix: 'KM',
    width: 60,
    height: 80,
    pins: [
      { id: '13', label: '13', dx: 0, dy: -40, labelSide: 'right' },
      { id: '14', label: '14', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: {},
    linkableTag: true,
    descriptionAr: 'نقطة مساعدة مفتوحة (تستخدم للاستمرارية Latching أو ربط المراحل).',
  },
  aux_nc: {
    type: 'aux_nc',
    category: 'control',
    nameAr: 'ملامس مساعد مغلق (NC 21-22)',
    shortAr: 'مساعد NC',
    iecCode: '21-22',
    defaultTagPrefix: 'KM',
    width: 60,
    height: 80,
    pins: [
      { id: '21', label: '21', dx: 0, dy: -40, labelSide: 'right' },
      { id: '22', label: '22', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: {},
    linkableTag: true,
    descriptionAr: 'نقطة مساعدة مغلقة (تستخدم للحماية المتبادلة Interlock أو لمبة التوقف).',
  },
  coil_ka: {
    type: 'coil_ka',
    category: 'control',
    nameAr: 'ملف ريلاي تحكم (Relay KA)',
    shortAr: 'ريلاي KA',
    iecCode: 'KA',
    defaultTagPrefix: 'KA',
    width: 70,
    height: 80,
    pins: [
      { id: 'A1', label: 'A1', dx: 0, dy: -40, labelSide: 'right' },
      { id: 'A2', label: 'A2', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: {},
    linkableTag: true,
    descriptionAr: 'مرحل وسطي (ريلاي) لعزل دوائر الحساسات 24V عن دوائر الكونتاكتورات 220V.',
  },
  timer_ton: {
    type: 'timer_ton',
    category: 'control',
    nameAr: 'مؤقت تأخير تشغيل (Timer TON)',
    shortAr: 'تايمر TON',
    iecCode: 'KT',
    defaultTagPrefix: 'KT',
    width: 80,
    height: 80,
    pins: [
      { id: 'A1', label: 'A1', dx: 0, dy: -40, labelSide: 'right' },
      { id: 'A2', label: 'A2', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { delaySeconds: 5 },
    linkableTag: true,
    descriptionAr: 'مؤقت زمني يغير حالة ملامساته بعد انتهاء الزمن المحدد من لحظة تغذيته.',
  },
  timer_tof: {
    type: 'timer_tof',
    category: 'control',
    nameAr: 'مؤقت تأخير إيقاف (Timer TOF)',
    shortAr: 'تايمر TOF',
    iecCode: 'KT',
    defaultTagPrefix: 'KT',
    width: 80,
    height: 80,
    pins: [
      { id: 'A1', label: 'A1', dx: 0, dy: -40, labelSide: 'right' },
      { id: 'A2', label: 'A2', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { delaySeconds: 4, timerMode: 'OFF_DELAY', timeUnit: 's', timerResetMode: 'AUTO', coilVoltage: 230, coilType: 'AC' },
    linkableTag: true,
    descriptionAr: 'مؤقت زمني يبقى مفعّلاً لمدة محددة بعد انقطاع التغذية عن ملفه.',
  },
  timer_star_delta: {
    type: 'timer_star_delta',
    category: 'control',
    nameAr: 'مؤقت نجمة-مثلث (Star-Delta Timer)',
    nameEn: 'Star-Delta Timer Relay',
    shortAr: 'تايمر Y-Δ',
    iecCode: 'KT',
    defaultTagPrefix: 'KT',
    width: 120,
    height: 80,
    pins: [
      { id: 'A1', label: 'A1', dx: -40, dy: -40, labelSide: 'left', kind: 'control' },
      { id: 'A2', label: 'A2', dx: -40, dy: 40, labelSide: 'left', kind: 'control' },
      { id: '17', label: '17', dx: 20, dy: -40, labelSide: 'right', kind: 'control' },
      { id: '18', label: '18(Y)', dx: 0, dy: 40, labelSide: 'left', kind: 'control' },
      { id: '28', label: '28(Δ)', dx: 40, dy: 40, labelSide: 'right', kind: 'control' },
    ],
    defaultParams: { delaySeconds: 6, timerMode: 'STAR_DELTA', timeUnit: 's', deadTimeMs: 100, timerResetMode: 'AUTO', coilVoltage: 230, coilType: 'AC' },
    linkableTag: true,
    descriptionAr: 'مؤقت نجمة-مثلث مخصص مع فترة أمان (Dead-Time) بين فصل النجمة (17-18) وإغلاق المثلث (17-28).',
  },
  timer_no: {
    type: 'timer_no',
    category: 'control',
    nameAr: 'ملامس تايمر مفتوح (57-58 NO)',
    shortAr: 'تايمر NO',
    iecCode: '57-58',
    defaultTagPrefix: 'KT',
    width: 60,
    height: 80,
    pins: [
      { id: '57', label: '57', dx: 0, dy: -40, labelSide: 'right' },
      { id: '58', label: '58', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: {},
    linkableTag: true,
    descriptionAr: 'ملامس مؤقت مفتوح يغلق بعد اكتمال زمن التأخير للتايمر المرتبط.',
  },
  timer_nc: {
    type: 'timer_nc',
    category: 'control',
    nameAr: 'ملامس تايمر مغلق (55-56 NC)',
    shortAr: 'تايمر NC',
    iecCode: '55-56',
    defaultTagPrefix: 'KT',
    width: 60,
    height: 80,
    pins: [
      { id: '55', label: '55', dx: 0, dy: -40, labelSide: 'right' },
      { id: '56', label: '56', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: {},
    linkableTag: true,
    descriptionAr: 'ملامس مؤقت مغلق يفتح بعد اكتمال زمن التأخير (أساسي لدائرة ستار-دلتا).',
  },

  // ==================== 4. PUSHBUTTONS & SWITCHES ====================
  pb_no: {
    type: 'pb_no',
    category: 'switches',
    nameAr: 'زر ضاغط تشغيل (Start NO)',
    shortAr: 'زر تشغيل NO',
    iecCode: 'S',
    defaultTagPrefix: 'S',
    width: 60,
    height: 80,
    pins: [
      { id: '13', label: '13', dx: 0, dy: -40, labelSide: 'right' },
      { id: '14', label: '14', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { closed: false },
    descriptionAr: 'زر تشغيل لحظي مفتوح طبيعياً (13-14)، يغلق أثناء الضغط عليه.',
  },
  pb_nc: {
    type: 'pb_nc',
    category: 'switches',
    nameAr: 'زر ضاغط إيقاف (Stop NC)',
    shortAr: 'زر إيقاف NC',
    iecCode: 'S',
    defaultTagPrefix: 'S',
    width: 60,
    height: 80,
    pins: [
      { id: '11', label: '11', dx: 0, dy: -40, labelSide: 'right' },
      { id: '12', label: '12', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { closed: false },
    descriptionAr: 'زر إيقاف لحظي مغلق طبيعياً (11-12)، يفتح الدائرة عند الضغط عليه.',
  },
  estop_nc: {
    type: 'estop_nc',
    category: 'switches',
    nameAr: 'إيقاف طوارئ فطري (E-STOP)',
    shortAr: 'طوارئ E-STOP',
    iecCode: 'S0',
    defaultTagPrefix: 'S0',
    width: 60,
    height: 80,
    pins: [
      { id: '11', label: '11', dx: 0, dy: -40, labelSide: 'right' },
      { id: '12', label: '12', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { latched: false },
    descriptionAr: 'زر طوارئ أحمر بقفل ميكانيكي، يبقى مفتوحاً حتى يتم تحريره يدوياً.',
  },
  selector_2p: {
    type: 'selector_2p',
    category: 'switches',
    nameAr: 'مفتاح اختياري وضعين (0-1)',
    shortAr: 'سلكتور 0-1',
    iecCode: 'SA',
    defaultTagPrefix: 'SA',
    width: 60,
    height: 80,
    pins: [
      { id: '13', label: '13', dx: 0, dy: -40, labelSide: 'right' },
      { id: '14', label: '14', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { closed: false },
    descriptionAr: 'مفتاح دوار ثابت بوضعين (إيقاف / تشغيل) للتحكم المستمر.',
  },
  selector_3p: {
    type: 'selector_3p',
    category: 'switches',
    nameAr: 'مفتاح يدوي/إيقاف/أوتوماتيك',
    shortAr: 'سلكتور 1-0-2',
    iecCode: 'SA',
    defaultTagPrefix: 'SA',
    width: 80,
    height: 80,
    pins: [
      { id: '11', label: 'C', dx: 0, dy: -40, labelSide: 'right' },
      { id: '14', label: 'M', dx: -20, dy: 40, labelSide: 'left' },
      { id: '24', label: 'A', dx: 20, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { position: 2 }, // 0=OFF, 1=Manual, 2=Auto
    descriptionAr: 'سلكتور ثلاثي الأوضاع للتبديل بين التشغيل اليدوي (M) والإيقاف (0) والأوتوماتيك (A).',
  },

  // ==================== 5. INDUSTRIAL SENSORS ====================
  sensor_inductive: {
    type: 'sensor_inductive',
    category: 'sensors',
    nameAr: 'حساس تقاربي حثي (للمعادن)',
    shortAr: 'حساس حثي',
    iecCode: 'B',
    defaultTagPrefix: 'B',
    width: 80,
    height: 80,
    pins: [
      { id: 'bn', label: '+', dx: -20, dy: -40, labelSide: 'left' },
      { id: 'bu', label: '-', dx: 20, dy: -40, labelSide: 'right' },
      { id: 'bk', label: 'OUT', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { triggered: false, sensorMode: 'NO' },
    descriptionAr: 'حساس تقاربي حثي ثلاثي الأسلاك (PNP) يكتشف الأجسام المعدنية دون تلامس.',
  },
  sensor_capacitive: {
    type: 'sensor_capacitive',
    category: 'sensors',
    nameAr: 'حساس تقاربي سعوي (سوائل/مواد)',
    shortAr: 'حساس سعوي',
    iecCode: 'BC',
    defaultTagPrefix: 'BC',
    width: 80,
    height: 80,
    pins: [
      { id: 'bn', label: '+', dx: -20, dy: -40, labelSide: 'left' },
      { id: 'bu', label: '-', dx: 20, dy: -40, labelSide: 'right' },
      { id: 'bk', label: 'OUT', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { triggered: false, sensorMode: 'NO' },
    descriptionAr: 'حساس سعوي يكتشف المواد غير المعدنية مثل البلاستيك والحبوب والسوائل.',
  },
  sensor_photo: {
    type: 'sensor_photo',
    category: 'sensors',
    nameAr: 'حساس ضوئي / فوتوسيل (Optical)',
    shortAr: 'حساس ضوئي',
    iecCode: 'BP',
    defaultTagPrefix: 'BP',
    width: 80,
    height: 80,
    pins: [
      { id: 'bn', label: '+', dx: -20, dy: -40, labelSide: 'left' },
      { id: 'bu', label: '-', dx: 20, dy: -40, labelSide: 'right' },
      { id: 'bk', label: 'OUT', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { triggered: false, sensorMode: 'NO' },
    descriptionAr: 'حساس كهروضوئي (Photocell) يعمل عند قطع الشعاع الضوئي على خطوط الإنتاج.',
  },
  limit_no: {
    type: 'limit_no',
    category: 'sensors',
    nameAr: 'مفتاح نهاية شوط مفتوح (Limit NO)',
    shortAr: 'نهاية شوط NO',
    iecCode: 'SQ',
    defaultTagPrefix: 'SQ',
    width: 60,
    height: 80,
    pins: [
      { id: '13', label: '13', dx: 0, dy: -40, labelSide: 'right' },
      { id: '14', label: '14', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { triggered: false },
    descriptionAr: 'مفتاح ميكانيكي بعجلة يغلق ملامسه عند وصول الجزء المتحرك لنهاية المشوار.',
  },
  limit_nc: {
    type: 'limit_nc',
    category: 'sensors',
    nameAr: 'مفتاح نهاية شوط مغلق (Limit NC)',
    shortAr: 'نهاية شوط NC',
    iecCode: 'SQ',
    defaultTagPrefix: 'SQ',
    width: 60,
    height: 80,
    pins: [
      { id: '11', label: '11', dx: 0, dy: -40, labelSide: 'right' },
      { id: '12', label: '12', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { triggered: false },
    descriptionAr: 'مفتاح نهاية شوط مغلق يوقف الحركة تلقائياً عند الوصول للحد الأقصى.',
  },
  float_switch: {
    type: 'float_switch',
    category: 'sensors',
    nameAr: 'عوامة / حساس مستوى خزان',
    shortAr: 'حساس مستوى',
    iecCode: 'SL',
    defaultTagPrefix: 'SL',
    width: 70,
    height: 80,
    pins: [
      { id: '11', label: '11', dx: 0, dy: -40, labelSide: 'right' },
      { id: '14', label: '14', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { sensorValue: 35, setpoint: 80, sensorMode: 'NC', unit: '%' },
    descriptionAr: 'عوامة كهربائية تتحكم بمضخات المياه حسب مستوى الامتلاء في الخزان (%).',
  },
  pressure_switch: {
    type: 'pressure_switch',
    category: 'sensors',
    nameAr: 'حساس ضغط (Pressure Switch)',
    shortAr: 'حساس ضغط',
    iecCode: 'SP',
    defaultTagPrefix: 'SP',
    width: 70,
    height: 80,
    pins: [
      { id: '11', label: '11', dx: 0, dy: -40, labelSide: 'right' },
      { id: '14', label: '14', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { sensorValue: 3.2, setpoint: 6.0, sensorMode: 'NC', unit: 'Bar' },
    descriptionAr: 'مفتاح ضغط صناعي يقطع أو يوصل الدائرة عند بلوغ الضغط المضبوط (Bar).',
  },
  thermostat: {
    type: 'thermostat',
    category: 'sensors',
    nameAr: 'ثيرموستات / حساس حرارة',
    shortAr: 'حساس حرارة',
    iecCode: 'ST',
    defaultTagPrefix: 'ST',
    width: 70,
    height: 80,
    pins: [
      { id: '11', label: '11', dx: 0, dy: -40, labelSide: 'right' },
      { id: '14', label: '14', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { sensorValue: 32, setpoint: 65, sensorMode: 'NC', unit: '°C' },
    descriptionAr: 'حساس درجة حرارة صناعي للحماية من السخونة الزائدة أو التحكم بالتبريد والتسخين.',
  },

  // ==================== 6. MOTORS, ACTUATORS & INDICATORS ====================
  motor_3p: {
    type: 'motor_3p',
    category: 'loads',
    nameAr: 'محرك ثلاثي الطور (M 3~)',
    shortAr: 'محرك 3 فاز',
    iecCode: 'M',
    defaultTagPrefix: 'M',
    width: 120,
    height: 100,
    pins: [
      { id: 'U', label: 'U', dx: -40, dy: -40, labelSide: 'right' },
      { id: 'V', label: 'V', dx: 0, dy: -40, labelSide: 'right' },
      { id: 'W', label: 'W', dx: 40, dy: -40, labelSide: 'right' },
    ],
    defaultParams: { ratedCurrent: 4.14, ratedPowerKw: 2.2, loadPercent: 100 },
    descriptionAr: 'محرك حثي ثلاثي الطور (U-V-W) مع اتجاه دوران وقراءة تيار الحمل المباشر.',
  },
  motor_3p_6: {
    type: 'motor_3p_6',
    category: 'loads',
    nameAr: 'محرك 6 أطراف (ستار - دلتا)',
    shortAr: 'محرك ستار-دلتا',
    iecCode: 'M',
    defaultTagPrefix: 'M',
    width: 140,
    height: 100,
    pins: [
      { id: 'U1', label: 'U1', dx: -40, dy: -40, labelSide: 'right' },
      { id: 'V1', label: 'V1', dx: 0, dy: -40, labelSide: 'right' },
      { id: 'W1', label: 'W1', dx: 40, dy: -40, labelSide: 'right' },
      { id: 'W2', label: 'W2', dx: -40, dy: 40, labelSide: 'right' },
      { id: 'U2', label: 'U2', dx: 0, dy: 40, labelSide: 'right' },
      { id: 'V2', label: 'V2', dx: 40, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { ratedCurrent: 12.5, ratedPowerKw: 7.5, loadPercent: 100 },
    descriptionAr: 'محرك ثلاثي الطور بستة أطراف (U1-V1-W1 / W2-U2-V2) مخصص لتشغيل ستار-دلتا.',
  },
  motor_1p: {
    type: 'motor_1p',
    category: 'loads',
    nameAr: 'محرك أحادي الطور (M 1~)',
    shortAr: 'محرك 1 فاز',
    iecCode: 'M',
    defaultTagPrefix: 'M',
    width: 80,
    height: 100,
    pins: [
      { id: 'L', label: 'L', dx: -20, dy: -40, labelSide: 'left' },
      { id: 'N', label: 'N', dx: 20, dy: -40, labelSide: 'right' },
    ],
    defaultParams: { ratedCurrent: 3.2, ratedPowerKw: 0.75, loadPercent: 100 },
    descriptionAr: 'محرك كهربائي أحادي الطور 220 فولت للمضخات والمراوح الصغيرة.',
  },
  lamp: {
    type: 'lamp',
    category: 'loads',
    nameAr: 'مصباح إشارة (Pilot Lamp H)',
    shortAr: 'مصباح إشارة H',
    iecCode: 'H',
    defaultTagPrefix: 'H',
    width: 60,
    height: 80,
    pins: [
      { id: 'X1', label: 'X1', dx: 0, dy: -40, labelSide: 'right' },
      { id: 'X2', label: 'X2', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { lampColor: 'green' },
    descriptionAr: 'لمبة بيان للحالة (تشغيل، توقف، عطل) بألوان قياسية متعددة.',
  },
  buzzer: {
    type: 'buzzer',
    category: 'loads',
    nameAr: 'جرس / صافرة إنذار (Alarm HA)',
    shortAr: 'جرس إنذار HA',
    iecCode: 'HA',
    defaultTagPrefix: 'HA',
    width: 60,
    height: 80,
    pins: [
      { id: 'X1', label: 'X1', dx: 0, dy: -40, labelSide: 'right' },
      { id: 'X2', label: 'X2', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: {},
    descriptionAr: 'صافرة تنبيه صوتية تعمل عند حدوث أعطال أو إشارات الطوارئ.',
  },
  solenoid: {
    type: 'solenoid',
    category: 'loads',
    nameAr: 'صمام كهربائي سولينويد (YV)',
    shortAr: 'صمام سولينويد',
    iecCode: 'YV',
    defaultTagPrefix: 'YV',
    width: 70,
    height: 80,
    pins: [
      { id: 'A1', label: 'A1', dx: 0, dy: -40, labelSide: 'right' },
      { id: 'A2', label: 'A2', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: {},
    linkableTag: true,
    descriptionAr: 'ملف صمام هوائي أو مائي يفتح التدفق عند تغذيته كهربائياً.',
  },
  vfd_drive: {
    type: 'vfd_drive',
    category: 'control',
    nameAr: 'مغير سرعة إنفرتر (VFD AC Drive)',
    shortAr: 'إنفرتر VFD',
    iecCode: 'U',
    defaultTagPrefix: 'U',
    width: 140,
    height: 100,
    pins: [
      { id: 'L1', label: 'L1', dx: -40, dy: -40, labelSide: 'right' },
      { id: 'L2', label: 'L2', dx: 0, dy: -40, labelSide: 'right' },
      { id: 'L3', label: 'L3', dx: 40, dy: -40, labelSide: 'right' },
      { id: 'U', label: 'U', dx: -40, dy: 40, labelSide: 'right' },
      { id: 'V', label: 'V', dx: 0, dy: 40, labelSide: 'right' },
      { id: 'W', label: 'W', dx: 40, dy: 40, labelSide: 'right' },
      { id: 'FWD', label: 'FWD', dx: 60, dy: -20, labelSide: 'right' },
      { id: 'COM', label: 'COM', dx: 60, dy: 20, labelSide: 'right' },
    ],
    defaultParams: { vfdFrequencyHz: 50 },
    descriptionAr: 'مغير تردد صناعي يتحكم بسرعة المحرك الثلاثي الطور (5–60 Hz) عند وصول إشارة التشغيل FWD-COM.',
  },
  plc_unit: {
    type: 'plc_unit',
    category: 'control',
    nameAr: 'وحدة تحكم منطقي (Compact PLC)',
    shortAr: 'وحدة PLC',
    iecCode: 'KF',
    defaultTagPrefix: 'PLC',
    width: 140,
    height: 100,
    pins: [
      { id: 'V24', label: '+24', dx: -40, dy: -40, labelSide: 'left' },
      { id: 'V0', label: '0V', dx: -20, dy: -40, labelSide: 'right' },
      { id: 'I0', label: 'I0.0', dx: 20, dy: -40, labelSide: 'right' },
      { id: 'I1', label: 'I0.1', dx: 40, dy: -40, labelSide: 'right' },
      { id: 'Q0', label: 'Q0.0', dx: -20, dy: 40, labelSide: 'left' },
      { id: 'Q1', label: 'Q0.1', dx: 20, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { plcProgram: 'DIRECT' },
    descriptionAr: 'وحدة PLC مدمجة تقرأ مداخل الحساسات I0.0 / I0.1 وتشغل مخارج Q0.0 / Q0.1 حسب البرنامج المختار.',
  },
  counter_up: {
    type: 'counter_up',
    category: 'control',
    nameAr: 'عداد نبضات رقمي تصاعدي (Up Counter)',
    shortAr: 'عداد رقمي KC',
    iecCode: 'KC',
    defaultTagPrefix: 'KC',
    width: 90,
    height: 80,
    pins: [
      { id: 'A1', label: 'CNT', dx: -20, dy: -40, labelSide: 'left' },
      { id: 'R', label: 'RST', dx: 20, dy: -40, labelSide: 'right' },
      { id: 'A2', label: 'A2', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { countTarget: 3 },
    linkableTag: true,
    descriptionAr: 'يعد النبضات الكهربائية الواردة على CNT ويغلق ملامساته المساعدة عند بلوغ العدد المطلوب.',
  },
  panel_meter: {
    type: 'panel_meter',
    category: 'protection',
    nameAr: 'جهاز قياس جهد رقمي (Digital Voltmeter)',
    shortAr: 'فولتميتر رقمي PV',
    iecCode: 'PV',
    defaultTagPrefix: 'PV',
    width: 90,
    height: 80,
    pins: [
      { id: 'V1', label: 'V1', dx: -20, dy: -40, labelSide: 'left' },
      { id: 'V2', label: 'V2', dx: 20, dy: -40, labelSide: 'right' },
    ],
    defaultParams: {},
    descriptionAr: 'يعرض قيمة الجهد المباشر بين الطرفين V1 و V2 (230V / 400V AC أو 24V DC).',
  },
  pneumatic_valve: {
    type: 'pneumatic_valve',
    category: 'loads',
    nameAr: 'صمام توجيهي هوائي 5/2 (Solenoid Valve)',
    shortAr: 'صمام هوائي 5/2',
    iecCode: 'YV',
    defaultTagPrefix: 'YV',
    width: 90,
    height: 80,
    pins: [
      { id: 'A1', label: 'A1', dx: 0, dy: -40, labelSide: 'right' },
      { id: 'A2', label: 'A2', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: {},
    linkableTag: true,
    descriptionAr: 'صمام هوائي توجيهي 5/2 يحرك الأسطوانة الهوائية المرتبطة بنفس الرمز YV عند تغذيته.',
  },
  pneumatic_cylinder: {
    type: 'pneumatic_cylinder',
    category: 'loads',
    nameAr: 'أسطوانة هوائية مزدوجة الفعل (Cylinder)',
    shortAr: 'أسطوانة هوائية',
    iecCode: 'YV',
    defaultTagPrefix: 'YV',
    width: 120,
    height: 70,
    pins: [],
    defaultParams: {},
    linkableTag: true,
    descriptionAr: 'أسطوانة هوائية يتمدد مكبسها تلقائياً عند تفعيل الصمام الهوائي المرتبط بنفس الرمز (مثل YV1).',
  },
  soft_starter: {
    type: 'soft_starter',
    category: 'control',
    nameAr: 'بادئ تشغيل ناعم (Soft Starter 3~)',
    nameEn: '3-Phase Soft Starter',
    shortAr: 'سوفت ستارتر',
    iecCode: 'U',
    defaultTagPrefix: 'SS',
    width: 140,
    height: 100,
    pins: [
      { id: 'L1', label: 'L1', dx: -40, dy: -40, labelSide: 'right', kind: 'power' },
      { id: 'L2', label: 'L2', dx: 0, dy: -40, labelSide: 'right', kind: 'power' },
      { id: 'L3', label: 'L3', dx: 40, dy: -40, labelSide: 'right', kind: 'power' },
      { id: 'T1', label: 'T1', dx: -40, dy: 40, labelSide: 'right', kind: 'power' },
      { id: 'T2', label: 'T2', dx: 0, dy: 40, labelSide: 'right', kind: 'power' },
      { id: 'T3', label: 'T3', dx: 40, dy: 40, labelSide: 'right', kind: 'power' },
      { id: 'RUN', label: 'RUN', dx: 60, dy: -20, labelSide: 'right', kind: 'control' },
      { id: 'COM', label: 'COM', dx: 60, dy: 20, labelSide: 'right', kind: 'control' },
    ],
    defaultParams: { rampUpSeconds: 4, rampDownSeconds: 3, initialVoltagePct: 40, ratedCurrent: 32, ratedVoltage: 400 },
    descriptionAr: 'يرفع الجهد المسلط على المحرك الثلاثي تدريجياً لخفض تيار الإقلاع ومنع الصدمة الميكانيكية.',
  },
  ats_switch: {
    type: 'ats_switch',
    category: 'protection',
    nameAr: 'مفتاح تحويل تلقائي (ATS 3P)',
    nameEn: 'Automatic Transfer Switch (ATS)',
    shortAr: 'مفتاح ATS',
    iecCode: 'QA',
    defaultTagPrefix: 'ATS',
    width: 180,
    height: 100,
    pins: [
      { id: 'M1', label: 'M1', dx: -80, dy: -40, labelSide: 'left', kind: 'power' },
      { id: 'M2', label: 'M2', dx: -60, dy: -40, labelSide: 'left', kind: 'power' },
      { id: 'M3', label: 'M3', dx: -40, dy: -40, labelSide: 'left', kind: 'power' },
      { id: 'G1', label: 'G1', dx: 40, dy: -40, labelSide: 'right', kind: 'power' },
      { id: 'G2', label: 'G2', dx: 60, dy: -40, labelSide: 'right', kind: 'power' },
      { id: 'G3', label: 'G3', dx: 80, dy: -40, labelSide: 'right', kind: 'power' },
      { id: 'O1', label: 'O1', dx: -40, dy: 40, labelSide: 'right', kind: 'power' },
      { id: 'O2', label: 'O2', dx: 0, dy: 40, labelSide: 'right', kind: 'power' },
      { id: 'O3', label: 'O3', dx: 40, dy: 40, labelSide: 'right', kind: 'power' },
    ],
    defaultParams: { atsTransferDelay: 3, atsPriority: 'MAINS', atsMode: 'AUTO', ratedCurrent: 100, ratedVoltage: 400 },
    descriptionAr: 'مفتاح تحويل أوتوماتيكي بين الشبكة (M1-M2-M3) والمولد (G1-G2-G3) إلى الحمل (O1-O2-O3) مع زمن انتظار وقفل أمان.',
  },
  resistor_1p: {
    type: 'resistor_1p',
    category: 'loads',
    nameAr: 'مقاومة كهربائية (Resistor R)',
    nameEn: 'Resistor',
    shortAr: 'مقاومة R',
    iecCode: 'R',
    defaultTagPrefix: 'R',
    width: 60,
    height: 80,
    pins: [
      { id: '1', label: '1', dx: 0, dy: -40, labelSide: 'right', kind: 'signal' },
      { id: '2', label: '2', dx: 0, dy: 40, labelSide: 'right', kind: 'signal' },
    ],
    defaultParams: { resistanceOhm: 1000, ratedVoltage: 24 },
    descriptionAr: 'مقاومة كهربائية قياسية تحدد التيار وتحسب شدة التيار المار وفق قانون أوم.',
  },
  capacitor_1p: {
    type: 'capacitor_1p',
    category: 'loads',
    nameAr: 'مكثف كهربائي (Capacitor C)',
    nameEn: 'Capacitor',
    shortAr: 'مكثف C',
    iecCode: 'C',
    defaultTagPrefix: 'C',
    width: 60,
    height: 80,
    pins: [
      { id: '1', label: '1', dx: 0, dy: -40, labelSide: 'right', kind: 'signal' },
      { id: '2', label: '2', dx: 0, dy: 40, labelSide: 'right', kind: 'signal' },
    ],
    defaultParams: { capacitanceUf: 100, ratedVoltage: 400 },
    descriptionAr: 'مكثف لتحسين معامل القدرة أو تنعيم جهد التيار المستمر.',
  },
  diode_1p: {
    type: 'diode_1p',
    category: 'loads',
    nameAr: 'دايود موحد / حماية (Diode VD)',
    nameEn: 'Diode',
    shortAr: 'دايود VD',
    iecCode: 'VD',
    defaultTagPrefix: 'VD',
    width: 60,
    height: 80,
    pins: [
      { id: 'A', label: 'A', dx: 0, dy: -40, labelSide: 'right', kind: 'signal' },
      { id: 'K', label: 'K', dx: 0, dy: 40, labelSide: 'right', kind: 'signal' },
    ],
    defaultParams: { ratedVoltage: 400, ratedCurrent: 1 },
    descriptionAr: 'دايود يسمح بمرور التيار المستمر باتجاه واحد من الأنود (A) إلى الكاثود (K) فقط.',
  },
  generic_symbol: {
    type: 'generic_symbol',
    category: 'control',
    nameAr: 'رمز كهربائي قياسي 2D من المكتبة',
    shortAr: 'رمز 2D قياسي',
    iecCode: 'K',
    defaultTagPrefix: 'K',
    width: 100,
    height: 80,
    pins: [
      { id: '1', label: '1', dx: 0, dy: -40, labelSide: 'right' },
      { id: '2', label: '2', dx: 0, dy: 40, labelSide: 'right' },
    ],
    defaultParams: { closed: false, genericBehavior: 'pass' },
    linkableTag: true,
    descriptionAr: 'رمز كهربائي ثنائي الأبعاد قياسي قابل للتدوير والعكس وتعديل الأطراف والتوصيل المباشر.',
  },
};

export const CATALOG_BY_CATEGORY: Record<ComponentCategory, CatalogItem[]> = {
  power: [],
  protection: [],
  control: [],
  switches: [],
  sensors: [],
  loads: [],
};

Object.values(COMPONENT_CATALOG).forEach((item) => {
  if (item.type !== 'generic_symbol') {
    CATALOG_BY_CATEGORY[item.category].push(item);
  }
});

export function getComponentPins(comp: {
  type: ComponentType;
  scale?: number;
  customPinOffsets?: Record<string, { dx: number; dy: number }>;
  params?: { customPins?: PinDef[]; pinSpacing?: number };
}): PinDef[] {
  let basePins: PinDef[] =
    comp.params?.customPins && comp.params.customPins.length > 0
      ? comp.params.customPins
      : COMPONENT_CATALOG[comp.type]?.pins ?? [];

  if (
    (comp.type === 'source_3p' || comp.type === 'source_3pn') &&
    (!comp.params?.customPins || comp.params.customPins.length === 0)
  ) {
    const pitch = comp.params?.pinSpacing ?? 40;
    if (pitch !== 40 && basePins.length >= 3) {
      const mid = (basePins.length - 1) / 2;
      basePins = basePins.map((p, idx) => ({
        ...p,
        dx: Math.round((idx - mid) * pitch),
      }));
    }
  }

  const scale = comp.scale && comp.scale !== 1 ? comp.scale : 1;
  const offsets = comp.customPinOffsets;
  if (scale === 1 && !offsets) return basePins;

  return basePins.map((p) => {
    const off = offsets?.[p.id];
    return {
      ...p,
      dx: Math.round((p.dx + (off?.dx ?? 0)) * scale),
      dy: Math.round((p.dy + (off?.dy ?? 0)) * scale),
    };
  });
}

export function getComponentSize(comp: {
  type: ComponentType;
  scale?: number;
  params?: { customPins?: PinDef[]; pinSpacing?: number };
}): { width: number; height: number } {
  const scale = comp.scale && comp.scale !== 1 ? comp.scale : 1;
  if (comp.type === 'generic_symbol' && comp.params?.customPins) {
    const pins = comp.params.customPins;
    const maxDx = pins.reduce((m, p) => Math.max(m, Math.abs(p.dx)), 30);
    const maxDy = pins.reduce((m, p) => Math.max(m, Math.abs(p.dy)), 40);
    return {
      width: Math.round(Math.max(80, maxDx * 2 + 40) * scale),
      height: Math.round(Math.max(80, maxDy * 2) * scale),
    };
  }
  if (comp.type === 'source_3p' || comp.type === 'source_3pn') {
    const pitch = comp.params?.pinSpacing ?? 40;
    const count = comp.type === 'source_3p' ? 3 : 4;
    const baseW = Math.max(80, (count - 1) * pitch + 40);
    return {
      width: Math.round(baseW * scale),
      height: Math.round(60 * scale),
    };
  }
  const def = COMPONENT_CATALOG[comp.type];
  return {
    width: Math.round((def?.width ?? 80) * scale),
    height: Math.round((def?.height ?? 80) * scale),
  };
}

export function transformLocalOffset(
  dx: number,
  dy: number,
  rotation: 0 | 90 | 180 | 270 = 0,
  flipX = false,
  flipY = false
): { dx: number; dy: number } {
  const fx = flipX ? -dx : dx;
  const fy = flipY ? -dy : dy;
  switch (rotation) {
    case 90:
      return { dx: -fy, dy: fx };
    case 180:
      return { dx: -fx, dy: -fy };
    case 270:
      return { dx: fy, dy: -fx };
    default:
      return { dx: fx, dy: fy };
  }
}

export function getPinWorldPos(
  comp: {
    type: ComponentType;
    x: number;
    y: number;
    rotation?: 0 | 90 | 180 | 270;
    flipX?: boolean;
    flipY?: boolean;
    scale?: number;
    customPinOffsets?: Record<string, { dx: number; dy: number }>;
    params?: { customPins?: PinDef[]; pinSpacing?: number };
  },
  pinId: string
) {
  const pins = getComponentPins(comp);
  const pin = pins.find((p) => p.id === pinId);
  if (!pin) return { x: comp.x, y: comp.y };
  const t = transformLocalOffset(pin.dx, pin.dy, comp.rotation ?? 0, comp.flipX, comp.flipY);
  return { x: Math.round(comp.x + t.dx), y: Math.round(comp.y + t.dy) };
}

export function inferGenericBehavior(record: LibraryComponentRecord): GenericBehavior {
  const cat = record.category;
  const name = `${record.nameEn} ${record.iecSymbolKind}`.toLowerCase();
  if (cat === 'switches' || cat === 'safety') {
    if (name.includes('nc') || name.includes('stop') || name.includes('emergency')) {
      return 'switch_nc';
    }
    return 'switch_no';
  }
  if (cat === 'sensors') return 'sensor';
  if (cat === 'measurement') return 'meter';
  if (cat === 'contactors' || cat === 'relays' || cat === 'timers_counters') {
    if (name.includes('nc')) return 'switch_nc';
    if (name.includes('no') || name.includes('contact')) return 'switch_no';
    return 'coil';
  }
  if (cat === 'protection' || cat === 'wiring_accessories' || cat === 'passive_control') {
    return 'pass';
  }
  if (cat === 'signaling' || cat === 'electrical_loads' || cat === 'motor_control' || cat === 'electromechanical') {
    return 'load';
  }
  return 'pass';
}

export function buildGenericPinsFromLibrary(record: LibraryComponentRecord): PinDef[] {
  const raw = record.terminals.slice(0, 8);
  if (raw.length === 0) {
    return [
      { id: '1', label: '1', dx: 0, dy: -40, labelSide: 'right', roleAr: 'مدخل' },
      { id: '2', label: '2', dx: 0, dy: 40, labelSide: 'right', roleAr: 'مخرج' },
    ];
  }
  if (raw.length === 1) {
    return [
      {
        id: raw[0].id || '1',
        label: raw[0].label || '1',
        dx: 0,
        dy: 40,
        labelSide: 'right',
        roleAr: raw[0].roleAr,
      },
    ];
  }
  if (raw.length === 2) {
    return [
      {
        id: raw[0].id || '1',
        label: raw[0].label || '1',
        dx: 0,
        dy: -40,
        labelSide: 'right',
        roleAr: raw[0].roleAr,
      },
      {
        id: raw[1].id || '2',
        label: raw[1].label || '2',
        dx: 0,
        dy: 40,
        labelSide: 'right',
        roleAr: raw[1].roleAr,
      },
    ];
  }

  // Split evenly into top row (y = -40) and bottom row (y = +40) snapped strictly to 20px grid
  const topCount = Math.ceil(raw.length / 2);
  const botCount = raw.length - topCount;
  const pins: PinDef[] = [];

  const spreadX = (idx: number, count: number): number => {
    if (count === 1) return 0;
    if (count === 2) return idx === 0 ? -20 : 20;
    if (count === 3) return (idx - 1) * 40;
    return (idx - 1.5) * 40;
  };

  for (let i = 0; i < topCount; i++) {
    const t = raw[i];
    const dx = Math.round(spreadX(i, topCount) / 20) * 20;
    pins.push({
      id: t.id || `T${i + 1}`,
      label: t.label || `${i + 1}`,
      dx,
      dy: -40,
      labelSide: dx < 0 ? 'left' : 'right',
      roleAr: t.roleAr,
    });
  }

  for (let i = 0; i < botCount; i++) {
    const t = raw[topCount + i];
    const dx = Math.round(spreadX(i, botCount) / 20) * 20;
    pins.push({
      id: t.id || `B${i + 1}`,
      label: t.label || `${topCount + i + 1}`,
      dx,
      dy: 40,
      labelSide: dx < 0 ? 'left' : 'right',
      roleAr: t.roleAr,
    });
  }

  return pins;
}

export function getNextTag(prefix: string, existingTags: string[]): string {
  const cleanPrefix = prefix.replace(/[^A-Za-z0-9+_-]/g, '') || 'K';
  if (['L1', 'L2', 'L3', 'N', 'PE', '+24V', '0V'].includes(cleanPrefix)) {
    return cleanPrefix;
  }
  let n = 1;
  while (existingTags.includes(`${cleanPrefix}${n}`)) {
    n++;
  }
  return `${cleanPrefix}${n}`;
}
