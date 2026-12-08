import { CategoryTemplate, CompactItemSeed, hydrateRecord } from './recordBuilder';
import { LibraryComponentRecord } from './types';

// ============================================================================
// 15. ELECTROMECHANICAL COMPONENTS
// ============================================================================
const ELECTROMECH_TPL: CategoryTemplate = {
  category: 'electromechanical',
  defaultArchetype: 'motor_3ph',
  defaultAccent: '#0ea5e9',
  defaultBody: '#1e3a5f',
  defaultDinMountable: false,
  defaultVoltage: '230/400V AC 3~ (أو 24V DC للمشغلات)',
  defaultVoltageGroup: '400VAC',
  defaultCurrent: '1.5A – 120A (حسب القدرة kW)',
  defaultCurrentGroup: 'POWER',
  defaultFrequency: '50 / 60 Hz',
  defaultTerminals: [
    { id: 'U1', label: 'U1', roleAr: 'بداية الملف الأول', kind: 'power' },
    { id: 'V1', label: 'V1', roleAr: 'بداية الملف الثاني', kind: 'power' },
    { id: 'W1', label: 'W1', roleAr: 'بداية الملف الثالث', kind: 'power' },
    { id: 'PE', label: 'PE', roleAr: 'تأريض الجسم المعدني', kind: 'earth' },
  ],
  defaultManufacturers: [
    { brand: 'ABB', series: 'M3BP / M2BAX', model: 'M2BAX 100LA 4 (2.2kW)', voltageOptions: ['230/400V AC', '400/690V AC'], currentOptions: ['4.6A', '7.8A', '15A'] },
    { brand: 'Siemens', series: 'SIMOTICS GP 1LE1', model: '1LE1001-1AA42-2FA4', voltageOptions: ['230/400V AC', '400/690V AC'], currentOptions: ['4.4A', '11A', '22A'] },
    { brand: 'SEW-EURODRIVE', series: 'DRN / BMG', model: 'DRN100L4/BE5', voltageOptions: ['400V AC 3~', '24V DC Brake'], currentOptions: ['5A', '12A'] },
  ],
  cutawayNoteAr: 'يكشف الغطاء المقطعي عن ملفات الستاتور النحاسية، العضو الدوار (القفص السنجابي)، كراسي التحميل والمروحة الخلفية.',
  wiringPatternAr: 'يوصل المحرك عبر قاطع حماية وكونتاكتور وأوفرلود حراري مع توصيل التأريض PE على جسم المحرك دائماً',
  inspectionTemplateAr: 'قياس مقاومة العزل بالميجر (≥ 100MΩ عند 500V)، قياس توازن مقاومة الملفات U-V-W بالأوم، وفحص رولمان البلي ميكانيكياً.',
  faultsTemplateAr: [
    'احتراق أحد ملفات الستاتور بسبب سقوط فاز (Single Phasing) أو حمل زائد',
    'تآكل كراسي التحميل (Bearings) وارتفاع الاهتزاز والصوت',
    'انهيار العزل الكهربائي وتسريب إلى الجسم الأرضي',
  ],
  examplesTemplateAr: [
    'تشغيل مضخات المياه والمراوح والسيور الناقلة الصناعية',
    'تحريك البوابات والصمامات والمكابس الكهروميكانيكية',
  ],
  limitsTemplateAr: 'فئة العزل القياسية Class F/H، درجة الحماية IP55، أقصى حرارة محيطة 40°C بدون خفض القدرة.',
};

const ELECTROMECH_SEEDS: CompactItemSeed[] = [
  { id: 'em_solenoid_coil', nameEn: 'Solenoid Coil', nameAr: 'ملف سولينويد كهرومغناطيسي', iecCode: 'YV', subCategoryAr: 'مشغلات مغناطيسية', archetype: 'solenoid_valve', ratedVoltage: '24V DC / 230V AC', voltageGroup: '24VDC', currentGroup: 'CONTROL', ratedCurrent: '0.2A – 1.2A', terminals: [{ id: 'A1', label: 'A1', roleAr: 'تغذية الملف', kind: 'control' }, { id: 'A2', label: 'A2', roleAr: 'رجوع الملف', kind: 'control' }, { id: 'PE', label: 'PE', roleAr: 'تأريض', kind: 'earth' }], simType: 'solenoid' },
  { id: 'em_solenoid_valve', nameEn: 'Solenoid Valve', nameAr: 'صمام كهربائي سولينويد (ماء/هواء/زيت)', iecCode: 'YV', subCategoryAr: 'صمامات كهربائية', secondaryCategories: ['electrical_loads'], archetype: 'solenoid_valve', ratedVoltage: '24V DC / 230V AC', voltageGroup: '24VDC', currentGroup: 'CONTROL', ratedCurrent: '0.3A – 1.5A', terminals: [{ id: 'A1', label: 'A1', roleAr: 'طرف الملف 1', kind: 'control' }, { id: 'A2', label: 'A2', roleAr: 'طرف الملف 2', kind: 'control' }, { id: 'PE', label: 'PE', roleAr: 'تأريض', kind: 'earth' }], simType: 'solenoid' },
  { id: 'em_linear_act', nameEn: 'Linear Actuator', nameAr: 'مشغل خطي كهربائي (Linear Actuator)', iecCode: 'MA', subCategoryAr: 'مشغلات ميكانيكية', archetype: 'pneumatic_cylinder', ratedVoltage: '24V DC / 230V AC', voltageGroup: '24VDC', currentGroup: 'CONTROL', simType: 'solenoid' },
  { id: 'em_rotary_act', nameEn: 'Rotary Actuator', nameAr: 'مشغل دوار كهربائي للصمامات (Rotary Actuator)', iecCode: 'MA', subCategoryAr: 'مشغلات ميكانيكية', archetype: 'solenoid_valve', ratedVoltage: '24V DC / 230V AC', voltageGroup: '230VAC', currentGroup: 'CONTROL', simType: 'solenoid' },
  { id: 'em_electromagnet', nameEn: 'Electromagnet', nameAr: 'مغناطيس كهربائي للرفع والتثبيت', iecCode: 'YM', subCategoryAr: 'مشغلات مغناطيسية', archetype: 'solenoid_valve', ratedVoltage: '24V DC / 110V DC', voltageGroup: '24VDC', currentGroup: 'POWER', simType: 'solenoid' },
  { id: 'em_brake_coil', nameEn: 'Brake Coil', nameAr: 'ملف فرامل كهرومغناطيسية', iecCode: 'YB', subCategoryAr: 'أنظمة الكبح', archetype: 'solenoid_valve', ratedVoltage: '24V DC / 96V DC / 190V DC', voltageGroup: '24VDC', currentGroup: 'CONTROL', simType: 'solenoid' },
  { id: 'em_em_brake', nameEn: 'Electromagnetic Brake', nameAr: 'فرامل كهرومغناطيسية آمنة عند انقطاع التيار (Fail-Safe)', iecCode: 'YB', subCategoryAr: 'أنظمة الكبح', archetype: 'motor_3ph', ratedVoltage: '24V DC / 230V AC', voltageGroup: '230VAC', currentGroup: 'CONTROL', simType: 'solenoid' },
  { id: 'em_electric_motor', nameEn: 'Electric Motor', nameAr: 'محرك كهربائي صناعي عام', iecCode: 'M', subCategoryAr: 'محركات كهربائية', simType: 'motor_3p' },
  { id: 'em_1ph_motor', nameEn: 'Single Phase Motor', nameAr: 'محرك كهربائي أحادي الطور (1~ 230V)', iecCode: 'M', subCategoryAr: 'محركات أحادية الطور', secondaryCategories: ['electrical_loads'], ratedVoltage: '230V AC 1~', voltageGroup: '230VAC', ratedCurrent: '1.5A – 16A', terminals: [{ id: 'L', label: 'L', roleAr: 'طور 230V', kind: 'power' }, { id: 'N', label: 'N', roleAr: 'بارد N', kind: 'power' }, { id: 'PE', label: 'PE', roleAr: 'تأريض', kind: 'earth' }], simType: 'motor_1p' },
  { id: 'em_3ph_motor', nameEn: 'Three Phase Motor', nameAr: 'محرك كهربائي ثلاثي الطور (3~ 400V)', iecCode: 'M', subCategoryAr: 'محركات ثلاثية الطور', secondaryCategories: ['electrical_loads'], simType: 'motor_3p' },
  { id: 'em_dc_motor', nameEn: 'DC Motor', nameAr: 'محرك تيار مستمر (DC Shunt/PM Motor)', iecCode: 'M', subCategoryAr: 'محركات تيار مستمر', ratedVoltage: '24V / 48V / 180V / 400V DC', voltageGroup: '24VDC', terminals: [{ id: 'A1', label: 'A1 (+)', roleAr: 'موجب المنتج', kind: 'power' }, { id: 'A2', label: 'A2 (-)', roleAr: 'سالب المنتج', kind: 'power' }], simType: 'motor_1p' },
  { id: 'em_induction_motor', nameEn: 'Induction Motor', nameAr: 'محرك حثي لا تزامني ثلاثي الطور', iecCode: 'M', subCategoryAr: 'محركات ثلاثية الطور', simType: 'motor_3p' },
  { id: 'em_sync_motor', nameEn: 'Synchronous Motor', nameAr: 'محرك تزامني صناعي (Synchronous Motor)', iecCode: 'M', subCategoryAr: 'محركات تزامنية', simType: 'motor_3p' },
  { id: 'em_squirrel_cage', nameEn: 'Squirrel Cage Motor', nameAr: 'محرك قفص سنجابي 6 أطراف (ستار-دلتا)', iecCode: 'M', subCategoryAr: 'محركات ثلاثية الطور', terminals: [{ id: 'U1', label: 'U1', roleAr: 'ملف U بداية', kind: 'power' }, { id: 'V1', label: 'V1', roleAr: 'ملف V بداية', kind: 'power' }, { id: 'W1', label: 'W1', roleAr: 'ملف W بداية', kind: 'power' }, { id: 'W2', label: 'W2', roleAr: 'ملف W نهاية', kind: 'power' }, { id: 'U2', label: 'U2', roleAr: 'ملف U نهاية', kind: 'power' }, { id: 'V2', label: 'V2', roleAr: 'ملف V نهاية', kind: 'power' }], simType: 'motor_3p_6' },
  { id: 'em_slip_ring', nameEn: 'Slip Ring Motor', nameAr: 'محرك حلقات انزلاق (Wound Rotor)', iecCode: 'M', subCategoryAr: 'محركات قدرة عالية', currentGroup: 'HEAVY', ratedCurrent: '40A – 600A', simType: 'motor_3p_6' },
  { id: 'em_multispeed_motor', nameEn: 'Multi-Speed Motor', nameAr: 'محرك متعدد السرعات (Dahlander 2-Speed)', iecCode: 'M', subCategoryAr: 'محركات خاصة', simType: 'motor_3p_6' },
  { id: 'em_bldc_motor', nameEn: 'BLDC Motor', nameAr: 'محرك عديم الفحمات (Brushless DC Motor)', iecCode: 'M', subCategoryAr: 'محركات دقيقة', ratedVoltage: '24V – 48V DC', voltageGroup: '24VDC', simType: 'motor_3p' },
  { id: 'em_electric_pump', nameEn: 'Electric Pump', nameAr: 'مضخة كهربائية صناعية متكاملة', iecCode: 'M', subCategoryAr: 'معدات دوارة', archetype: 'industrial_load', simType: 'motor_3p' },
  { id: 'em_electric_fan', nameEn: 'Electric Fan', nameAr: 'مروحة سحب وتهوية صناعية', iecCode: 'M', subCategoryAr: 'معدات دوارة', archetype: 'industrial_load', ratedVoltage: '230V / 400V AC', voltageGroup: '230VAC', simType: 'motor_1p' },
  { id: 'em_air_compressor', nameEn: 'Air Compressor', nameAr: 'ضاغط هواء كهربائي صناعي', iecCode: 'M', subCategoryAr: 'معدات ضغط', archetype: 'industrial_load', simType: 'motor_3p' },
  { id: 'em_electric_heater', nameEn: 'Electric Heater', nameAr: 'سخان كهربائي صناعي (Resistance Heater)', iecCode: 'E', subCategoryAr: 'أحمال حرارية', archetype: 'industrial_load', ratedVoltage: '230V / 400V AC', voltageGroup: '400VAC', simType: 'motor_1p' },
];

