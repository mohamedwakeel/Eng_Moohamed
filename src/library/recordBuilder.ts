import {
  CurrentFilterGroup,
  LibraryCategoryId,
  LibraryCategoryMeta,
  LibraryComponentRecord,
  ManufacturerModel,
  Model3DArchetype,
  SimulationSupportLevel,
  TerminalSpec,
  VoltageFilterGroup,
} from './types';
import { ComponentType } from '../sim/types';

export const LIBRARY_CATEGORIES: LibraryCategoryMeta[] = [
  {
    id: 'switches',
    order: 1,
    nameEn: 'Switches & Push Buttons',
    nameAr: 'المفاتيح والأزرار الضاغطة',
    shortAr: 'المفاتيح والأزرار',
    accentHex: '#38bdf8',
    descriptionAr: 'أزرار التشغيل والإيقاف، مفاتيح الاختيار، نهايات الشوط، ومفاتيح الحالة الميكانيكية.',
  },
  {
    id: 'contactors',
    order: 2,
    nameEn: 'Contactors',
    nameAr: 'الكونتاكتورات وملحقاتها',
    shortAr: 'الكونتاكتورات',
    accentHex: '#22c55e',
    descriptionAr: 'كونتاكتورات القوى والمساعدة، العكس، ستار-دلتا، والملامسات والملفات والمكونات الداخلية.',
  },
  {
    id: 'relays',
    order: 3,
    nameEn: 'Relays',
    nameAr: 'المرحلات (الريليهات) والحماية',
    shortAr: 'المرحلات',
    accentHex: '#10b981',
    descriptionAr: 'مرحلات التحكم والربط، مراقبة الجهد والتيار والفازات، وحماية المحركات والمحولات.',
  },
  {
    id: 'timers_counters',
    order: 4,
    nameEn: 'Timers & Counters',
    nameAr: 'المؤقتات والعدادات',
    shortAr: 'المؤقتات والعدادات',
    accentHex: '#f59e0b',
    descriptionAr: 'تايمرات التأخير الزمني، ستار-دلتا، الدورية، العدادات الرقمية والميكانيكية وعدادات الساعات.',
  },
  {
    id: 'protection',
    order: 5,
    nameEn: 'Protection Devices',
    nameAr: 'أجهزة الحماية والقواطع',
    shortAr: 'أجهزة الحماية',
    accentHex: '#ef4444',
    descriptionAr: 'القواطع الأوتوماتيكية والمقولبة والهوائية، الفيوزات، الحماية التفاضلية، ومانعات الصواعق.',
  },
  {
    id: 'sensors',
    order: 6,
    nameEn: 'Sensors',
    nameAr: 'الحساسات والمحولات الصناعية',
    shortAr: 'الحساسات',
    accentHex: '#a855f7',
    descriptionAr: 'الحساسات التقاربية والضوئية والليزرية والحرارية وحساسات الضغط والتدفق والإنكودر.',
  },
  {
    id: 'plc_automation',
    order: 7,
    nameEn: 'PLC & Industrial Automation',
    nameAr: 'أجهزة PLC والأتمتة الصناعية',
    shortAr: 'PLC والأتمتة',
    accentHex: '#06b6d4',
    descriptionAr: 'وحدات التحكم المنطقي القابلة للبرمجة، شاشات HMI، أنظمة SCADA وDCS، ومتحكمات PID.',
  },
  {
    id: 'motor_control',
    order: 8,
    nameEn: 'Motor Control',
    nameAr: 'التحكم بالمحركات ومغيرات السرعة',
    shortAr: 'تحكم المحركات',
    accentHex: '#3b82f6',
    descriptionAr: 'مغيرات السرعة VFD، البادئ الناعم، السيرفو والستبر، ودوائر الكبح والبدء المتنوعة.',
  },
  {
    id: 'power_supply',
    order: 9,
    nameEn: 'Power Supply',
    nameAr: 'مزودات الطاقة والمحولات',
    shortAr: 'مزودات الطاقة',
    accentHex: '#f97316',
    descriptionAr: 'محولات التحكم والعزل، باور سبلاي DC، أنظمة UPS والبطاريات، المقومات والعاكسات.',
  },
  {
    id: 'signaling',
    order: 10,
    nameEn: 'Signaling & Alarms',
    nameAr: 'المؤشرات والإنذار الضوئي والصوتي',
    shortAr: 'المؤشرات والإنذار',
    accentHex: '#eab308',
    descriptionAr: 'مصابيح الإشارة الملونة، أبراج الإشارة، الأجراس والصفارات، والشاشات الرقمية.',
  },
  {
    id: 'measurement',
    order: 11,
    nameEn: 'Measurement & Monitoring',
    nameAr: 'أجهزة القياس والمراقبة',
    shortAr: 'القياس والمراقبة',
    accentHex: '#14b8a6',
    descriptionAr: 'الأميتر والفولتميتر، عدادات الطاقة، محللات جودة القدرة، محولات CT/VT، ومحولات الإشارة.',
  },
  {
    id: 'wiring_accessories',
    order: 12,
    nameEn: 'Wiring & Terminal Accessories',
    nameAr: 'ملحقات التمديد والأطراف والكابلات',
    shortAr: 'الأطراف والكابلات',
    accentHex: '#94a3b8',
    descriptionAr: 'الروزتات (Terminal Blocks)، سكة DIN، مجاري الأسلاك، الغلاندات، والكابلات الصناعية.',
  },
  {
    id: 'electronics',
    order: 13,
    nameEn: 'Electronic Components',
    nameAr: 'المكونات الإلكترونية وأشباه الموصلات',
    shortAr: 'الإلكترونيات',
    accentHex: '#ec4899',
    descriptionAr: 'المقاومات والمكثفات والملفات، الدايودات، الترانزستورات، MOSFET/IGBT، والمتكاملات.',
  },
  {
    id: 'safety',
    order: 14,
    nameEn: 'Safety Control',
    nameAr: 'أنظمة التحكم بالسلامة الصناعية',
    shortAr: 'السلامة الصناعية',
    accentHex: '#dc2626',
    descriptionAr: 'ستائر الضوء، الماسحات الليزرية، مرحلات السلامة، مفاتيح الأمان، والتحكم باليدين.',
  },
  {
    id: 'electromechanical',
    order: 15,
    nameEn: 'Electromechanical Components',
    nameAr: 'المكونات الكهروميكانيكية والمحركات',
    shortAr: 'الكهروميكانيك',
    accentHex: '#0ea5e9',
    descriptionAr: 'المحركات الكهربائية بأنواعها، الصمامات اللولبية، المشغلات الخطية والدوارة، والفرامل.',
  },
  {
    id: 'pneumatic_hydraulic',
    order: 16,
    nameEn: 'Pneumatic & Hydraulic Control',
    nameAr: 'التحكم الهوائي والهيدروليكي',
    shortAr: 'الهوائي والهيدروليكي',
    accentHex: '#6366f1',
    descriptionAr: 'الصمامات التوجيهية 3/2 و5/2 و5/3، الأسطوانات الهوائية والهيدروليكية، ووحدات FRL.',
  },
  {
    id: 'passive_control',
    order: 17,
    nameEn: 'Passive & Control Circuit Components',
    nameAr: 'مكونات دوائر القدرة واللوحات المساعدة',
    shortAr: 'مكونات القدرة المساعدة',
    accentHex: '#84cc16',
    descriptionAr: 'الباسبارات، المكثفات والمفاعلات، سخانات ومراوح اللوحات، ومفاتيح التحويل ATS.',
  },
  {
    id: 'control_panel',
    order: 18,
    nameEn: 'Control Panel Components',
    nameAr: 'مكونات لوحات التحكم الكهربائية',
    shortAr: 'لوحات التحكم',
    accentHex: '#64748b',
    descriptionAr: 'الهياكل المعدنية، الأقفال والمفصلات، ألواح التثبيت، التهوية، وتنظيم الكابلات.',
  },
  {
    id: 'industrial_comm',
    order: 19,
    nameEn: 'Industrial Communication',
    nameAr: 'الاتصالات والشبكات الصناعية',
    shortAr: 'الشبكات الصناعية',
    accentHex: '#0284c7',
    descriptionAr: 'مبدلات الإيثرنت الصناعي، Modbus، Profibus، Profinet، CANopen، والألياف الضوئية.',
  },
  {
    id: 'electrical_loads',
    order: 20,
    nameEn: 'Electrical Loads',
    nameAr: 'الأحمال الكهربائية الصناعية',
    shortAr: 'الأحمال الكهربائية',
    accentHex: '#2563eb',
    descriptionAr: 'المضخات والغواطس، الضواغط والمراوح، السخانات والأفران، السيور الناقلة، والمولدات.',
  },
];