// ============================================================================
// 16. PNEUMATIC & HYDRAULIC CONTROL
// ============================================================================
const PNEUMATIC_TPL: CategoryTemplate = {
  category: 'pneumatic_hydraulic',
  defaultArchetype: 'solenoid_valve',
  defaultAccent: '#6366f1',
  defaultBody: '#1e293b',
  defaultDinMountable: false,
  defaultVoltage: '24V DC / هواء مضغوط 2–10 Bar',
  defaultVoltageGroup: 'PNEUMATIC_MECH',
  defaultCurrent: '0.1A – 0.5A (لملف الصمام)',
  defaultCurrentGroup: 'NA',
  defaultFrequency: 'DC / 50–60 Hz',
  defaultTerminals: [
    { id: 'A1', label: 'A1 (+24V)', roleAr: 'تغذية ملف الصمام', kind: 'control' },
    { id: 'A2', label: 'A2 (0V)', roleAr: 'رجوع ملف الصمام', kind: 'control' },
    { id: 'P1', label: '1 (P)', roleAr: 'مدخل الهواء المضغوط', kind: 'pneumatic' },
    { id: 'A2p', label: '2 (B)', roleAr: 'مخرج الأسطوانة الخلفي', kind: 'pneumatic' },
    { id: 'A4p', label: '4 (A)', roleAr: 'مخرج الأسطوانة الأمامي', kind: 'pneumatic' },
  ],
  defaultManufacturers: [
    { brand: 'Festo', series: 'VUVG / DSBC / MS6', model: 'VUVG-L14-M52-AT-G18-1R8L', voltageOptions: ['24V DC', '230V AC'], currentOptions: ['0.1A', '0.25A'] },
    { brand: 'SMC', series: 'SY5000 / CP96 / AC40', model: 'SY5120-5LZD-01', voltageOptions: ['24V DC', '110V AC'], currentOptions: ['0.08A', '0.2A'] },
    { brand: 'Bosch Rexroth', series: '4WE6 / R480', model: '4WE 6 D6X/EG24N9K4', voltageOptions: ['24V DC', '230V AC'], currentOptions: ['1.25A'] },
  ],
  cutawayNoteAr: 'يكشف الغطاء الداخلي عن الزلاقة التوجيهية (Spool)، الياي الراجع، الحلقات المانعة للتسرب، أو المكبس الداخلي للأسطوانة.',
  wiringPatternAr: 'يوصل ملف الصمام (A1-A2) بخرج PLC أو ريلاي 24V DC وتوصل منافذ الهواء 2 و4 بغرفتي الأسطوانة عبر خراطيم PU',
  inspectionTemplateAr: 'الضغط على زر التشغيل اليدوي (Manual Override) بالصمام للتأكد من حركة الأسطوانة ميكانيكياً، ثم فحص مقاومة الملف وتغذية 24V.',
  faultsTemplateAr: [
    'تصلب الزلاقة (Spool Sticking) بسبب رطوبة أو شوائب في الهواء المضغوط',
    'تلف حلقات المكبس (O-Ring) وتسريب هواء مستمر من العادم',
    'احتراق ملف السولينويد أو ضعف الضغط الواصل من وحدة FRL',
  ],
  examplesTemplateAr: [
    'أذرع الدفع والفرز والتعبئة على خطوط الإنتاج الآلية',
    'مكابس التشكيل الهيدروليكية وبوابات الصوامع الهوائية',
  ],
  limitsTemplateAr: 'ضغط التشغيل الهوائي 2–10 Bar (والهيدروليكي حتى 315 Bar)، هواء مفلتر 40 ميكرون.',
};

const PNEUMATIC_SEEDS: CompactItemSeed[] = [
  { id: 'pn_valve_2_2', nameEn: '2/2 Directional Valve', nameAr: 'صمام توجيهي 2/2 (فتح/إغلاق)', iecCode: 'YV', subCategoryAr: 'صمامات توجيهية', simType: 'pneumatic_valve' },
  { id: 'pn_valve_3_2', nameEn: '3/2 Directional Valve', nameAr: 'صمام توجيهي 3/2 للأسطوانات أحادية الفعل', iecCode: 'YV', subCategoryAr: 'صمامات توجيهية', simType: 'pneumatic_valve' },
  { id: 'pn_valve_4_2', nameEn: '4/2 Directional Valve', nameAr: 'صمام توجيهي 4/2 للأسطوانات المزدوجة', iecCode: 'YV', subCategoryAr: 'صمامات توجيهية', simType: 'pneumatic_valve' },
  { id: 'pn_valve_5_2', nameEn: '5/2 Directional Valve', nameAr: 'صمام توجيهي هوائي 5/2 (الأكثر شيوعاً)', iecCode: 'YV', subCategoryAr: 'صمامات توجيهية', voltageGroup: '24VDC', simType: 'pneumatic_valve' },
  { id: 'pn_valve_5_3', nameEn: '5/3 Directional Valve', nameAr: 'صمام توجيهي 5/3 بوضع وسطي مغلق/مفرغ', iecCode: 'YV', subCategoryAr: 'صمامات توجيهية', voltageGroup: '24VDC', simType: 'pneumatic_valve' },
  { id: 'pn_solenoid_dir', nameEn: 'Solenoid Directional Valve', nameAr: 'صمام توجيهي كهرومغناطيسي مزدوج الملف', iecCode: 'YV', subCategoryAr: 'صمامات توجيهية', voltageGroup: '24VDC', simType: 'pneumatic_valve' },
  { id: 'pn_manual_valve', nameEn: 'Manual Valve', nameAr: 'صمام توجيهي يدوي بذراع أو زر', iecCode: 'V', subCategoryAr: 'صمامات يدوية', simulationStatus: 'catalog_reference' },
  { id: 'pn_check_valve', nameEn: 'Check Valve', nameAr: 'صمام عدم رجوع (Check Valve)', iecCode: 'V', subCategoryAr: 'صمامات تحكم تدفق', simulationStatus: 'catalog_reference' },
  { id: 'pn_flow_ctrl', nameEn: 'Flow Control Valve', nameAr: 'صمام خنق وتنظيم سرعة الأسطوانة (Flow Control)', iecCode: 'V', subCategoryAr: 'صمامات تحكم تدفق', simulationStatus: 'catalog_reference' },
  { id: 'pn_press_reg', nameEn: 'Pressure Regulator', nameAr: 'منظم ضغط هواء مع ساعة قياس', iecCode: 'PR', subCategoryAr: 'معالجة الهواء', simulationStatus: 'catalog_reference' },
  { id: 'pn_press_relief', nameEn: 'Pressure Relief Valve', nameAr: 'صمام تنفيس وحماية من زيادة الضغط', iecCode: 'PRV', subCategoryAr: 'حماية هوائية/هيدروليكية', simulationStatus: 'catalog_reference' },
  { id: 'pn_safety_valve', nameEn: 'Safety Valve', nameAr: 'صمام أمان ميكانيكي (Safety Relief Valve)', iecCode: 'SV', subCategoryAr: 'حماية هوائية/هيدروليكية', simulationStatus: 'catalog_reference' },
  { id: 'pn_cyl_single', nameEn: 'Single Acting Cylinder', nameAr: 'أسطوانة هوائية أحادية الفعل بياي راجع', iecCode: 'C', subCategoryAr: 'أسطوانات هوائية', archetype: 'pneumatic_cylinder', simType: 'pneumatic_cylinder' },
  { id: 'pn_cyl_double', nameEn: 'Double Acting Cylinder', nameAr: 'أسطوانة هوائية مزدوجة الفعل (Double Acting)', iecCode: 'C', subCategoryAr: 'أسطوانات هوائية', archetype: 'pneumatic_cylinder', simType: 'pneumatic_cylinder' },
  { id: 'pn_cyl_hyd', nameEn: 'Hydraulic Cylinder', nameAr: 'أسطوانة هيدروليكية عالية القوة', iecCode: 'CH', subCategoryAr: 'أنظمة هيدروليكية', archetype: 'pneumatic_cylinder', accentColor: '#f59e0b', simType: 'pneumatic_cylinder' },
  { id: 'pn_frl', nameEn: 'FRL Unit', nameAr: 'وحدة معالجة الهواء المتكاملة (Filter-Regulator-Lubricator)', iecCode: 'FRL', subCategoryAr: 'معالجة الهواء', simulationStatus: 'catalog_reference' },
  { id: 'pn_air_filter', nameEn: 'Air Filter', nameAr: 'فلتر هواء وفاصل ماء ومكثفات', iecCode: 'FL', subCategoryAr: 'معالجة الهواء', simulationStatus: 'catalog_reference' },
  { id: 'pn_air_reg', nameEn: 'Air Regulator', nameAr: 'منظم ضغط هواء ثانوي', iecCode: 'RG', subCategoryAr: 'معالجة الهواء', simulationStatus: 'catalog_reference' },
  { id: 'pn_lubricator', nameEn: 'Lubricator', nameAr: 'وحدة تزييت الهواء المضغوط (Oil Mist Lubricator)', iecCode: 'LB', subCategoryAr: 'معالجة الهواء', simulationStatus: 'catalog_reference' },
  { id: 'pn_compressor', nameEn: 'Compressor', nameAr: 'ضاغط هواء صناعي (Screw/Piston Compressor)', iecCode: 'CP', subCategoryAr: 'توليد الهواء', archetype: 'industrial_load', voltageGroup: '400VAC', currentGroup: 'POWER', simType: 'motor_3p' },
  { id: 'pn_air_receiver', nameEn: 'Air Receiver', nameAr: 'خزان هواء مضغوط صناعي مع صمام أمان', iecCode: 'TK', subCategoryAr: 'توليد الهواء', archetype: 'industrial_load', simulationStatus: 'catalog_reference' },
  { id: 'pn_press_sensor', nameEn: 'Pneumatic Pressure Sensor', nameAr: 'حساس ضغط هواء رقمي مع شاشة وخرج PNP', iecCode: 'SP', subCategoryAr: 'حساسات هوائية', archetype: 'sensor_block', voltageGroup: '24VDC', simType: 'pressure_switch' },
  { id: 'pn_cyl_limit', nameEn: 'Cylinder Limit Switch', nameAr: 'مفتاح نهاية شوط للأسطوانة', iecCode: 'SQ', subCategoryAr: 'حساسات هوائية', archetype: 'limit_switch', voltageGroup: '24VDC', simType: 'limit_no' },
  { id: 'pn_cyl_mag', nameEn: 'Cylinder Magnetic Sensor', nameAr: 'حساس مغناطيسي T-Slot لموضع مكبس الأسطوانة', iecCode: 'BG', subCategoryAr: 'حساسات هوائية', archetype: 'sensor_block', voltageGroup: '24VDC', simType: 'sensor_inductive' },
  { id: 'pn_hose', nameEn: 'Pneumatic Hose', nameAr: 'خرطوم هواء بولي يوريثان (PU Tube 6/8/10mm)', iecCode: 'H', subCategoryAr: 'تمديدات هوائية', archetype: 'din_rail_duct', simulationStatus: 'catalog_reference' },
  { id: 'pn_fitting', nameEn: 'Pneumatic Fitting', nameAr: 'وصلة هواء سريعة (Push-in Fitting QS)', iecCode: 'FT', subCategoryAr: 'تمديدات هوائية', archetype: 'din_rail_duct', simulationStatus: 'catalog_reference' },
  { id: 'pn_hyd_pump', nameEn: 'Hydraulic Pump', nameAr: 'مضخة هيدروليكية ترسية/مكبسية', iecCode: 'HP', subCategoryAr: 'أنظمة هيدروليكية', archetype: 'industrial_load', voltageGroup: '400VAC', currentGroup: 'POWER', simType: 'motor_3p' },
  { id: 'pn_hyd_motor', nameEn: 'Hydraulic Motor', nameAr: 'محرك هيدروليكي عالي العزم', iecCode: 'HM', subCategoryAr: 'أنظمة هيدروليكية', archetype: 'motor_3ph', simulationStatus: 'catalog_reference' },
  { id: 'pn_hyd_tank', nameEn: 'Hydraulic Tank', nameAr: 'خزان زيت هيدروليكي مع مبرد ومؤشر مستوى', iecCode: 'HT', subCategoryAr: 'أنظمة هيدروليكية', archetype: 'industrial_load', simulationStatus: 'catalog_reference' },
  { id: 'pn_hyd_filter', nameEn: 'Hydraulic Filter', nameAr: 'فلتر زيت هيدروليكي عالي الضغط والرجوع', iecCode: 'HF', subCategoryAr: 'أنظمة هيدروليكية', simulationStatus: 'catalog_reference' },
  { id: 'pn_manifold', nameEn: 'Valve Manifold', nameAr: 'مجمع صمامات هوائية متعدد المحطات (Valve Island)', iecCode: 'VM', subCategoryAr: 'صمامات توجيهية', archetype: 'plc_module', voltageGroup: '24VDC', simType: 'pneumatic_valve' },
];