export interface CompactItemSeed {
  id: string;
  nameEn: string;
  nameAr: string;
  iecCode: string;
  subCategoryAr: string;
  secondaryCategories?: LibraryCategoryId[];
  archetype?: Model3DArchetype;
  accentColor?: string;
  bodyColor?: string;
  poles?: number;
  dinMountable?: boolean;
  terminals?: TerminalSpec[];
  ratedVoltage?: string;
  voltageGroup?: VoltageFilterGroup;
  ratedCurrent?: string;
  currentGroup?: CurrentFilterGroup;
  ratedFrequency?: string;
  functionAr?: string;
  operatingPrincipleAr?: string;
  wiringDiagramAr?: string;
  practicalExamplesAr?: string[];
  commonFaultsAr?: string[];
  inspectionMethodAr?: string;
  simulatorTestGuideAr?: string;
  manufacturers?: ManufacturerModel[];
  simulationStatus?: SimulationSupportLevel;
  simType?: ComponentType;
  simDefaultParams?: Record<string, unknown>;
}

export interface CategoryTemplate {
  category: LibraryCategoryId;
  defaultArchetype: Model3DArchetype;
  defaultAccent: string;
  defaultBody: string;
  defaultDinMountable: boolean;
  defaultVoltage: string;
  defaultVoltageGroup: VoltageFilterGroup;
  defaultCurrent: string;
  defaultCurrentGroup: CurrentFilterGroup;
  defaultFrequency: string;
  defaultTerminals: TerminalSpec[];
  defaultManufacturers: ManufacturerModel[];
  cutawayNoteAr: string;
  wiringPatternAr: string;
  inspectionTemplateAr: string;
  faultsTemplateAr: string[];
  examplesTemplateAr: string[];
  limitsTemplateAr: string;
}