// ============================================================================
// 17. PASSIVE & CONTROL CIRCUIT COMPONENTS
// ============================================================================
const PASSIVE_CTRL_TPL: CategoryTemplate = {
  category: 'passive_control',
  defaultArchetype: 'transformer',
  defaultAccent: '#84cc16',
  defaultBody: '#334155',
  defaultDinMountable: true,
  defaultVoltage: '230V / 400V AC (قابل للتخصيص)',
  defaultVoltageGroup: '400VAC',
  defaultCurrent: '2A – 1600A (حسب السعة)',
  defaultCurrentGroup: 'POWER',
  defaultFrequency: '50 / 60 Hz',
  defaultTerminals: [
    { id: '1', label: '1 / L1', roleAr: 'مدخل', kind: 'power' },
    { id: '2', label: '2 / L2', roleAr: 'مخرج', kind: 'power' },
  ],
  defaultManufacturers: [
    { brand: 'Rittal', series: 'SK / RiLine', model: 'SK 3105.330 / SV 9340', voltageOptions: ['230V AC', '400V AC'], currentOptions: ['2A', '250A', '800A'] },
    { brand: 'SOCOMEC', series: 'ATyS / SIRCO', model: 'ATyS r 4P 125A', voltageOptions: ['400V AC 3~'], currentOptions: ['63A', '125A', '400A', '1600A'] },
    { brand: 'EPCOS / TDK', series: 'PhiCap / PhaseCap', model: 'B32344D4152A000 (15kVAR)', voltageOptions: ['400V AC', '440V AC'], currentOptions: ['20A', '36A'] },
  ],
  cutawayNoteAr: 'يكشف الغطاء الداخلي عن الباسبارات النحاسية المعزولة أو رقائق المكثف ذاتي المعالجة أو آلية التبديل الميكانيكية.',
  wiringPatternAr: 'يركب العنصر ضمن دائرة القدرة أو مناخ اللوحة حسب وظيفته مع الالتزام بمسافات العزل والتهوية القياسية',
  inspectionTemplateAr: 'فحص السعة (uF) للمكثفات، مقاومة التسخين بالأوم للسخانات، وثبات شد براغي الباسبارات بعزم قياسي.',
  faultsTemplateAr: [
    'انتفاخ أو نقص سعة مكثفات تحسين معامل القدرة أو بدء المحرك',
    'ارتفاع حرارة نقاط ربط الباسبارات بسبب ارتخاء البراغي',
    'انسداد فلتر مروحة اللوحة وارتفاع حرارة الإنفرتر والـ PLC',
  ],
  examplesTemplateAr: [
    'لوحات تحسين معامل القدرة (PFC) ولوحات التبديل التلقائي ATS بين الشبكة والمولد',
    'تبريد وتسخين لوحات التحكم ومنع التكاثف في البيئات الرطبة',
  ],
  limitsTemplateAr: 'التأكد من تفريغ المكثفات لمدة 5 دقائق قبل الصيانة، والالتزام بتيار القصر المقنن للباسبارات (Icw).',
};

const PASSIVE_CTRL_SEEDS: CompactItemSeed[] = [
  { id: 'pc_transformer', nameEn: 'Transformer', nameAr: 'محول كهربائي صناعي عام', iecCode: 'T', subCategoryAr: 'محولات', simType: 'smps_24v' },
  { id: 'pc_ctrl_ct', nameEn: 'Control Current Transformer', nameAr: 'محول تيار لدوائر التحكم والقياس', iecCode: 'TA', subCategoryAr: 'محولات تيار', archetype: 'panel_meter', simType: 'panel_meter' },
  { id: 'pc_power_res', nameEn: 'Power Resistor', nameAr: 'مقاومة قدرة صناعية عالية التحمل', iecCode: 'R', subCategoryAr: 'مقاومات قدرة', archetype: 'electronic_passive' },
  { id: 'pc_start_res', nameEn: 'Starting Resistor', nameAr: 'مقاومة بدء حركة لتخفيف تيار الإقلاع', iecCode: 'R', subCategoryAr: 'مقاومات قدرة', archetype: 'electronic_passive' },
  { id: 'pc_disch_res', nameEn: 'Discharge Resistor', nameAr: 'مقاومة تفريغ أمان لمكثفات القدرة', iecCode: 'R', subCategoryAr: 'مقاومات قدرة', archetype: 'electronic_passive' },
  { id: 'pc_run_cap', nameEn: 'Run Capacitor', nameAr: 'مكثف تشغيل دائم للمحركات الأحادية (CBB60)', iecCode: 'C', subCategoryAr: 'مكثفات قدرة', archetype: 'electronic_passive', ratedVoltage: '450V AC' },
  { id: 'pc_start_cap', nameEn: 'Start Capacitor', nameAr: 'مكثف تقويم عالي السعة (Start Capacitor)', iecCode: 'C', subCategoryAr: 'مكثفات قدرة', archetype: 'electronic_passive', ratedVoltage: '250V / 330V AC' },
  { id: 'pc_cap_bank', nameEn: 'Capacitor Bank', nameAr: 'بطارية مكثفات تحسين معامل القدرة (PFC Bank)', iecCode: 'C', subCategoryAr: 'مكثفات قدرة', archetype: 'enclosure_panel', currentGroup: 'HEAVY', ratedCurrent: '25–600 kVAR' },
  { id: 'pc_reactor', nameEn: 'Reactor', nameAr: 'مفاعل خطي / مرشح توافقيات (Line/Detuned Reactor)', iecCode: 'L', subCategoryAr: 'ملفات ومفاعلات', archetype: 'transformer' },
  { id: 'pc_ind_coil', nameEn: 'Inductor Coil', nameAr: 'ملف حث صناعي (Choke Coil)', iecCode: 'L', subCategoryAr: 'ملفات ومفاعلات', archetype: 'transformer' },
  { id: 'pc_supp_coil', nameEn: 'Suppression Coil', nameAr: 'ملف كبت التداخل والتشويش (EMI Suppression)', iecCode: 'L', subCategoryAr: 'ملفات ومفاعلات', archetype: 'electronic_passive' },
  { id: 'pc_op_coil', nameEn: 'Operating Coil', nameAr: 'ملف تشغيل كهرومغناطيسي للقواطع', iecCode: 'KO', subCategoryAr: 'ملفات قواطع', archetype: 'solenoid_valve', simType: 'coil_ka' },
  { id: 'pc_trip_coil', nameEn: 'Trip Coil', nameAr: 'ملف فصل عن بعد (Shunt Trip Coil MX)', iecCode: 'MX', subCategoryAr: 'ملفات قواطع', archetype: 'solenoid_valve', simType: 'coil_ka' },
  { id: 'pc_close_coil', nameEn: 'Closing Coil', nameAr: 'ملف غلق كهربائي للقواطع الهوائية (XF)', iecCode: 'XF', subCategoryAr: 'ملفات قواطع', archetype: 'solenoid_valve', simType: 'coil_ka' },
  { id: 'pc_panel_heater', nameEn: 'Panel Heater', nameAr: 'سخان لوحات ضد الرطوبة والتكاثف (PTC Heater)', iecCode: 'EH', subCategoryAr: 'مناخ اللوحة', archetype: 'industrial_load', ratedVoltage: '230V AC', voltageGroup: '230VAC', simType: 'motor_1p' },
  { id: 'pc_panel_thermo', nameEn: 'Panel Thermostat', nameAr: 'ثيرموستات لوحة تحكم DIN (أزرق للتبريد / أحمر للتسخين)', iecCode: 'ST', subCategoryAr: 'مناخ اللوحة', archetype: 'timer_digital', ratedVoltage: '230V AC', voltageGroup: '230VAC', simType: 'thermostat' },
  { id: 'pc_panel_fan', nameEn: 'Panel Cooling Fan', nameAr: 'مروحة تبريد لوحات تحكم كهربائية', iecCode: 'EV', subCategoryAr: 'مناخ اللوحة', archetype: 'industrial_load', ratedVoltage: '230V AC / 24V DC', voltageGroup: '230VAC', simType: 'motor_1p' },
  { id: 'pc_fan_filter', nameEn: 'Fan Filter', nameAr: 'فلتر هواء لمراوح لوحات التحكم (IP54)', iecCode: 'FL', subCategoryAr: 'مناخ اللوحة', archetype: 'enclosure_panel', currentGroup: 'NA', voltageGroup: 'PNEUMATIC_MECH', simulationStatus: 'catalog_reference' },
  { id: 'pc_panel_ac', nameEn: 'Panel Air Conditioner', nameAr: 'مكيف تبريد خاص بلوحات التحكم المغلقة', iecCode: 'AC', subCategoryAr: 'مناخ اللوحة', archetype: 'enclosure_panel', ratedVoltage: '230V / 400V AC', voltageGroup: '230VAC', simType: 'motor_1p' },
  { id: 'pc_door_sw', nameEn: 'Panel Door Switch', nameAr: 'مفتاح باب اللوحة لإضاءة اللوحة أو فصل التغذية', iecCode: 'SQ', subCategoryAr: 'ملحقات اللوحة', archetype: 'limit_switch', ratedVoltage: '230V AC', voltageGroup: '230VAC', simType: 'limit_no' },
  { id: 'pc_maint_sock', nameEn: 'Maintenance Socket', nameAr: 'مقبس صيانة DIN داخل اللوحة (Schuko 16A)', iecCode: 'XS', subCategoryAr: 'ملحقات اللوحة', archetype: 'terminal_block', ratedVoltage: '230V AC', voltageGroup: '230VAC', ratedCurrent: '16A', simulationStatus: 'catalog_reference' },
  { id: 'pc_light_sw', nameEn: 'Panel Light Switch', nameAr: 'مفتاح إضاءة داخلية للوحة التحكم', iecCode: 'SL', subCategoryAr: 'ملحقات اللوحة', archetype: 'selector', ratedVoltage: '230V AC', voltageGroup: '230VAC', simType: 'selector_2p' },
  { id: 'pc_earth_sw', nameEn: 'Earthing Switch', nameAr: 'سكينة تأريض أمان للصيانة (Earthing Switch)', iecCode: 'QE', subCategoryAr: 'مفاتيح قدرة', archetype: 'din_breaker', voltageGroup: 'MV_HV', currentGroup: 'HEAVY', simType: 'mcb_3p' },
  { id: 'pc_busbar', nameEn: 'Busbar', nameAr: 'قضيب توزيع نحاسي رئيسي (Copper Busbar)', iecCode: 'W', subCategoryAr: 'توزيع القدرة', archetype: 'din_rail_duct', accentColor: '#d97706', currentGroup: 'HEAVY', ratedCurrent: '125A – 4000A', simulationStatus: 'catalog_reference' },
  { id: 'pc_earth_bar', nameEn: 'Earth Bar', nameAr: 'قضيب تجميع التأريض النحاسي (PE Bar)', iecCode: 'PE', subCategoryAr: 'توزيع القدرة', archetype: 'din_rail_duct', accentColor: '#22c55e', currentGroup: 'POWER', simulationStatus: 'catalog_reference' },
  { id: 'pc_neutral_bar', nameEn: 'Neutral Bar', nameAr: 'قضيب تجميع النيوترال المعزول (N Bar)', iecCode: 'N', subCategoryAr: 'توزيع القدرة', archetype: 'din_rail_duct', accentColor: '#38bdf8', currentGroup: 'POWER', simulationStatus: 'catalog_reference' },
  { id: 'pc_bus_insul', nameEn: 'Busbar Insulators', nameAr: 'عوازل تثبيت الباسبارات (SM Insulators)', iecCode: 'INS', subCategoryAr: 'توزيع القدرة', archetype: 'terminal_block', currentGroup: 'NA', voltageGroup: 'PNEUMATIC_MECH', simulationStatus: 'catalog_reference' },
  { id: 'pc_flex_bus', nameEn: 'Flexible Busbar', nameAr: 'باسبار نحاسي مرن معزول (Flexible Copper Busbar)', iecCode: 'W', subCategoryAr: 'توزيع القدرة', archetype: 'din_rail_duct', accentColor: '#d97706', currentGroup: 'HEAVY', simulationStatus: 'catalog_reference' },
  { id: 'pc_ats', nameEn: 'Automatic Transfer Switch ATS', nameAr: 'مفتاح تحويل تلقائي بين المصدرين (ATS)', iecCode: 'QA', subCategoryAr: 'تحويل المصادر', archetype: 'din_breaker', poles: 4, currentGroup: 'HEAVY', ratedCurrent: '63A – 3200A', simType: 'mcb_3p' },
  { id: 'pc_manual_co', nameEn: 'Manual Changeover Switch', nameAr: 'مفتاح قلاب يدوي 1-0-2 (Changeover Switch)', iecCode: 'QS', subCategoryAr: 'تحويل المصادر', archetype: 'selector', poles: 4, currentGroup: 'POWER', simType: 'selector_3p' },
];

// ============================================================================
// 18. CONTROL PANEL COMPONENTS (cross-linked with DIN Rail, Wiring Duct, Fuse Holder, Humidity Sensor)
// ============================================================================
const PANEL_TPL: CategoryTemplate = {
  category: 'control_panel',
  defaultArchetype: 'enclosure_panel',
  defaultAccent: '#64748b',
  defaultBody: '#334155',
  defaultDinMountable: false,
  defaultVoltage: 'ميكانيكي / عزل حتى 1000V',
  defaultVoltageGroup: 'PNEUMATIC_MECH',
  defaultCurrent: 'غير تياري / حسب التوزيع',
  defaultCurrentGroup: 'NA',
  defaultFrequency: 'N/A',
  defaultTerminals: [
    { id: 'PE', label: 'PE', roleAr: 'برغي تأريض الهيكل والباب', kind: 'earth' },
  ],
  defaultManufacturers: [
    { brand: 'Rittal', series: 'AX / VX25', model: 'AX 1060.000 (600x600x210)', voltageOptions: ['IP66 / IK10'], currentOptions: ['N/A'] },
    { brand: 'Schneider Electric', series: 'Spacial CRN / SF', model: 'NSYCRN66200P', voltageOptions: ['IP66 / IK10'], currentOptions: ['N/A'] },
    { brand: 'ABB', series: 'SR2 / System pro E', model: 'SR2-604020', voltageOptions: ['IP65'], currentOptions: ['N/A'] },
  ],
  cutawayNoteAr: 'يكشف الغطاء المقطعي عن لوح التثبيت الداخلي المجلفن (Mounting Plate)، سكك DIN، ومجاري تنظيم الأسلاك.',
  wiringPatternAr: 'يربط باب اللوحة والهيكل بشريط تأريض نحاسي مرن إلى قضيب PE الرئيسي وفق معيار IEC 61439',
  inspectionTemplateAr: 'فحص سلامة جوان العزل المطاطي للباب (IP Rating)، استمرارية التأريض على الباب، وخلو الفلاتر من الأتربة.',
  faultsTemplateAr: [
    'تلف مطاط العزل مما يسمح بدخول الغبار والرطوبة للوحة',
    'ارتفاع حرارة اللوحة لعدم حساب التشتيت الحراري بشكل صحيح',
    'انقطاع كابل تأريض باب اللوحة مع كثرة الفتح والإغلاق',
  ],
  examplesTemplateAr: [
    'تجميع لوحات MCC لتشغيل المحركات ولوحات PLC والأتمتة الصناعية',
    'لوحات التوزيع الرئيسية MDB والفرعية SMDB في المصانع والمباني',
  ],
  limitsTemplateAr: 'درجات حماية قياسية IP54 / IP55 / IP66 ومقاومة صدمات ميكانيكية IK10.',
};