export function hydrateRecord(
  seed: CompactItemSeed,
  tpl: CategoryTemplate
): LibraryComponentRecord {
  const terminals = seed.terminals ?? tpl.defaultTerminals;
  const ratedVoltage = seed.ratedVoltage ?? tpl.defaultVoltage;
  const ratedCurrent = seed.ratedCurrent ?? tpl.defaultCurrent;
  const ratedFrequency = seed.ratedFrequency ?? tpl.defaultFrequency;
  const simStatus: SimulationSupportLevel =
    seed.simulationStatus ?? (seed.simType ? 'full_interactive' : 'behavioral_model');

  const functionAr =
    seed.functionAr ??
    `يعمل مكون "${seed.nameAr}" (${seed.nameEn}) ضمن منظومة ${seed.subCategoryAr} لأداء وظيفة التحكم أو الحماية أو القياس بدقة صناعية وفق معايير IEC.`;

  const operatingPrincipleAr =
    seed.operatingPrincipleAr ??
    `يعتمد تشغيل ${seed.nameAr} على معالجة الإشارة الكهربائية أو الميكانيكية المطبقة على أطرافه (${terminals
      .slice(0, 4)
      .map((t) => t.label)
      .join(' - ')}) وتغيير حالة الخرج أو الملامسات أو القدرة الممررة وفق الخصائص المضبوطة من الشركة المصنعة.`;

  const wiringDiagramAr =
    seed.wiringDiagramAr ??
    `${tpl.wiringPatternAr} — أطراف التوصيل القياسية: ${terminals.map((t) => `${t.label} (${t.roleAr})`).join('، ')}.`;

  const simulatorTestGuideAr =
    seed.simulatorTestGuideAr ??
    (seed.simType
      ? `اضغط على "إضافة إلى المختبر" لإدراج ${seed.nameAr} مباشرة في ساحة المحاكاة، وصّل أطرافه (${terminals
          .slice(0, 3)
          .map((t) => t.label)
          .join(', ')}) بمصدر التغذية والحمل ثم فعّل وضع المحاكاة لاختبار الاستجابة الحية.`
      : `يمكن إدراج نموذج سلوكي لـ ${seed.nameAr} في المختبر أو معاينة مجسمه ثلاثي الأبعاد وفتح الغطاء الداخلي لفحص الأجزاء وأرقام الأطراف.`);

  return {
    id: seed.id,
    nameAr: seed.nameAr,
    nameEn: seed.nameEn,
    iecCode: seed.iecCode,
    category: tpl.category,
    secondaryCategories: seed.secondaryCategories,
    subCategoryAr: seed.subCategoryAr,
    iecSymbolKind: seed.simType ?? seed.archetype ?? tpl.defaultArchetype,
    model3d: {
      archetype: seed.archetype ?? tpl.defaultArchetype,
      accentColor: seed.accentColor ?? tpl.defaultAccent,
      bodyColor: seed.bodyColor ?? tpl.defaultBody,
      poles: seed.poles ?? 3,
      dinMountable: seed.dinMountable ?? tpl.defaultDinMountable,
      hasCutaway: true,
      cutawayNoteAr: tpl.cutawayNoteAr,
    },
    terminals,
    ratedVoltage,
    voltageGroup: seed.voltageGroup ?? tpl.defaultVoltageGroup,
    ratedCurrent,
    currentGroup: seed.currentGroup ?? tpl.defaultCurrentGroup,
    ratedFrequency,
    functionAr,
    operatingPrincipleAr,
    wiringDiagramAr,
    practicalExamplesAr: seed.practicalExamplesAr ?? tpl.examplesTemplateAr,
    commonFaultsAr: seed.commonFaultsAr ?? tpl.faultsTemplateAr,
    inspectionMethodAr: seed.inspectionMethodAr ?? tpl.inspectionTemplateAr,
    simulatorTestGuideAr,
    manufacturers: seed.manufacturers ?? tpl.defaultManufacturers,
    technicalSpecs: [
      { labelAr: 'الرمز القياسي (IEC)', value: seed.iecCode },
      { labelAr: 'الجهد المقنن (قابل للتخصيص)', value: ratedVoltage },
      { labelAr: 'التيار المقنن (قابل للتخصيص)', value: ratedCurrent },
      { labelAr: 'التردد التشغيلي', value: ratedFrequency },
      {
        labelAr: 'التثبيت الميكانيكي',
        value: (seed.dinMountable ?? tpl.defaultDinMountable)
          ? 'سكة DIN 35mm / لوحة تثبيت'
          : 'تثبيت لوحي / ميداني صناعي',
      },
      { labelAr: 'عدد الأطراف القياسية', value: `${terminals.length} أطراف` },
    ],
    operatingLimitsAr: tpl.limitsTemplateAr,
    simulationStatus: simStatus,
    simType: seed.simType,
    simDefaultParams: seed.simDefaultParams,
  };
}