const PANEL_SEEDS: CompactItemSeed[] = [
  { id: 'cp_enclosure', nameEn: 'Electrical Enclosure', nameAr: 'خزانة / هيكل لوحة تحكم كهربائية معدنية', iecCode: 'CAB', subCategoryAr: 'هياكل اللوحات', simulationStatus: 'catalog_reference' },
  { id: 'cp_door', nameEn: 'Panel Door', nameAr: 'باب لوحة التحكم مع جوان عزل IP65', iecCode: 'DR', subCategoryAr: 'هياكل اللوحات', simulationStatus: 'catalog_reference' },
  { id: 'cp_lock', nameEn: 'Panel Lock', nameAr: 'قفل لوحة تحكم صناعي (مفتاح مثلث/أسطواني)', iecCode: 'LK', subCategoryAr: 'إكسسوارات ميكانيكية', simulationStatus: 'catalog_reference' },
  { id: 'cp_hinges', nameEn: 'Panel Hinges', nameAr: 'مفصلات باب لوحة تحكم مقوّاة 180°', iecCode: 'HG', subCategoryAr: 'إكسسوارات ميكانيكية', simulationStatus: 'catalog_reference' },
  { id: 'cp_mount_plate', nameEn: 'Mounting Plate', nameAr: 'صفيحة تثبيت داخلية مجلفنة (Backplate)', iecCode: 'MP', subCategoryAr: 'التثبيت الداخلي', simulationStatus: 'catalog_reference' },
  { id: 'cp_brk_mount', nameEn: 'Breaker Mounting Accessory', nameAr: 'قاعدة وطقم تثبيت قواطع MCCB باللوحة', iecCode: 'BM', subCategoryAr: 'التثبيت الداخلي', archetype: 'din_rail_duct', simulationStatus: 'catalog_reference' },
  { id: 'cp_dist_block', nameEn: 'Distribution Block', nameAr: 'كتلة توزيع قدرة رباعية الأقطاب (125A–400A)', iecCode: 'XD', subCategoryAr: 'توزيع القدرة', archetype: 'terminal_block', voltageGroup: '400VAC', currentGroup: 'HEAVY', ratedCurrent: '125A – 400A', simulationStatus: 'catalog_reference' },
  { id: 'cp_bus_support', nameEn: 'Busbar Support', nameAr: 'حامل تثبيت باسبارات ثلاثي الطور معزول', iecCode: 'BS', subCategoryAr: 'توزيع القدرة', archetype: 'din_rail_duct', simulationStatus: 'catalog_reference' },
  { id: 'cp_vent_fan', nameEn: 'Ventilation Fan', nameAr: 'مروحة تهوية للوحة مع شبكة حماية', iecCode: 'EV', subCategoryAr: 'التهوية والمناخ', archetype: 'industrial_load', voltageGroup: '230VAC', currentGroup: 'SIGNAL', simType: 'motor_1p' },
  { id: 'cp_vent_filter', nameEn: 'Ventilation Filter', nameAr: 'شبكة وفلتر مخرج هواء للوحة (Outlet Filter)', iecCode: 'VF', subCategoryAr: 'التهوية والمناخ', simulationStatus: 'catalog_reference' },
  { id: 'cp_anti_cond', nameEn: 'Anti-Condensation Heater', nameAr: 'سخان منع التكاثف والرطوبة باللوحات', iecCode: 'EH', subCategoryAr: 'التهوية والمناخ', archetype: 'industrial_load', voltageGroup: '230VAC', currentGroup: 'CONTROL', simType: 'motor_1p' },
  { id: 'cp_temp_ctrl', nameEn: 'Panel Temperature Controller', nameAr: 'منظم حرارة ورطوبة مزدوج للوحات (Hygrotherm)', iecCode: 'ST', subCategoryAr: 'التهوية والمناخ', archetype: 'timer_digital', voltageGroup: '230VAC', simType: 'thermostat' },
  { id: 'cp_door_limit', nameEn: 'Door Limit Switch', nameAr: 'مفتاح نهاية شوط لفتح باب اللوحة', iecCode: 'SQ', subCategoryAr: 'أمان اللوحة', archetype: 'limit_switch', voltageGroup: '230VAC', simType: 'limit_nc' },
  { id: 'cp_earth_strip', nameEn: 'Earthing Strip', nameAr: 'شريط تأريض نحاسي مضفّر للباب والهيكل', iecCode: 'PE', subCategoryAr: 'التأريض', archetype: 'din_rail_duct', accentColor: '#22c55e', simulationStatus: 'catalog_reference' },
  { id: 'cp_neutral_strip', nameEn: 'Neutral Strip', nameAr: 'مسطرة تجميع النيوترال النحاسية', iecCode: 'N', subCategoryAr: 'التوزيع', archetype: 'din_rail_duct', accentColor: '#38bdf8', simulationStatus: 'catalog_reference' },
  { id: 'cp_cable_mgmt', nameEn: 'Cable Management System', nameAr: 'نظام تنظيم وإدخال الكابلات للوحة (Entry System)', iecCode: 'CM', subCategoryAr: 'تنظيم الكابلات', archetype: 'din_rail_duct', simulationStatus: 'catalog_reference' },
];

// ============================================================================
// 19. INDUSTRIAL COMMUNICATION
// ============================================================================
const COMM_TPL: CategoryTemplate = {
  category: 'industrial_comm',
  defaultArchetype: 'comm_switch',
  defaultAccent: '#0284c7',
  defaultBody: '#0f172a',
  defaultDinMountable: true,
  defaultVoltage: '24V DC (مدى واسع 12–48V DC)',
  defaultVoltageGroup: '24VDC',
  defaultCurrent: '0.1A – 1.0A',
  defaultCurrentGroup: 'SIGNAL',
  defaultFrequency: 'DC / سرعة 100Mbps – 1Gbps',
  defaultTerminals: [
    { id: 'V+', label: '+24V', roleAr: 'تغذية رئيسية/احتياطية', kind: 'power' },
    { id: 'V-', label: '0V', roleAr: 'مرجع التغذية', kind: 'power' },
    { id: 'P1', label: 'RJ45 / D+', roleAr: 'منفذ الشبكة 1', kind: 'comm' },
    { id: 'P2', label: 'RJ45 / D-', roleAr: 'منفذ الشبكة 2', kind: 'comm' },
  ],
  defaultManufacturers: [
    { brand: 'Moxa', series: 'EDS-208A / NPort / MGate', model: 'EDS-208A-MM-SC', voltageOptions: ['24V DC Redundant'], currentOptions: ['0.25A'] },
    { brand: 'Siemens', series: 'SCALANCE XB/XC', model: 'SCALANCE XB008', voltageOptions: ['24V DC', '24V AC'], currentOptions: ['0.15A'] },
    { brand: 'Hirschmann / Belden', series: 'SPIDER / BOBCAT', model: 'SPIDER-SL-20-08T1999999SY9', voltageOptions: ['12/24V DC'], currentOptions: ['0.2A'] },
  ],
  cutawayNoteAr: 'يكشف الغطاء الداخلي عن شريحة معالج التحويل (Switch ASIC)، محولات العزل المغناطيسي لمنافذ RJ45، وحماية ESD.',
  wiringPatternAr: 'يوصل بتغذية 24V DC مزدوجة (Redundant) مع تأريض الشيلد وكابلات CAT6/RS485 محمية بعيداً عن كابلات القوى',
  inspectionTemplateAr: 'مراجعة مؤشرات LED للرابط والنشاط (Link/Act)، اختبار Ping عبر الشبكة، وفحص مقاومة الإنهاء 120Ω في شبكات RS485/Profibus.',
  faultsTemplateAr: [
    'فقدان الاتصال بسبب تداخل كهرومغناطيسي من كابلات VFD المجاورة',
    'تعارض عناوين IP أو خطأ في مقاومة الإنهاء (Termination Resistor)',
    'تلف منفذ RS485 بسبب فرق جهد أرضي بدون عازل ضوئي',
  ],
  examplesTemplateAr: [
    'ربط عدة وحدات PLC وشاشات HMI ومغيرات سرعة VFD على شبكة Profinet أو Modbus TCP',
    'توصيل المحطات البعيدة عبر الألياف الضوئية أو راوتر 4G/5G الصناعي',
  ],
  limitsTemplateAr: 'حرارة التشغيل -40°C إلى +75°C في الموديلات الصناعية، عزل 1.5kV لمنافذ الإيثرنت.',
};

const COMM_SEEDS: CompactItemSeed[] = [
  { id: 'cm_eth_mod', nameEn: 'Ethernet Module', nameAr: 'وحدة اتصال إيثرنت صناعي للـ PLC', iecCode: 'CP', subCategoryAr: 'شبكات إيثرنت', simType: 'plc_unit' },
  { id: 'cm_eth_sw', nameEn: 'Ethernet Switch', nameAr: 'مبدل شبكة إيثرنت صناعي 8 منافذ', iecCode: 'SW', subCategoryAr: 'شبكات إيثرنت', simulationStatus: 'behavioral_model' },
  { id: 'cm_managed_sw', nameEn: 'Managed Ethernet Switch', nameAr: 'مبدل إيثرنت صناعي مُدار (VLAN/RSTP/MRP)', iecCode: 'SW', subCategoryAr: 'شبكات إيثرنت', simulationStatus: 'behavioral_model' },
  { id: 'cm_unmanaged_sw', nameEn: 'Unmanaged Ethernet Switch', nameAr: 'مبدل إيثرنت صناعي غير مُدار (Plug & Play)', iecCode: 'SW', subCategoryAr: 'شبكات إيثرنت', simulationStatus: 'behavioral_model' },
  { id: 'cm_fiber_conv', nameEn: 'Fiber Optic Converter', nameAr: 'محول ألياف ضوئية صناعي (Single/Multi Mode)', iecCode: 'FO', subCategoryAr: 'الألياف الضوئية', simulationStatus: 'behavioral_model' },
  { id: 'cm_fiber_mod', nameEn: 'Fiber Optic Module', nameAr: 'وحدة SFP للألياف الضوئية الصناعية', iecCode: 'SFP', subCategoryAr: 'الألياف الضوئية', simulationStatus: 'catalog_reference' },
  { id: 'cm_media_conv', nameEn: 'Media Converter', nameAr: 'محول وسائط نحاس إلى ألياف ضوئية (Media Converter)', iecCode: 'MC', subCategoryAr: 'الألياف الضوئية', simulationStatus: 'behavioral_model' },
  { id: 'cm_rs232', nameEn: 'RS232 Interface', nameAr: 'واجهة اتصال تسلسلي RS232 معزولة', iecCode: 'IF', subCategoryAr: 'اتصال تسلسلي', simulationStatus: 'behavioral_model' },
  { id: 'cm_rs485', nameEn: 'RS485 Interface', nameAr: 'واجهة اتصال تسلسلي تفاضلي RS485 لمسافة 1200م', iecCode: 'IF', subCategoryAr: 'اتصال تسلسلي', simulationStatus: 'behavioral_model' },
  { id: 'cm_modbus_rtu', nameEn: 'Modbus RTU Module', nameAr: 'وحدة بروتوكول Modbus RTU عبر RS485', iecCode: 'MB', subCategoryAr: 'بروتوكولات صناعية', simType: 'plc_unit' },
  { id: 'cm_modbus_tcp', nameEn: 'Modbus TCP Module', nameAr: 'وحدة بروتوكول Modbus TCP/IP عبر إيثرنت', iecCode: 'MB', subCategoryAr: 'بروتوكولات صناعية', simType: 'plc_unit' },
  { id: 'cm_profibus_dp', nameEn: 'Profibus DP Module', nameAr: 'وحدة شبكة Profibus DP (موصل DB9 أرجواني)', iecCode: 'PB', subCategoryAr: 'بروتوكولات صناعية', accentColor: '#9333ea', simType: 'plc_unit' },
  { id: 'cm_profinet', nameEn: 'Profinet Module', nameAr: 'وحدة شبكة Profinet IO بالزمن الحقيقي', iecCode: 'PN', subCategoryAr: 'بروتوكولات صناعية', accentColor: '#22c55e', simType: 'plc_unit' },
  { id: 'cm_canbus', nameEn: 'CAN Bus Module', nameAr: 'وحدة شبكة CAN Bus الصناعية', iecCode: 'CAN', subCategoryAr: 'بروتوكولات صناعية', simulationStatus: 'behavioral_model' },
  { id: 'cm_canopen', nameEn: 'CANopen Module', nameAr: 'وحدة بروتوكول CANopen للتحكم بالحركة', iecCode: 'CO', subCategoryAr: 'بروتوكولات صناعية', simulationStatus: 'behavioral_model' },
  { id: 'cm_devicenet', nameEn: 'DeviceNet Module', nameAr: 'وحدة شبكة DeviceNet الصناعية', iecCode: 'DN', subCategoryAr: 'بروتوكولات صناعية', simulationStatus: 'behavioral_model' },
  { id: 'cm_ethernet_ip', nameEn: 'EtherNet/IP Module', nameAr: 'وحدة بروتوكول EtherNet/IP (CIP)', iecCode: 'EIP', subCategoryAr: 'بروتوكولات صناعية', simulationStatus: 'behavioral_model' },
  { id: 'cm_ethercat', nameEn: 'EtherCAT Module', nameAr: 'وحدة شبكة EtherCAT فائقة السرعة للسيرفو', iecCode: 'EC', subCategoryAr: 'بروتوكولات صناعية', simulationStatus: 'behavioral_model' },
  { id: 'cm_opc_server', nameEn: 'OPC Server', nameAr: 'خادم OPC UA / DA للربط مع SCADA والـ MES', iecCode: 'OPC', subCategoryAr: 'الربط البرمجي', archetype: 'hmi_screen', simulationStatus: 'catalog_reference' },
  { id: 'cm_wireless_gw', nameEn: 'Wireless Industrial Gateway', nameAr: 'بوابة اتصالات لاسلكية صناعية (LoRa/WirelessHART)', iecCode: 'WG', subCategoryAr: 'اتصالات لاسلكية', simulationStatus: 'behavioral_model' },
  { id: 'cm_wifi_ap', nameEn: 'Wi-Fi Industrial Access Point', nameAr: 'نقطة وصول Wi-Fi صناعية DIN ضد الاهتزاز', iecCode: 'AP', subCategoryAr: 'اتصالات لاسلكية', simulationStatus: 'behavioral_model' },
  { id: 'cm_gsm_router', nameEn: 'GSM/4G/5G Industrial Router', nameAr: 'راوتر خلوي صناعي 4G/5G مع VPN للوصول عن بعد', iecCode: 'RT', subCategoryAr: 'اتصالات لاسلكية', simulationStatus: 'behavioral_model' },
  { id: 'cm_remote_mon', nameEn: 'Remote Monitoring Unit', nameAr: 'وحدة مراقبة وإنذار عن بعد عبر SMS/Cloud', iecCode: 'RMU', subCategoryAr: 'المراقبة عن بعد', simulationStatus: 'behavioral_model' },
  { id: 'cm_daq', nameEn: 'Data Acquisition Module', nameAr: 'وحدة تجميع بيانات صناعية (DAQ Module)', iecCode: 'DAQ', subCategoryAr: 'تجميع البيانات', simType: 'plc_unit' },
  { id: 'cm_proto_gw', nameEn: 'Protocol Gateway', nameAr: 'بوابة ترجمة بروتوكولات متعددة (Modbus/Profinet/BACnet)', iecCode: 'GW', subCategoryAr: 'بوابات الاتصال', simulationStatus: 'behavioral_model' },
];

// ============================================================================
// 20. ELECTRICAL LOADS (cross-linked with Three Phase Motor, Single Phase Motor, Solenoid Valve)
// ============================================================================
const LOADS_TPL: CategoryTemplate = {
  category: 'electrical_loads',
  defaultArchetype: 'industrial_load',
  defaultAccent: '#2563eb',
  defaultBody: '#1e293b',
  defaultDinMountable: false,
  defaultVoltage: '230V AC 1~ / 400V AC 3~',
  defaultVoltageGroup: '400VAC',
  defaultCurrent: '2A – 400A (حسب القدرة الفعلية)',
  defaultCurrentGroup: 'POWER',
  defaultFrequency: '50 / 60 Hz',
  defaultTerminals: [
    { id: 'U', label: 'U / L1', roleAr: 'مدخل قدرة أول', kind: 'power' },
    { id: 'V', label: 'V / L2', roleAr: 'مدخل قدرة ثاني', kind: 'power' },
    { id: 'W', label: 'W / L3', roleAr: 'مدخل قدرة ثالث', kind: 'power' },
    { id: 'PE', label: 'PE', roleAr: 'تأريض وقائي', kind: 'earth' },
  ],
  defaultManufacturers: [
    { brand: 'Grundfos', series: 'CR / SP / NB', model: 'CR 15-4 A-F-A-E-HQQE', voltageOptions: ['400V AC 3~'], currentOptions: ['8.2A', '14.5A'] },
    { brand: 'Wilo / Pedrollo', series: 'CronoLine / 4SR', model: '4SR6/17-PD', voltageOptions: ['230V AC', '400V AC'], currentOptions: ['6A', '12A'] },
    { brand: 'Atlas Copco / Carrier', series: 'GA / AquaSnap', model: 'GA 15 VSD+', voltageOptions: ['400V AC 3~'], currentOptions: ['28A', '65A'] },
  ],
  cutawayNoteAr: 'يكشف الغطاء الداخلي عن وحدة المحرك أو عناصر التسخين ومجاري التبريد والتوصيل الطرفي للحمل الصناعي.',
  wiringPatternAr: 'يغذى الحمل من قاطع حماية ومشغل مناسب (كونتاكتور/VFD/Soft Starter) مع حماية حرارية أو حماية جفاف للمضخات',
  inspectionTemplateAr: 'قياس تيار التشغيل الفعلي بالكلامب ميتر ومقارنته بلوحة البيانات، فحص اتجاه الدوران، ومقاومة العزل.',
  faultsTemplateAr: [
    'زيادة التيار المسحوب بسبب انسداد ميكانيكي أو احتكاك',
    'العمل الجاف في المضخات (Dry Running) مما يتلف الختم الميكانيكي',
    'انخفاض كفاءة التسخين أو التبريد بسبب تلف أحد السخانات أو الفازات',
  ],
  examplesTemplateAr: [
    'محطات رفع المياه، أنظمة التكييف المركزي HVAC، وخطوط الإنتاج والنقل',
    'توليد القدرة الاحتياطية وتوزيع الطاقة في المنشآت الصناعية',
  ],
  limitsTemplateAr: 'يجب ضبط تيار الحماية الحرارية (Overload) على التيار المقنن للحمل بالضبط وعدم تجاوز معامل الخدمة.',
};

const LOADS_SEEDS: CompactItemSeed[] = [
  { id: 'ld_water_pump', nameEn: 'Water Pump', nameAr: 'مضخة مياه طرد مركزي صناعية', iecCode: 'M', subCategoryAr: 'مضخات', simType: 'motor_3p' },
  { id: 'ld_sub_pump', nameEn: 'Submersible Pump', nameAr: 'مضخة غاطسة للآبار والصرف (Submersible)', iecCode: 'M', subCategoryAr: 'مضخات', simType: 'motor_3p' },
  { id: 'ld_fan', nameEn: 'Fan', nameAr: 'مروحة صناعية لشفط الغازات أو التبريد', iecCode: 'M', subCategoryAr: 'تهوية وتكييف', simType: 'motor_3p' },
  { id: 'ld_blower', nameEn: 'Blower', nameAr: 'نافخ هواء عالي الضغط (Air Blower)', iecCode: 'M', subCategoryAr: 'تهوية وتكييف', simType: 'motor_3p' },
  { id: 'ld_compressor', nameEn: 'Compressor (Industrial Load)', nameAr: 'وحدة ضاغط هواء أو غاز تبريد صناعية', iecCode: 'M', subCategoryAr: 'ضواغط', simType: 'motor_3p_6' },
  { id: 'ld_heater', nameEn: 'Heater', nameAr: 'سخان كهربائي أنبوبي ثلاثي الطور', iecCode: 'E', subCategoryAr: 'أحمال حرارية', simType: 'motor_3p' },
  { id: 'ld_furnace', nameEn: 'Electric Furnace', nameAr: 'فرن كهربائي صناعي عالي القدرة', iecCode: 'E', subCategoryAr: 'أحمال حرارية', currentGroup: 'HEAVY', ratedCurrent: '40A – 600A', simType: 'motor_3p' },
  { id: 'ld_ctrl_valve', nameEn: 'Control Valve', nameAr: 'صمام تحكم نسبي آلي (4–20mA Control Valve)', iecCode: 'YV', subCategoryAr: 'صمامات ومشغلات', archetype: 'solenoid_valve', voltageGroup: '24VDC', currentGroup: 'CONTROL', simType: 'solenoid' },
  { id: 'ld_damper', nameEn: 'Motorized Damper', nameAr: 'بوابة هواء بمحرك كهربائي (Motorized Damper)', iecCode: 'MA', subCategoryAr: 'تهوية وتكييف', archetype: 'solenoid_valve', voltageGroup: '24VDC', currentGroup: 'CONTROL', simType: 'solenoid' },
  { id: 'ld_hoist', nameEn: 'Electric Hoist', nameAr: 'ونش / رافعة كهربائية ثنائية الاتجاه بفرامل', iecCode: 'M', subCategoryAr: 'مناولة ورفع', archetype: 'motor_3ph', simType: 'motor_3p' },
  { id: 'ld_conveyor', nameEn: 'Conveyor Belt', nameAr: 'سير ناقل صناعي لخطوط الإنتاج', iecCode: 'M', subCategoryAr: 'مناولة ورفع', simType: 'motor_3p' },
  { id: 'ld_cooling_unit', nameEn: 'Cooling Unit', nameAr: 'وحدة تبريد مياه صناعية (Chiller / Cooling Unit)', iecCode: 'E', subCategoryAr: 'تهوية وتكييف', currentGroup: 'HEAVY', simType: 'motor_3p' },
  { id: 'ld_hvac', nameEn: 'HVAC Unit', nameAr: 'وحدة مناولة هواء وتكييف مركزي (AHU / HVAC)', iecCode: 'E', subCategoryAr: 'تهوية وتكييف', currentGroup: 'HEAVY', simType: 'motor_3p' },
  { id: 'ld_lighting', nameEn: 'Lighting System', nameAr: 'منظومة إنارة صناعية LED عالية الكفاءة', iecCode: 'EL', subCategoryAr: 'الإنارة', archetype: 'pilot_lamp', ratedVoltage: '230V AC', voltageGroup: '230VAC', currentGroup: 'CONTROL', simType: 'lamp' },
  { id: 'ld_power_xfmr', nameEn: 'Power Transformer', nameAr: 'محول قدرة رئيسي (11kV/0.4kV)', iecCode: 'T', subCategoryAr: 'محولات قدرة', archetype: 'transformer', voltageGroup: 'MV_HV', currentGroup: 'HEAVY', ratedVoltage: '11kV / 33kV → 400V AC', simulationStatus: 'catalog_reference' },
  { id: 'ld_generator', nameEn: 'Generator', nameAr: 'مولد كهربائي ديزل/تزامني احتياطي (AC Generator)', iecCode: 'G', subCategoryAr: 'توليد الطاقة', archetype: 'motor_3ph', accentColor: '#eab308', currentGroup: 'HEAVY', ratedVoltage: '400V AC 3~ 50/60Hz', simulationStatus: 'behavioral_model' },
  { id: 'ld_batt_bank', nameEn: 'Battery Bank', nameAr: 'بنك بطاريات تخزين الطاقة للـ UPS والطوارئ', iecCode: 'GB', subCategoryAr: 'تخزين الطاقة', archetype: 'power_supply', ratedVoltage: '24V / 48V / 110V / 220V DC', voltageGroup: '24VDC', currentGroup: 'HEAVY', simType: 'source_24v' },
];

export const LIBRARY_PART_3: LibraryComponentRecord[] = [
  ...ELECTROMECH_SEEDS.map((s) => hydrateRecord(s, ELECTROMECH_TPL)),
  ...PNEUMATIC_SEEDS.map((s) => hydrateRecord(s, PNEUMATIC_TPL)),
  ...PASSIVE_CTRL_SEEDS.map((s) => hydrateRecord(s, PASSIVE_CTRL_TPL)),
  ...PANEL_SEEDS.map((s) => hydrateRecord(s, PANEL_TPL)),
  ...COMM_SEEDS.map((s) => hydrateRecord(s, COMM_TPL)),
  ...LOADS_SEEDS.map((s) => hydrateRecord(s, LOADS_TPL)),
];
