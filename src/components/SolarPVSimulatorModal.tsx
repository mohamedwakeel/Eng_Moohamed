import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BatteryCharging,
  Bell,
  Cable,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Eye,
  EyeOff,
  Folder,
  Globe,
  Grid3X3,
  Hand,
  Info,
  LayoutGrid,
  Maximize2,
  Minus,
  Moon,
  MousePointer2,
  MoveDiagonal2,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Search,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Square,
  Sun,
  Trash2,
  TrendingUp,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  runSolarSimulation,
  SOLAR_BATTERIES,
  SOLAR_INVERTERS,
  SOLAR_PANELS,
} from '../data/solarCatalog';
import {
  evaluateSolarWorkbench,
  getRotatedTerminalOffset,
  getSolarCompSize,
  getSolarCompTerminals,
  getTerminalWorldCoords,
  SOLAR_COMP_DIMENSIONS,
  SolarCompKind,
  SolarWorkbenchComp,
  SolarWorkbenchWire,
} from '../sim/solarWorkbenchEngine';
import { AppLanguage } from '../sim/types';
import { soundEngine } from '../simulation/soundEngine';
import { SolarHardwareSvg } from './SolarHardwareSvg';

export interface SolarPVSimulatorModalProps {
  open: boolean;
  initialLang?: AppLanguage;
  onClose: () => void;
  onExportSummary?: (summaryAr: string, summaryEn: string) => void;
}

interface StarterTemplate {
  id: string;
  nameAr: string;
  nameEn: string;
  descAr: string;
  descEn: string;
  comps: SolarWorkbenchComp[];
  wires: SolarWorkbenchWire[];
}

const STARTER_TEMPLATES: StarterTemplate[] = [
  {
    id: 'hybrid_lifepo4_lamp',
    nameAr: 'منظومة هجينة كاملة + LiFePO4 + BMS',
    nameEn: 'Full Hybrid System + LiFePO4 + BMS',
    descAr: 'ألواح جينكو 585W + إنفرتر Deye 8kW + بطارية LiFePO4 51.2V + اتصال CAN + لمبة',
    descEn: 'Jinko 585W + Deye 8kW Hybrid + LiFePO4 51.2V + CAN BMS + AC Lamp',
    comps: [
      {
        id: 'pv_1',
        kind: 'pv_panel',
        x: 410,
        y: 60,
        label: 'PV Array 1',
        panelModelId: 'jinko_tiger_neo_585',
        seriesCount: 8,
        parallelCount: 1,
        irradianceWm2: 920,
      },
      {
        id: 'inv_1',
        kind: 'solar_inverter',
        x: 230,
        y: 280,
        label: 'Deye Hybrid 8kW',
        inverterModelId: 'deye_sun_8k_sg01lp1',
        bmsProtocol: 'CAN',
      },
      {
        id: 'bat_1',
        kind: 'lifepo4_battery',
        x: 90,
        y: 555,
        label: 'LiFePO4 51.2V',
        batteryModelId: 'deye_rw_m61',
        bmsProtocol: 'CAN',
        socPct: 79,
      },
      {
        id: 'lamp_1',
        kind: 'ac_lamp',
        x: 455,
        y: 560,
        label: 'AC Lamp',
        loadKw: 0.12,
      },
    ],
    wires: [
      {
        id: 'w_pv_p',
        fromCompId: 'pv_1',
        fromTermId: 'pv_pos',
        toCompId: 'inv_1',
        toTermId: 'pv_pos',
        color: '#f97316',
        gaugeMm2: 4,
        lengthM: 12,
        material: 'Cu',
      },
      {
        id: 'w_pv_n',
        fromCompId: 'pv_1',
        fromTermId: 'pv_neg',
        toCompId: 'inv_1',
        toTermId: 'pv_neg',
        color: '#3b82f6',
        gaugeMm2: 4,
        lengthM: 12,
        material: 'Cu',
      },
      {
        id: 'w_bat_p',
        fromCompId: 'inv_1',
        fromTermId: 'bat_pos',
        toCompId: 'bat_1',
        toTermId: 'bat_pos',
        color: '#ef4444',
        gaugeMm2: 25,
        lengthM: 2,
        material: 'Cu',
      },
      {
        id: 'w_bat_n',
        fromCompId: 'inv_1',
        fromTermId: 'bat_neg',
        toCompId: 'bat_1',
        toTermId: 'bat_neg',
        color: '#3b82f6',
        gaugeMm2: 25,
        lengthM: 2,
        material: 'Cu',
      },
      {
        id: 'w_bms',
        fromCompId: 'inv_1',
        fromTermId: 'bms',
        toCompId: 'bat_1',
        toTermId: 'can',
        color: '#06b6d4',
        gaugeMm2: 'auto',
        lengthM: 2,
        material: 'Cu',
      },
      {
        id: 'w_ld_l',
        fromCompId: 'inv_1',
        fromTermId: 'load_l',
        toCompId: 'lamp_1',
        toTermId: 'l',
        color: '#10b981',
        gaugeMm2: 2.5,
        lengthM: 8,
        material: 'Cu',
      },
      {
        id: 'w_ld_n',
        fromCompId: 'inv_1',
        fromTermId: 'load_n',
        toCompId: 'lamp_1',
        toTermId: 'n',
        color: '#3b82f6',
        gaugeMm2: 2.5,
        lengthM: 8,
        material: 'Cu',
      },
    ],
  },
  {
    id: 'protected_commercial_3p',
    nameAr: 'منظومة محمية بقواطع DC/AC + عداد ذكي',
    nameEn: 'Protected Commercial PV + Breakers & Meter',
    descAr: 'ألواح LONGi 610W + قاطع DC + مانع صواعق SPD + إنفرتر Huawei + عداد + حمل منزلي',
    descEn: 'LONGi 610W + DC MCB + SPD + Huawei Inverter + Smart Meter + Home Load',
    comps: [
      {
        id: 'pv_c1',
        kind: 'pv_panel',
        x: 110,
        y: 60,
        label: 'LONGi 610W',
        panelModelId: 'longi_himo7_610',
        seriesCount: 12,
        parallelCount: 1,
        irradianceWm2: 950,
      },
      {
        id: 'dcmcb_c1',
        kind: 'dc_mcb',
        x: 130,
        y: 265,
        label: 'DC MCB 32A',
        breakerClosed: true,
        ratedAmps: 32,
      },
      {
        id: 'inv_c1',
        kind: 'solar_inverter',
        x: 270,
        y: 250,
        label: 'Huawei 10kW',
        inverterModelId: 'huawei_sun2000_10ktl',
        bmsProtocol: 'RS485',
      },
      {
        id: 'acmcb_c1',
        kind: 'ac_mcb',
        x: 345,
        y: 520,
        label: 'AC MCB 40A',
        breakerClosed: true,
        ratedAmps: 40,
      },
      {
        id: 'home_c1',
        kind: 'ac_home_load',
        x: 475,
        y: 525,
        label: 'Home Load',
        loadKw: 4.5,
      },
    ],
    wires: [
      {
        id: 'wc1',
        fromCompId: 'pv_c1',
        fromTermId: 'pv_pos',
        toCompId: 'dcmcb_c1',
        toTermId: 'in_1',
        color: '#f97316',
        gaugeMm2: 6,
        lengthM: 15,
        material: 'Cu',
      },
      {
        id: 'wc2',
        fromCompId: 'pv_c1',
        fromTermId: 'pv_neg',
        toCompId: 'dcmcb_c1',
        toTermId: 'in_2',
        color: '#3b82f6',
        gaugeMm2: 6,
        lengthM: 15,
        material: 'Cu',
      },
      {
        id: 'wc3',
        fromCompId: 'dcmcb_c1',
        fromTermId: 'out_1',
        toCompId: 'inv_c1',
        toTermId: 'pv_pos',
        color: '#f97316',
        gaugeMm2: 6,
        lengthM: 3,
        material: 'Cu',
      },
      {
        id: 'wc4',
        fromCompId: 'dcmcb_c1',
        fromTermId: 'out_2',
        toCompId: 'inv_c1',
        toTermId: 'pv_neg',
        color: '#3b82f6',
        gaugeMm2: 6,
        lengthM: 3,
        material: 'Cu',
      },
      {
        id: 'wc5',
        fromCompId: 'inv_c1',
        fromTermId: 'load_l',
        toCompId: 'acmcb_c1',
        toTermId: 'in_1',
        color: '#10b981',
        gaugeMm2: 6,
        lengthM: 4,
        material: 'Cu',
      },
      {
        id: 'wc6',
        fromCompId: 'inv_c1',
        fromTermId: 'load_n',
        toCompId: 'acmcb_c1',
        toTermId: 'in_2',
        color: '#3b82f6',
        gaugeMm2: 6,
        lengthM: 4,
        material: 'Cu',
      },
      {
        id: 'wc7',
        fromCompId: 'acmcb_c1',
        fromTermId: 'out_1',
        toCompId: 'home_c1',
        toTermId: 'l',
        color: '#10b981',
        gaugeMm2: 6,
        lengthM: 10,
        material: 'Cu',
      },
      {
        id: 'wc8',
        fromCompId: 'acmcb_c1',
        fromTermId: 'out_2',
        toCompId: 'home_c1',
        toTermId: 'n',
        color: '#3b82f6',
        gaugeMm2: 6,
        lengthM: 10,
        material: 'Cu',
      },
    ],
  },
];

interface CatalogPartItem {
  id: string;
  kind: SolarCompKind;
  nameAr: string;
  nameEn: string;
  category: 'generation' | 'inverters' | 'storage' | 'protection' | 'loads';
  descAr: string;
  descEn: string;
  panelModelId?: string;
  inverterModelId?: string;
  batteryModelId?: string;
  presetLabel?: string;
}

const BASE_PARTS_CATALOG: CatalogPartItem[] = [
  {
    id: 'distribution_box',
    kind: 'distribution_box',
    nameAr: 'صندوق توزيع DIN / لوحة تجميع',
    nameEn: 'DIN Distribution Box Enclosure',
    category: 'protection',
    descAr: 'صندوق توزيع مع 3 قضبان DIN وباسبار أرضي علوي وسفلي وPE',
    descEn: '3-rail DIN distribution enclosure with N/PE terminal bars',
  },
  {
    id: 'dc_combiner',
    kind: 'dc_combiner',
    nameAr: 'صندوق تجميع DC (PV Combiner)',
    nameEn: 'PV Combiner Box (DC 1000V)',
    category: 'generation',
    descAr: 'تجميع سلسلتين شمسيتين PV1/PV2 مع قاطع رئيسي ومخرج موحد',
    descEn: '2-string PV combiner box with DC 1000V breaker & cable glands',
  },
  {
    id: 'dc_fuse',
    kind: 'dc_fuse',
    nameAr: 'حامل فيوز DC للسلسلة gPV',
    nameEn: 'DC String Fuse Holder (gPV 10x38)',
    category: 'protection',
    descAr: 'حامل فيوز سلسلة 10x38 بجهد 1000V DC وتيار 30A',
    descEn: '1000V DC 30A gPV 10x38 string fuse carrier',
  },
  {
    id: 'dc_mcb',
    kind: 'dc_mcb',
    nameAr: 'قاطع DC ثنائي (+/-)',
    nameEn: 'DC MCB Circuit Breaker (2P 1000V)',
    category: 'protection',
    descAr: 'قاطع حماية ثنائي القطب DC C16 لفصل خطوط الألواح الشمسية',
    descEn: '2-pole DC C16 1000V string isolation breaker',
  },
  {
    id: 'dc_isolator_4p',
    kind: 'dc_isolator_4p',
    nameAr: 'مفتاح فصل DC (4 أقطاب)',
    nameEn: 'DC Rotary Isolator Switch (4P 1200V)',
    category: 'protection',
    descAr: 'مفتاح فصل دوار 4 أقطاب بجهد حتى 1200V DC مع قفل أمان',
    descEn: '4-pole lockable DC rotary isolator switch 32A–63A 1200V',
  },
  {
    id: 'dc_spd',
    kind: 'dc_spd',
    nameAr: 'مانع صواعق DC (Type 2)',
    nameEn: 'DC Surge Protection Device (Type 2)',
    category: 'protection',
    descAr: 'حماية الألواح والإنفرتر من الصواعق بجهد 1000V مع مؤشر حالة وتأريض PE',
    descEn: '2P+PE Type 2 DC 1000V lightning & surge arrester',
  },
  {
    id: 'battery_fuse_classt',
    kind: 'battery_fuse_classt',
    nameAr: 'فيوز البطارية Class-T',
    nameEn: 'Battery Class-T Fuse Block (200A)',
    category: 'protection',
    descAr: 'قاعدة فيوز تيار عالي Class-T 200A لحماية البطاريات والإنفرتر',
    descEn: 'Heavy-duty 200A Class-T DC battery fuse block',
  },
  {
    id: 'lifepo4_cell',
    kind: 'lifepo4_cell',
    nameAr: 'خلية بطارية LiFePO4 3.2V 280Ah',
    nameEn: 'LiFePO4 Prismatic Cell (3.2V 280Ah)',
    category: 'storage',
    descAr: 'خلية فوسفات الحديد الليثيوم 3.2V سعة 280Ah بمؤشر شحن حي',
    descEn: '3.2V 280Ah LiFePO4 prismatic cell with live SoC indicator',
  },
  {
    id: 'cell_busbar',
    kind: 'cell_busbar',
    nameAr: 'باسبار خلايا (Cell Busbar)',
    nameEn: 'Battery Cell Interconnect Busbar',
    category: 'storage',
    descAr: 'جسر توصيل نيكل/نحاس لربط خلايا LiFePO4 توالي أو توازي',
    descEn: 'Nickel-plated copper slotted busbar strap for prismatic cells',
  },
  {
    id: 'bms_module',
    kind: 'bms_module',
    nameAr: 'كرت BMS ذكي (CAN / RS485)',
    nameEn: 'Smart BMS Module (CAN / RS485)',
    category: 'storage',
    descAr: 'وحدة إدارة وموازنة خلايا الليثيوم مع مخارج B- / B+ / P- / CAN / RS485',
    descEn: 'Smart battery management board with balance pins & CAN/RS485',
  },
  {
    id: 'mppt_controller',
    kind: 'mppt_controller',
    nameAr: 'منظم شحن MPPT احترافي',
    nameEn: 'MPPT Solar Charge Controller',
    category: 'inverters',
    descAr: 'منظم شحن تيار مستمر 60A–100A بشاشة LCD ذكية ومخارج PV/BAT/LOAD',
    descEn: 'High-efficiency DC MPPT solar charger with LCD telemetry',
  },
  {
    id: 'gel_battery',
    kind: 'gel_battery',
    nameAr: 'بطارية جل / أنبوبية 12V 200Ah',
    nameEn: 'Gel / Tubular 12V 200Ah Battery',
    category: 'storage',
    descAr: 'بطارية دورة عميقة قابلة للربط توالي/توازي',
    descEn: 'Deep-cycle lead-acid/gel storage block',
  },
  {
    id: 'ac_mcb',
    kind: 'ac_mcb',
    nameAr: 'قاطع حماية AC MCB ثنائي',
    nameEn: 'AC MCB Breaker (2P)',
    category: 'protection',
    descAr: 'حماية خط الخرج أو الشبكة للإنفرتر',
    descEn: 'AC grid and load distribution circuit breaker',
  },
  {
    id: 'ac_ats',
    kind: 'ac_ats',
    nameAr: 'مفتاح تحويل أوتوماتيكي ATS',
    nameEn: 'Automatic Transfer Switch (ATS)',
    category: 'protection',
    descAr: 'تبديل فوري بين تغذية الشبكة والإنفرتر الشمسي',
    descEn: 'Automatic Grid ↔ Inverter power changeover switch',
  },
  {
    id: 'smart_meter',
    kind: 'smart_meter',
    nameAr: 'عداد طاقة ذكي ثنائي الاتجاه',
    nameEn: 'Smart Bi-Directional Energy Meter',
    category: 'protection',
    descAr: 'قياس التصدير والاستيراد ومنع التصدير للشبكة عبر RS485',
    descEn: 'Zero-export & net metering sensor with RS485',
  },
  {
    id: 'earth_rod',
    kind: 'earth_rod',
    nameAr: 'وتد تأريض أرضي PE',
    nameEn: 'Earthing / Grounding Rod (PE)',
    category: 'protection',
    descAr: 'تأريض مانع الصواعق والألواح وجسم الإنفرتر',
    descEn: 'Protective earth connection for SPD & chassis',
  },
  {
    id: 'grid_source',
    kind: 'grid_source',
    nameAr: 'مصدر شبكة كهرباء 230V',
    nameEn: 'Utility AC Grid Supply (230V)',
    category: 'loads',
    descAr: 'خط التغذية العمومية الداخل للإنفرتر أو ATS',
    descEn: 'Main utility AC grid connection',
  },
  {
    id: 'ac_lamp',
    kind: 'ac_lamp',
    nameAr: 'لمبة إضاءة AC LED',
    nameEn: 'AC LED Light Bulb',
    category: 'loads',
    descAr: 'تضيء فعلياً عند اكتمال التوصيل الصحيح وتشغيل المحاكاة',
    descEn: 'Glows warm yellow when properly powered',
  },
  {
    id: 'ac_pump',
    kind: 'ac_pump',
    nameAr: 'مضخة مياه زراعية / غاطسة',
    nameEn: 'Solar AC Water Pump',
    category: 'loads',
    descAr: 'حمل مضخة مياه مع قدرة قابلة للتعديل',
    descEn: 'Agricultural / submersible water pump load',
  },
  {
    id: 'ac_home_load',
    kind: 'ac_home_load',
    nameAr: 'لوحة أحمال منزلية AC',
    nameEn: 'Home Distribution AC Load',
    category: 'loads',
    descAr: 'مجموع أحمال المنزل بالكيلوواط',
    descEn: 'Residential AC load center',
  },
  {
    id: 'dc_load',
    kind: 'dc_load',
    nameAr: 'حمل تيار مستمر DC Load',
    nameEn: 'DC Appliance Load (24V/48V)',
    category: 'loads',
    descAr: 'أحمال التيار المستمر المباشرة من البطارية أو المنظم',
    descEn: 'Direct DC load for off-grid stations',
  },
];

const SOLAR_PARTS_CATALOG: CatalogPartItem[] = [
  ...SOLAR_PANELS.map((p) => ({
    id: `panel_${p.id}`,
    kind: 'pv_panel' as SolarCompKind,
    nameAr: `لوح ${p.brand} ${p.pmaxW}W`,
    nameEn: `${p.brand} ${p.model} (${p.pmaxW}W)`,
    category: 'generation' as const,
    descAr: `${p.model} · ${p.technology} · كفاءة ${p.efficiencyPct}% · Voc ${p.vocV}V`,
    descEn: `${p.technology} · Eff ${p.efficiencyPct}% · Voc ${p.vocV}V`,
    panelModelId: p.id,
    presetLabel: `${p.brand} ${p.pmaxW}W`,
  })),
  ...SOLAR_INVERTERS.map((inv) => ({
    id: `inv_${inv.id}`,
    kind: 'solar_inverter' as SolarCompKind,
    nameAr: `إنفرتر ${inv.brand} ${inv.acRatedKw}kW`,
    nameEn: `${inv.brand} ${inv.model} (${inv.acRatedKw}kW)`,
    category: 'inverters' as const,
    descAr: `${inv.topology} · ${inv.phase} · MPPT ${inv.mpptVmin}-${inv.mpptVmax}V`,
    descEn: `${inv.topology} · ${inv.phase} · Max DC ${inv.maxDcV}V`,
    inverterModelId: inv.id,
    presetLabel: `${inv.brand} ${inv.acRatedKw}kW`,
  })),
  ...SOLAR_BATTERIES.filter((b) => b.id !== 'none').map((b) => ({
    id: `bat_${b.id}`,
    kind: 'lifepo4_battery' as SolarCompKind,
    nameAr: `بطارية ${b.brand} ${b.capacityKwh}kWh`,
    nameEn: `${b.brand} ${b.model} (${b.capacityKwh}kWh)`,
    category: 'storage' as const,
    descAr: `${b.nominalV}V · ${b.capacityKwh}kWh · ${b.chemistry} · ${b.cycles} دورة`,
    descEn: `${b.nominalV}V · ${b.capacityKwh}kWh · ${b.chemistry} · ${b.cycles} cycles`,
    batteryModelId: b.id,
    presetLabel: `${b.brand} ${b.capacityKwh}kWh`,
  })),
  ...BASE_PARTS_CATALOG,
];

const WIRE_COLORS = [
  { hex: '#ef4444', label: '+' },
  { hex: '#3b82f6', label: '-' },
  { hex: '#f97316', label: 'PV' },
  { hex: '#10b981', label: 'AC' },
  { hex: '#06b6d4', label: 'BMS' },
  { hex: '#eab308', label: 'PE' },
];

export const SolarPVSimulatorModal: React.FC<SolarPVSimulatorModalProps> = ({
  open,
  initialLang = 'ar',
  onClose,
  onExportSummary,
}) => {
  const [simLang, setSimLang] = useState<'ar' | 'en'>(initialLang === 'en' ? 'en' : 'ar');
  const [comps, setComps] = useState<SolarWorkbenchComp[]>(() =>
    STARTER_TEMPLATES[0].comps.map((c) => ({ ...c }))
  );
  const [wires, setWires] = useState<SolarWorkbenchWire[]>(() =>
    STARTER_TEMPLATES[0].wires.map((w) => ({ ...w }))
  );

  const [running, setRunning] = useState<boolean>(true);
  const [canvasTheme, setCanvasTheme] = useState<'dark' | 'light'>('dark');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showGuides, setShowGuides] = useState<boolean>(true);
  const [canvasTool, setCanvasTool] = useState<'select' | 'pan' | 'wire'>('select');
  const [zoom, setZoom] = useState<number>(0.72);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 18, y: 18 });

  const [libraryOpen, setLibraryOpen] = useState<boolean>(false);
  const [libraryFilter, setLibraryFilter] = useState<
    'all' | 'generation' | 'inverters' | 'storage' | 'protection' | 'loads'
  >('all');
  const [librarySearch, setLibrarySearch] = useState<string>('');
  const [addedFeedback, setAddedFeedback] = useState<string | null>(null);
  const [notificationsOpen, setNotificationsOpen] = useState<boolean>(false);
  const [dismissedAlertIds, setDismissedAlertIds] = useState<string[]>([]);
  const [analyticsOpen, setAnalyticsOpen] = useState<boolean>(false);
  const [inspectorOpen, setInspectorOpen] = useState<boolean>(false);

  const [selectedCompId, setSelectedCompId] = useState<string | null>(null);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [wireStart, setWireStart] = useState<{ compId: string; termId: string } | null>(null);
  const [wireHoverPos, setWireHoverPos] = useState<{ x: number; y: number } | null>(null);
  const [activeWireColor, setActiveWireColor] = useState<string>('#f97316');
  const [activeWireGauge, setActiveWireGauge] = useState<number | 'auto'>(4);
  const [exportedToast, setExportedToast] = useState<boolean>(false);

  // Stage & multi-touch zoom/pan refs
  const stageRef = useRef<HTMLDivElement | null>(null);
  const zoomRef = useRef(zoom);
  const panRef = useRef(pan);
  useEffect(() => {
    zoomRef.current = zoom;
  }, [zoom]);
  useEffect(() => {
    panRef.current = pan;
  }, [pan]);

  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const isPinchingRef = useRef<boolean>(false);
  const pinchCooldownUntilRef = useRef<number>(0);
  const pinchStartRef = useRef<{
    dist: number;
    midX: number;
    midY: number;
    zoom: number;
    panX: number;
    panY: number;
  } | null>(null);

  // Dragging & Resize refs
  const panDragRef = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);
  const compDragRef = useRef<{ id: string; sx: number; sy: number; ox: number; oy: number } | null>(
    null
  );
  const resizeDragRef = useRef<{ id: string; sx: number; sy: number; oScale: number; baseW: number } | null>(
    null
  );

  // Native non-passive wheel zoom toward cursor
  useEffect(() => {
    const el = stageRef.current;
    if (!el || !open) return;
    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      const curZoom = zoomRef.current;
      const curPan = panRef.current;
      const factor = e.ctrlKey ? Math.exp(-e.deltaY * 0.008) : e.deltaY < 0 ? 1.12 : 1 / 1.12;
      const nextZoom = Math.min(3.0, Math.max(0.25, Number((curZoom * factor).toFixed(3))));
      if (Math.abs(nextZoom - curZoom) < 0.001) return;
      const rect = el.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const wx = (mx - curPan.x) / curZoom;
      const wy = (my - curPan.y) / curZoom;
      setZoom(nextZoom);
      setPan({
        x: Math.round(mx - wx * nextZoom),
        y: Math.round(my - wy * nextZoom),
      });
    };
    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', onNativeWheel);
  }, [open]);

  const evalResult = useMemo(
    () => evaluateSolarWorkbench(comps, wires, running),
    [comps, wires, running]
  );

  // Drive realistic centrifugal pump hum when running and powered
  useEffect(() => {
    if (!open || !running) {
      soundEngine.updateMotorHum(0);
      return;
    }
    const anyPumpRunning = comps.some(
      (c) => c.kind === 'ac_pump' && evalResult.comps[c.id]?.energized
    );
    soundEngine.updateMotorHum(anyPumpRunning ? 1450 : 0);
    return () => {
      soundEngine.updateMotorHum(0);
    };
  }, [open, running, comps, evalResult.comps]);

  const visibleAlerts = useMemo(
    () => evalResult.alerts.filter((a) => !dismissedAlertIds.includes(a.id)),
    [evalResult.alerts, dismissedAlertIds]
  );

  const selectedComp = useMemo(
    () => comps.find((c) => c.id === selectedCompId) || null,
    [comps, selectedCompId]
  );

  const selectedWire = useMemo(
    () => wires.find((w) => w.id === selectedWireId) || null,
    [wires, selectedWireId]
  );

  // Linked engineering simulation for Analytics Drawer (uses first PV panel + Inverter + Battery on canvas)
  const analyticsSim = useMemo(() => {
    const pvComp = comps.find((c) => c.kind === 'pv_panel');
    const invComp = comps.find((c) => c.kind === 'solar_inverter');
    const batComp = comps.find((c) => c.kind === 'lifepo4_battery');
    const panel = SOLAR_PANELS.find((p) => p.id === pvComp?.panelModelId) || SOLAR_PANELS[0];
    const inverter =
      SOLAR_INVERTERS.find((i) => i.id === invComp?.inverterModelId) || SOLAR_INVERTERS[7];
    const battery =
      SOLAR_BATTERIES.find((b) => b.id === batComp?.batteryModelId) || SOLAR_BATTERIES[1];
    return {
      panel,
      inverter,
      battery,
      res: runSolarSimulation({
        panel,
        inverter,
        battery,
        batteryCount: Math.max(1, comps.filter((c) => c.kind === 'lifepo4_battery').length),
        seriesPerString: pvComp?.seriesCount ?? 8,
        parallelStrings: pvComp?.parallelCount ?? 1,
        irradianceWm2: pvComp?.irradianceWm2 ?? 920,
        ambientTempC: 32,
        minSiteTempC: 0,
        tiltDeg: 28,
        shadingPct: 0,
        albedoPct: 25,
        loadKw: Math.max(0.5, evalResult.totalLoadWatts / 1000 || 3.5),
        batterySocPct: batComp?.socPct ?? 79,
      }),
    };
  }, [comps, evalResult.totalLoadWatts]);

  if (!open) return null;

  const isAr = simLang === 'ar';
  const guidesVisibleNow = showGuides && zoom >= 0.45;

  const handleLoadTemplate = (tplId: string) => {
    const tpl = STARTER_TEMPLATES.find((t) => t.id === tplId);
    if (!tpl) return;
    setComps(tpl.comps.map((c) => ({ ...c })));
    setWires(tpl.wires.map((w) => ({ ...w })));
    setSelectedCompId(null);
    setSelectedWireId(null);
    setWireStart(null);
    setDismissedAlertIds([]);
    setLibraryOpen(false);
    setZoom(0.72);
    setPan({ x: 18, y: 18 });
  };

  const handleClearCanvas = () => {
    setComps([]);
    setWires([]);
    setSelectedCompId(null);
    setSelectedWireId(null);
    setWireStart(null);
    setDismissedAlertIds([]);
    setAddedFeedback(isAr ? 'تم تفريغ اللوحة — أضف قطعك ووصلها بحرية' : 'Canvas cleared — add & wire freely');
  };

  const handleAddPart = (item: CatalogPartItem) => {
    const kind = item.kind;
    const id = `${kind}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    // Find non-overlapping grid slot in visible canvas
    let candidateX = Math.max(40, Math.round((120 - pan.x) / zoom / 20) * 20);
    let candidateY = Math.max(40, Math.round((100 - pan.y) / zoom / 20) * 20);
    let step = 0;
    while (
      step < 40 &&
      comps.some((c) => Math.abs(c.x - candidateX) < 70 && Math.abs(c.y - candidateY) < 70)
    ) {
      step += 1;
      candidateX = Math.max(40, Math.round((120 + (step % 4) * 180 - pan.x) / zoom / 20) * 20);
      candidateY = Math.max(40, Math.round((100 + Math.floor(step / 4) * 180 - pan.y) / zoom / 20) * 20);
    }

    const newComp: SolarWorkbenchComp = {
      id,
      kind,
      x: candidateX,
      y: candidateY,
      rotation: 0,
      scale: 1,
      label: item.presetLabel || (isAr ? item.nameAr.split(' (')[0] : item.nameEn.split(' (')[0]),
      panelModelId:
        kind === 'pv_panel' ? item.panelModelId || SOLAR_PANELS[0].id : undefined,
      inverterModelId:
        kind === 'solar_inverter' ? item.inverterModelId || SOLAR_INVERTERS[7].id : undefined,
      batteryModelId:
        kind === 'lifepo4_battery' ? item.batteryModelId || SOLAR_BATTERIES[1].id : undefined,
      seriesCount: kind === 'pv_panel' ? 8 : undefined,
      parallelCount: kind === 'pv_panel' ? 1 : undefined,
      irradianceWm2: kind === 'pv_panel' ? 920 : undefined,
      bmsProtocol:
        kind === 'solar_inverter' || kind === 'lifepo4_battery' || kind === 'bms_module'
          ? 'CAN'
          : undefined,
      socPct:
        kind === 'lifepo4_battery' ? 80 : kind === 'lifepo4_cell' ? 85 : kind === 'gel_battery' ? 85 : undefined,
      breakerClosed:
        kind === 'dc_mcb' || kind === 'ac_mcb' || kind === 'dc_isolator_4p' ? true : undefined,
      ratedAmps:
        kind === 'dc_mcb'
          ? 16
          : kind === 'ac_mcb'
            ? 40
            : kind === 'dc_isolator_4p'
              ? 32
              : kind === 'dc_fuse'
                ? 30
                : kind === 'battery_fuse_classt'
                  ? 200
                  : kind === 'mppt_controller'
                    ? 100
                    : kind === 'ac_ats'
                      ? 63
                      : undefined,
      ratedVolts:
        kind === 'dc_spd' || kind === 'dc_combiner' || kind === 'dc_fuse' || kind === 'dc_mcb'
          ? 1000
          : kind === 'dc_isolator_4p'
            ? 1200
            : kind === 'gel_battery'
              ? 12
              : kind === 'dc_load'
                ? 48
                : undefined,
      cellVoltageV: kind === 'lifepo4_cell' ? 3.32 : undefined,
      cellCapacityAh: kind === 'lifepo4_cell' ? 280 : undefined,
      loadKw:
        kind === 'ac_lamp'
          ? 0.12
          : kind === 'ac_pump'
            ? 2.2
            : kind === 'ac_home_load'
              ? 3.5
              : kind === 'dc_load'
                ? 0.6
                : undefined,
    };
    setComps((prev) => [...prev, newComp]);
    setSelectedCompId(id);
    setSelectedWireId(null);
    setAddedFeedback(isAr ? `تمت إضافة: ${newComp.label}` : `Added: ${newComp.label}`);
  };

  const adjustCompScale = (compId: string, nextScale: number) => {
    const clamped = Math.min(2.2, Math.max(0.5, Number(nextScale.toFixed(2))));
    setComps((prev) => prev.map((c) => (c.id === compId ? { ...c, scale: clamped } : c)));
  };

  const rotateCompBy90 = (compId: string) => {
    setComps((prev) =>
      prev.map((c) => {
        if (c.id !== compId) return c;
        const nextRot = (((c.rotation ?? 0) + 90) % 360) as 0 | 90 | 180 | 270;
        return { ...c, rotation: nextRot };
      })
    );
  };

  const handleTerminalTap = (
    e: React.MouseEvent | React.PointerEvent,
    compId: string,
    termId: string,
    signalColorHint?: string
  ) => {
    e.stopPropagation();
    if (!wireStart) {
      setWireStart({ compId, termId });
      const sc = comps.find((c) => c.id === compId);
      if (sc) setWireHoverPos(getTerminalWorldCoords(sc, termId));
      if (signalColorHint) setActiveWireColor(signalColorHint);
      return;
    }
    if (wireStart.compId === compId && wireStart.termId === termId) {
      setWireStart(null);
      setWireHoverPos(null);
      return;
    }
    if (wireStart.compId === compId) {
      // Switch start terminal on same component
      setWireStart({ compId, termId });
      const sc = comps.find((c) => c.id === compId);
      if (sc) setWireHoverPos(getTerminalWorldCoords(sc, termId));
      return;
    }

    const newWire: SolarWorkbenchWire = {
      id: `sw_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      fromCompId: wireStart.compId,
      fromTermId: wireStart.termId,
      toCompId: compId,
      toTermId: termId,
      color: activeWireColor,
      gaugeMm2: activeWireGauge,
      lengthM: 5,
      material: 'Cu',
    };
    setWires((prev) => [...prev, newWire]);
    setSelectedWireId(newWire.id);
    setSelectedCompId(null);
    setWireStart(null);
    setWireHoverPos(null);
  };

  const updateSelectedComp = (patch: Partial<SolarWorkbenchComp>) => {
    if (!selectedCompId) return;
    setComps((prev) => prev.map((c) => (c.id === selectedCompId ? { ...c, ...patch } : c)));
  };

  const updateSelectedWire = (patch: Partial<SolarWorkbenchWire>) => {
    if (!selectedWireId) return;
    setWires((prev) => prev.map((w) => (w.id === selectedWireId ? { ...w, ...patch } : w)));
  };

  const handleDeleteSelected = () => {
    if (selectedWireId) {
      setWires((prev) => prev.filter((w) => w.id !== selectedWireId));
      setSelectedWireId(null);
    } else if (selectedCompId) {
      setWires((prev) =>
        prev.filter((w) => w.fromCompId !== selectedCompId && w.toCompId !== selectedCompId)
      );
      setComps((prev) => prev.filter((c) => c.id !== selectedCompId));
      setSelectedCompId(null);
      setInspectorOpen(false);
    }
  };

  const handleStagePointerDownCapture = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (activePointersRef.current.size >= 2) {
        compDragRef.current = null;
        resizeDragRef.current = null;
        panDragRef.current = null;
        isPinchingRef.current = true;
        const pts = Array.from(activePointersRef.current.values()).slice(0, 2);
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        pinchStartRef.current = {
          dist: Math.max(12, dist),
          midX: (pts[0].x + pts[1].x) / 2,
          midY: (pts[0].y + pts[1].y) / 2,
          zoom: zoomRef.current,
          panX: panRef.current.x,
          panY: panRef.current.y,
        };
      }
    }
  };

  const handleStagePointerMoveCapture = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!activePointersRef.current.has(e.pointerId)) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointersRef.current.size >= 2 && pinchStartRef.current) {
      const pts = Array.from(activePointersRef.current.values()).slice(0, 2);
      const dist = Math.max(12, Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y));
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const ps = pinchStartRef.current;
      const nextZoom = Math.min(3.0, Math.max(0.25, Number((ps.zoom * (dist / ps.dist)).toFixed(3))));
      const rect = stageRef.current?.getBoundingClientRect();
      const ox = rect ? ps.midX - rect.left : ps.midX;
      const oy = rect ? ps.midY - rect.top : ps.midY;
      const nx = rect ? midX - rect.left : midX;
      const ny = rect ? midY - rect.top : midY;
      const wx = (ox - ps.panX) / ps.zoom;
      const wy = (oy - ps.panY) / ps.zoom;
      setZoom(nextZoom);
      setPan({
        x: Math.round(nx - wx * nextZoom),
        y: Math.round(ny - wy * nextZoom),
      });
    }
  };

  const handleStagePointerUpCapture = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (isPinchingRef.current && activePointersRef.current.size < 2) {
      isPinchingRef.current = false;
      pinchStartRef.current = null;
      pinchCooldownUntilRef.current = Date.now() + 240;
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPinchingRef.current || Date.now() < pinchCooldownUntilRef.current) return;
    if (canvasTool !== 'pan' && (e.target as HTMLElement).closest('[data-solar-interactive="true"]')) {
      return;
    }
    if (canvasTool !== 'wire') {
      setSelectedCompId(null);
      setSelectedWireId(null);
      setWireStart(null);
      setWireHoverPos(null);
    }
    panDragRef.current = {
      sx: e.clientX,
      sy: e.clientY,
      ox: pan.x,
      oy: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isPinchingRef.current) return;
    if (wireStart && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      setWireHoverPos({
        x: (e.clientX - rect.left - pan.x) / zoom,
        y: (e.clientY - rect.top - pan.y) / zoom,
      });
    }
    if (resizeDragRef.current) {
      const { id, sx, oScale, baseW } = resizeDragRef.current;
      const dx = (e.clientX - sx) / zoom;
      const nextScale = Math.min(
        2.2,
        Math.max(0.5, Number((oScale + dx / Math.max(60, baseW)).toFixed(2)))
      );
      setComps((prev) => prev.map((c) => (c.id === id ? { ...c, scale: nextScale } : c)));
      return;
    }
    if (compDragRef.current) {
      const { id, sx, sy, ox, oy } = compDragRef.current;
      const dx = (e.clientX - sx) / zoom;
      const dy = (e.clientY - sy) / zoom;
      const nx = Math.round((ox + dx) / 10) * 10;
      const ny = Math.round((oy + dy) / 10) * 10;
      setComps((prev) => prev.map((c) => (c.id === id ? { ...c, x: nx, y: ny } : c)));
      return;
    }
    if (panDragRef.current) {
      const { sx, sy, ox, oy } = panDragRef.current;
      setPan({ x: ox + (e.clientX - sx), y: oy + (e.clientY - sy) });
    }
  };

  const handleCanvasPointerUp = () => {
    resizeDragRef.current = null;
    compDragRef.current = null;
    panDragRef.current = null;
  };

  const buildOrthogonalPath = (x1: number, y1: number, x2: number, y2: number, idx: number) => {
    const offset = ((idx % 5) - 2) * 8;
    const midY = (y1 + y2) / 2 + offset;
    return `M ${x1} ${y1} L ${x1} ${midY} L ${x2} ${midY} L ${x2} ${y2}`;
  };

  const getSignalColor = (sig: string) => {
    switch (sig) {
      case 'pv_pos':
        return '#f97316';
      case 'bat_pos':
        return '#ef4444';
      case 'pv_neg':
      case 'bat_neg':
      case 'ac_n':
        return '#3b82f6';
      case 'ac_l':
        return '#10b981';
      case 'bms_can':
      case 'bms_rs485':
        return '#06b6d4';
      case 'ac_pe':
        return '#eab308';
      default:
        return '#94a3b8';
    }
  };

  const zoomAtCenter = (nextZoomRaw: number) => {
    const nextZoom = Math.min(3.0, Math.max(0.25, Number(nextZoomRaw.toFixed(2))));
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect) {
      setZoom(nextZoom);
      return;
    }
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const wx = (cx - pan.x) / zoom;
    const wy = (cy - pan.y) / zoom;
    setZoom(nextZoom);
    setPan({
      x: Math.round(cx - wx * nextZoom),
      y: Math.round(cy - wy * nextZoom),
    });
  };

  const handleFitCanvas = () => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (comps.length === 0 || !rect) {
      setZoom(0.75);
      setPan({ x: 20, y: 20 });
      return;
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const c of comps) {
      const sz = getSolarCompSize(c);
      minX = Math.min(minX, c.x);
      minY = Math.min(minY, c.y);
      maxX = Math.max(maxX, c.x + sz.w);
      maxY = Math.max(maxY, c.y + sz.h);
    }
    const bw = Math.max(120, maxX - minX + 80);
    const bh = Math.max(120, maxY - minY + 80);
    const fitZoom = Math.min(1.3, Math.max(0.25, Math.min(rect.width / bw, rect.height / bh) * 0.88));
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;
    setZoom(Number(fitZoom.toFixed(2)));
    setPan({
      x: Math.round(rect.width / 2 - midX * fitZoom),
      y: Math.round(rect.height / 2 - midY * fitZoom),
    });
  };

  const handleExportReport = () => {
    const { panel, inverter, res } = analyticsSim;
    const msgAr = `منظومة شمسية (${comps.length} قطع / ${wires.length} أسلاك): ${panel.brand} ${panel.pmaxW}W + ${inverter.brand} ${inverter.acRatedKw}kW | إنتاج PV: ${evalResult.totalPvWatts}W | قاطع DC: ${res.recommendedDcFuseA}A / AC: ${res.recommendedAcBreakerA}A`;
    const msgEn = `Solar PV Workbench (${comps.length} comps / ${wires.length} wires): ${panel.brand} ${panel.pmaxW}W + ${inverter.brand} ${inverter.acRatedKw}kW | PV: ${evalResult.totalPvWatts}W | DC Fuse: ${res.recommendedDcFuseA}A / AC: ${res.recommendedAcBreakerA}A`;
    onExportSummary?.(msgAr, msgEn);
    setExportedToast(true);
    window.setTimeout(() => setExportedToast(false), 2500);
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex flex-col bg-[#0b1426] text-slate-100 select-none overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label={isAr ? 'محاكاة الطاقة الشمسية الاحترافية' : 'Solar PV Workbench'}
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* TOP BAR (Matching Reference Screenshots) */}
      <header
        dir="ltr"
        className="h-13 shrink-0 bg-[#111c33] border-b border-slate-700/70 px-2 flex items-center justify-between gap-1.5 overflow-x-auto no-scrollbar z-30"
      >
        <div className="flex items-center gap-1.5 shrink-0">
          {/* Components Library Button */}
          <button
            type="button"
            onClick={() => setLibraryOpen((v) => !v)}
            className={`h-9 px-3 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              libraryOpen
                ? 'bg-cyan-600 border-cyan-400 text-white'
                : 'bg-[#1a2640] hover:bg-[#223152] border-slate-600/80 text-slate-100'
            }`}
          >
            <LayoutGrid className="w-4 h-4 text-cyan-300" />
            <span>{isAr ? 'القطع' : 'Parts'}</span>
          </button>

          {/* Run / Stop Simulation */}
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            className={`h-9 px-3.5 rounded-lg border text-xs font-extrabold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              running
                ? 'bg-emerald-600/90 hover:bg-emerald-600 border-emerald-400 text-white'
                : 'bg-[#1a2640] hover:bg-emerald-700/40 border-emerald-500/60 text-emerald-300'
            }`}
          >
            {running ? (
              <>
                <Square className="w-3.5 h-3.5 fill-amber-300 text-amber-300" />
                <span>{isAr ? 'إيقاف' : 'Stop'}</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>{isAr ? 'تشغيل' : 'Run'}</span>
              </>
            )}
          </button>

          {/* Engineering Analytics & I-V Curves */}
          <button
            type="button"
            onClick={() => setAnalyticsOpen((v) => !v)}
            className={`h-9 px-2.5 rounded-lg border text-xs font-bold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
              analyticsOpen
                ? 'bg-amber-600 border-amber-400 text-white'
                : 'bg-[#1a2640] hover:bg-[#223152] border-slate-600/80 text-amber-200'
            }`}
            title={isAr ? 'المنحنيات وحساب القواطع' : 'I-V Curves & Sizing'}
          >
            <TrendingUp className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">{isAr ? 'التحليل والحسابات' : 'Analytics'}</span>
          </button>

          {/* Eye Toggle for (!) Component Guides */}
          <button
            type="button"
            onClick={() => setShowGuides((v) => !v)}
            className={`h-9 w-9 rounded-lg border flex items-center justify-center cursor-pointer ${
              showGuides
                ? 'bg-[#1a2640] border-cyan-500/60 text-cyan-300'
                : 'bg-[#1a2640] border-slate-700 text-slate-400'
            }`}
            title={isAr ? 'إظهار/إخفاء أيقونة الشرح (!)' : 'Toggle (!) Info Badges'}
          >
            {showGuides ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
          </button>

          {/* Notifications Bell */}
          <button
            type="button"
            onClick={() => setNotificationsOpen((v) => !v)}
            className={`relative h-9 w-9 rounded-lg border flex items-center justify-center cursor-pointer ${
              notificationsOpen
                ? 'bg-amber-600/30 border-amber-400 text-amber-200'
                : 'bg-[#1a2640] hover:bg-[#223152] border-slate-600/80 text-amber-300'
            }`}
            title={isAr ? 'الإشعارات والتنبيهات' : 'Alerts & Notifications'}
          >
            <Bell className="w-4 h-4" />
            {visibleAlerts.length > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-4 px-1 rounded-full bg-rose-500 text-white text-[9.5px] font-bold flex items-center justify-center">
                {visibleAlerts.length}
              </span>
            )}
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {/* Dark / Light Drawing Theme */}
          <button
            type="button"
            onClick={() => setCanvasTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            className={`h-9 px-2.5 rounded-lg border text-xs font-bold flex items-center gap-1 cursor-pointer ${
              canvasTheme === 'light'
                ? 'bg-amber-100 border-amber-400 text-slate-900'
                : 'bg-[#1a2640] hover:bg-[#223152] border-slate-600/80 text-amber-300'
            }`}
            title={isAr ? 'مظهر الرسم (داكن / فاتح)' : 'Drawing Theme (Dark / Light)'}
          >
            {canvasTheme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{canvasTheme === 'dark' ? (isAr ? 'فاتح' : 'Light') : (isAr ? 'داكن' : 'Dark')}</span>
          </button>

          {/* AR/EN */}
          <button
            type="button"
            onClick={() => setSimLang((l) => (l === 'ar' ? 'en' : 'ar'))}
            className="h-9 px-2.5 rounded-lg bg-[#1a2640] hover:bg-[#223152] border border-slate-600/80 text-xs font-bold text-slate-100 flex items-center gap-1 cursor-pointer"
          >
            <Globe className="w-3.5 h-3.5 text-cyan-300" />
            <span>{isAr ? 'EN' : 'AR'}</span>
          </button>

          {/* Close Modal */}
          <button
            type="button"
            onClick={onClose}
            aria-label={isAr ? 'إغلاق' : 'Close'}
            className="h-9 w-9 rounded-lg bg-[#1a2640] hover:bg-rose-600/80 border border-slate-600/80 text-slate-100 flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* FLOATING WIRE PROPERTIES BAR (Shown in Wire Mode or when a Wire is selected) */}
      {(selectedWire || wireStart || canvasTool === 'wire') && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="bg-[#111c33]/95 border-b border-emerald-500/40 px-3 py-2 flex flex-wrap items-center justify-between gap-2 z-20 text-xs"
        >
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-emerald-300 flex items-center gap-1">
              <Cable className="w-3.5 h-3.5" />
              <span>
                {wireStart
                  ? (() => {
                      const srcComp = comps.find((c) => c.id === wireStart.compId);
                      const srcTerm = getSolarCompTerminals(srcComp?.kind || 'pv_panel').find(
                        (t) => t.id === wireStart.termId
                      );
                      return isAr
                        ? `من (${srcComp?.label || ''} : ${srcTerm?.label || wireStart.termId}) — اضغط الطرف الثاني...`
                        : `From (${srcComp?.label || ''} : ${srcTerm?.label || wireStart.termId}) — tap target...`;
                    })()
                  : selectedWire
                    ? isAr
                      ? 'خصائص السلك'
                      : 'Wire Properties'
                    : isAr
                      ? 'وضع التسليك: اضغط على طرفين للتوصيل'
                      : 'Wiring Mode: Tap 2 terminals to connect'}
              </span>
            </span>

            {/* Color Picker Dots */}
            <div className="flex items-center gap-1 bg-[#0b1426] px-2 py-1 rounded-md border border-slate-700">
              {WIRE_COLORS.map((col) => {
                const curColor = selectedWire ? selectedWire.color : activeWireColor;
                return (
                  <button
                    key={col.hex}
                    type="button"
                    onClick={() => {
                      setActiveWireColor(col.hex);
                      if (selectedWire) updateSelectedWire({ color: col.hex });
                    }}
                    className={`w-5 h-5 rounded border cursor-pointer ${
                      curColor === col.hex ? 'border-white scale-110' : 'border-slate-600'
                    }`}
                    style={{ backgroundColor: col.hex }}
                    title={col.label}
                  />
                );
              })}
            </div>

            {/* Cu Material */}
            <button
              type="button"
              onClick={() => {
                if (selectedWire) {
                  updateSelectedWire({ material: selectedWire.material === 'Cu' ? 'Al' : 'Cu' });
                }
              }}
              className="h-7 px-2.5 rounded bg-[#0b1426] border border-amber-500/50 text-amber-300 font-bold cursor-pointer"
            >
              {selectedWire?.material || 'Cu'}
            </button>

            {/* Wire Gauge mm² + Auto */}
            <div className="flex items-center gap-1">
              <select
                value={selectedWire ? String(selectedWire.gaugeMm2) : String(activeWireGauge)}
                onChange={(e) => {
                  const val = e.target.value === 'auto' ? 'auto' : Number(e.target.value);
                  setActiveWireGauge(val);
                  if (selectedWire) updateSelectedWire({ gaugeMm2: val });
                }}
                className="h-7 rounded bg-[#0b1426] border border-slate-600 px-2 text-xs font-mono-num text-cyan-200"
              >
                <option value="auto">{isAr ? 'تلقائي (Auto)' : 'Auto'}</option>
                {[1.5, 2.5, 4, 6, 10, 16, 25, 35, 50].map((g) => (
                  <option key={g} value={g}>
                    {g} mm²
                  </option>
                ))}
              </select>
            </div>

            {/* Wire Length m */}
            {selectedWire && (
              <div className="flex items-center gap-1 bg-[#0b1426] border border-slate-600 rounded px-2 h-7">
                <span className="text-slate-400 text-[11px]">{isAr ? 'الطول' : 'Len'}</span>
                <input
                  type="number"
                  min={1}
                  max={200}
                  value={selectedWire.lengthM}
                  onChange={(e) =>
                    updateSelectedWire({ lengthM: Math.max(1, Number(e.target.value) || 1) })
                  }
                  className="w-10 bg-transparent text-center font-mono-num text-slate-100 focus:outline-none"
                />
                <span className="text-slate-400 text-[11px]">m</span>
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            {wireStart && (
              <button
                type="button"
                onClick={() => {
                  setWireStart(null);
                  setWireHoverPos(null);
                }}
                className="h-7 px-2.5 rounded bg-slate-700 hover:bg-slate-600 text-xs font-bold cursor-pointer"
              >
                {isAr ? 'إلغاء السلك' : 'Cancel'}
              </button>
            )}
            {canvasTool === 'wire' && (
              <button
                type="button"
                onClick={() => {
                  setCanvasTool('select');
                  setWireStart(null);
                  setWireHoverPos(null);
                }}
                className="h-7 px-2.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
              >
                {isAr ? 'إنهاء التسليك' : 'Done'}
              </button>
            )}
            {selectedWire && (
              <button
                type="button"
                onClick={handleDeleteSelected}
                className="h-7 px-2.5 rounded bg-rose-600/30 hover:bg-rose-600/50 border border-rose-500/60 text-rose-200 text-xs font-bold flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isAr ? 'حذف' : 'Delete'}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* FLOATING SELECTED COMPONENT SIZE & QUICK ACTION BAR */}
      {selectedComp && !wireStart && !selectedWire && (
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="bg-[#111c33]/95 border-b border-cyan-500/40 px-3 py-1.5 flex flex-wrap items-center justify-between gap-2 z-20 text-xs"
        >
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-extrabold text-cyan-300 truncate max-w-[120px] sm:max-w-[200px]">
              {selectedComp.label}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#0b1426] border border-slate-700 font-mono-num text-[11px] text-amber-300">
              {Math.round((selectedComp.scale ?? 1) * 100)}%
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#0b1426] border border-slate-700 font-mono-num text-[11px] text-cyan-300">
              {selectedComp.rotation ?? 0}°
            </span>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap" dir="ltr">
            <button
              type="button"
              onClick={() => rotateCompBy90(selectedComp.id)}
              className="h-7 px-2 rounded bg-[#0b1426] hover:bg-slate-800 border border-cyan-500/50 text-cyan-200 flex items-center gap-1 cursor-pointer"
              title={isAr ? 'تدوير 90°' : 'Rotate 90°'}
            >
              <RotateCw className="w-3.5 h-3.5 text-cyan-300" />
              <span className="hidden sm:inline text-[11px] font-bold">{isAr ? 'تدوير' : 'Rotate'}</span>
            </button>

            <button
              type="button"
              onClick={() => adjustCompScale(selectedComp.id, (selectedComp.scale ?? 1) - 0.15)}
              className="h-7 px-2 rounded bg-[#0b1426] hover:bg-slate-800 border border-slate-600 text-slate-100 flex items-center gap-1 cursor-pointer"
              title={isAr ? 'تصغير القطعة' : 'Shrink Component'}
            >
              <Minus className="w-3.5 h-3.5 text-cyan-300" />
              <span className="hidden sm:inline text-[11px] font-bold">{isAr ? 'تصغير' : 'Smaller'}</span>
            </button>

            <button
              type="button"
              onClick={() => adjustCompScale(selectedComp.id, 1)}
              className="h-7 px-2 rounded bg-[#0b1426] hover:bg-slate-800 border border-slate-600 text-[11px] font-mono-num font-bold text-slate-200 flex items-center gap-1 cursor-pointer"
              title={isAr ? 'الحجم الطبيعي 100%' : 'Reset Size 100%'}
            >
              <RotateCcw className="w-3 h-3 text-slate-400" />
              <span>1:1</span>
            </button>

            <button
              type="button"
              onClick={() => adjustCompScale(selectedComp.id, (selectedComp.scale ?? 1) + 0.15)}
              className="h-7 px-2 rounded bg-[#0b1426] hover:bg-slate-800 border border-slate-600 text-slate-100 flex items-center gap-1 cursor-pointer"
              title={isAr ? 'تكبير القطعة' : 'Enlarge Component'}
            >
              <Plus className="w-3.5 h-3.5 text-amber-300" />
              <span className="hidden sm:inline text-[11px] font-bold">{isAr ? 'تكبير' : 'Larger'}</span>
            </button>

            <button
              type="button"
              onClick={() => setInspectorOpen(true)}
              className="h-7 px-2.5 rounded bg-cyan-600/30 hover:bg-cyan-600/50 border border-cyan-500/60 text-cyan-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
            >
              <Wrench className="w-3 h-3" />
              <span>{isAr ? 'خصائص' : 'Edit'}</span>
            </button>

            <button
              type="button"
              onClick={handleDeleteSelected}
              className="h-7 px-2 rounded bg-rose-600/30 hover:bg-rose-600/50 border border-rose-500/60 text-rose-200 text-[11px] font-bold flex items-center gap-1 cursor-pointer"
              title={isAr ? 'حذف القطعة' : 'Delete'}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* MAIN WORKBENCH STAGE */}
      <div className="flex-1 min-h-0 relative overflow-hidden">
        {/* Blueprint Dark / Light Engineering Grid Canvas */}
        <div
          ref={stageRef}
          onPointerDownCapture={handleStagePointerDownCapture}
          onPointerMoveCapture={handleStagePointerMoveCapture}
          onPointerUpCapture={handleStagePointerUpCapture}
          onPointerCancelCapture={handleStagePointerUpCapture}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
          className={`w-full h-full relative overflow-hidden touch-none ${
            canvasTool === 'pan'
              ? 'cursor-grab active:cursor-grabbing'
              : canvasTool === 'wire'
                ? 'cursor-crosshair'
                : 'cursor-grab active:cursor-grabbing'
          }`}
          style={{
            backgroundColor: canvasTheme === 'light' ? '#f8fafc' : '#0b1426',
            backgroundImage: showGrid
              ? canvasTheme === 'light'
                ? `linear-gradient(to right, rgba(15, 23, 42, 0.06) 1px, transparent 1px),
                   linear-gradient(to bottom, rgba(15, 23, 42, 0.06) 1px, transparent 1px),
                   linear-gradient(to right, rgba(15, 23, 42, 0.14) 1px, transparent 1px),
                   linear-gradient(to bottom, rgba(15, 23, 42, 0.14) 1px, transparent 1px)`
                : `linear-gradient(to right, rgba(56, 189, 248, 0.08) 1px, transparent 1px),
                   linear-gradient(to bottom, rgba(56, 189, 248, 0.08) 1px, transparent 1px),
                   linear-gradient(to right, rgba(56, 189, 248, 0.16) 1px, transparent 1px),
                   linear-gradient(to bottom, rgba(56, 189, 248, 0.16) 1px, transparent 1px)`
              : undefined,
            backgroundSize: showGrid
              ? `${20 * zoom}px ${20 * zoom}px, ${20 * zoom}px ${20 * zoom}px, ${100 * zoom}px ${100 * zoom}px, ${100 * zoom}px ${100 * zoom}px`
              : undefined,
            backgroundPosition: `${pan.x}px ${pan.y}px`,
          }}
        >
          {/* Transformed World Container */}
          <div
            className="absolute top-0 left-0 origin-top-left"
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            }}
          >
            {/* WIRES SVG LAYER */}
            <svg
              width={2400}
              height={1800}
              viewBox="0 0 2400 1800"
              className="overflow-visible pointer-events-none"
              direction="ltr"
            >
              {wires.map((w, idx) => {
                const c1 = comps.find((c) => c.id === w.fromCompId);
                const c2 = comps.find((c) => c.id === w.toCompId);
                if (!c1 || !c2) return null;
                const p1 = getTerminalWorldCoords(c1, w.fromTermId);
                const p2 = getTerminalWorldCoords(c2, w.toTermId);
                const pathD = buildOrthogonalPath(p1.x, p1.y, p2.x, p2.y, idx);
                const wr = evalResult.wires[w.id];
                const isSel = selectedWireId === w.id;
                const isFault = wr?.severity === 'error';
                const strokeCol = isFault ? '#ef4444' : w.color;

                return (
                  <g key={w.id} data-solar-interactive="true" className="pointer-events-auto">
                    {/* Invisible hit target for easy touch selection */}
                    <path
                      d={pathD}
                      fill="none"
                      stroke="transparent"
                      strokeWidth="18"
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedWireId(w.id);
                        setSelectedCompId(null);
                      }}
                    />
                    {/* Glow halo if energized */}
                    {(wr?.energized || isSel) && (
                      <path
                        d={pathD}
                        fill="none"
                        stroke={isSel ? '#38bdf8' : strokeCol}
                        strokeOpacity={isSel ? 0.55 : 0.28}
                        strokeWidth={isSel ? 8 : 7}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    )}
                    {/* Core wire path */}
                    <path
                      d={pathD}
                      fill="none"
                      stroke={strokeCol}
                      strokeWidth={wr?.isDataLink ? 2.2 : 3.4}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="cursor-pointer"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedWireId(w.id);
                        setSelectedCompId(null);
                      }}
                    />
                    {/* Animated live pulse overlay */}
                    {running && wr?.energized && !isFault && (
                      <path
                        d={pathD}
                        fill="none"
                        stroke={canvasTheme === 'light' ? '#0f172a' : '#ffffff'}
                        strokeOpacity={canvasTheme === 'light' ? '0.45' : '0.65'}
                        strokeWidth={2}
                        strokeDasharray="6 14"
                        strokeLinecap="round"
                      >
                        <animate
                          attributeName="stroke-dashoffset"
                          from="20"
                          to="0"
                          dur={wr.isDataLink ? '1.1s' : '0.7s'}
                          repeatCount="indefinite"
                        />
                      </path>
                    )}

                    {/* Wire Spec Badge (e.g. PV 4mm² · 13.4A) */}
                    {wr?.labelTag && zoom >= 0.45 && (
                      <g
                        transform={`translate(${(p1.x + p2.x) / 2}, ${(p1.y + p2.y) / 2 - 14})`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedWireId(w.id);
                        }}
                        className="cursor-pointer"
                      >
                        <rect
                          x="-44"
                          y="-9"
                          width="88"
                          height="16"
                          rx="4"
                          fill={canvasTheme === 'light' ? '#ffffff' : '#0f172a'}
                          stroke={wr.severity === 'warn' ? '#f59e0b' : canvasTheme === 'light' ? '#94a3b8' : '#475569'}
                          strokeWidth="1"
                        />
                        <text
                          x="0"
                          y="2"
                          textAnchor="middle"
                          fill={
                            wr.severity === 'warn'
                              ? canvasTheme === 'light'
                                ? '#b45309'
                                : '#fcd34d'
                              : canvasTheme === 'light'
                                ? '#0f172a'
                                : '#e2e8f0'
                          }
                          fontSize="8"
                          fontWeight="bold"
                        >
                          {wr.labelTag}
                        </text>
                      </g>
                    )}

                    {/* Red (X) Error Badge or Amber (!) Warning Badge */}
                    {(wr?.severity === 'error' || wr?.severity === 'warn') && (
                      <g
                        transform={`translate(${(p1.x + p2.x) / 2}, ${(p1.y + p2.y) / 2 + 8})`}
                        onClick={(e) => {
                          e.stopPropagation();
                          setNotificationsOpen(true);
                        }}
                        className="cursor-pointer"
                      >
                        <circle
                          cx="0"
                          cy="0"
                          r="10"
                          fill={wr.severity === 'error' ? '#dc2626' : '#0f172a'}
                          stroke={wr.severity === 'error' ? '#fca5a5' : '#f59e0b'}
                          strokeWidth="1.5"
                        />
                        <text
                          x="0"
                          y="3.5"
                          textAnchor="middle"
                          fill={wr.severity === 'error' ? '#ffffff' : '#fbbf24'}
                          fontSize="11"
                          fontWeight="bold"
                        >
                          {wr.severity === 'error' ? '✕' : '!'}
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}

              {/* Live Rubberband Preview Wire while drawing */}
              {wireStart && wireHoverPos && (() => {
                const srcComp = comps.find((c) => c.id === wireStart.compId);
                if (!srcComp) return null;
                const p1 = getTerminalWorldCoords(srcComp, wireStart.termId);
                const midY = (p1.y + wireHoverPos.y) / 2;
                const previewD = `M ${p1.x} ${p1.y} L ${p1.x} ${midY} L ${wireHoverPos.x} ${midY} L ${wireHoverPos.x} ${wireHoverPos.y}`;
                return (
                  <path
                    d={previewD}
                    fill="none"
                    stroke={activeWireColor}
                    strokeWidth={3}
                    strokeDasharray="6 6"
                    strokeLinecap="round"
                    strokeOpacity={0.85}
                  />
                );
              })()}
            </svg>

            {/* HARDWARE COMPONENTS LAYER */}
            {comps.map((comp) => {
              const compScale = comp.scale ?? 1;
              const dim = getSolarCompSize(comp);
              const baseDim = SOLAR_COMP_DIMENSIONS[comp.kind];
              const terms = getSolarCompTerminals(comp.kind);
              const evalState = evalResult.comps[comp.id];
              const isSelected = selectedCompId === comp.id;

              return (
                <div
                  key={comp.id}
                  data-solar-interactive="true"
                  style={{
                    left: comp.x,
                    top: comp.y,
                    width: dim.w,
                    height: dim.h,
                  }}
                  onPointerDown={(e) => {
                    if (canvasTool === 'pan') return; // Allow panning smoothly even when touching components!
                    if ((e.target as HTMLElement).closest('[data-term-pin="true"]')) return;
                    if ((e.target as HTMLElement).closest('[data-info-btn="true"]')) return;
                    if ((e.target as HTMLElement).closest('[data-resize-handle="true"]')) return;
                    e.stopPropagation();
                    if (canvasTool === 'wire') return; // Lock accidental component drag during Wiring mode
                    setSelectedCompId(comp.id);
                    setSelectedWireId(null);
                    compDragRef.current = {
                      id: comp.id,
                      sx: e.clientX,
                      sy: e.clientY,
                      ox: comp.x,
                      oy: comp.y,
                    };
                  }}
                  onClick={(e) => {
                    if (canvasTool === 'pan') return;
                    e.stopPropagation();
                    if (canvasTool === 'wire') return;
                    setSelectedCompId(comp.id);
                    setSelectedWireId(null);
                    // Toggle breaker or rotary isolator directly on tap when selected
                    if (
                      (comp.kind === 'dc_mcb' || comp.kind === 'ac_mcb' || comp.kind === 'dc_isolator_4p') &&
                      isSelected
                    ) {
                      setComps((prev) =>
                        prev.map((c) =>
                          c.id === comp.id ? { ...c, breakerClosed: c.breakerClosed === false } : c
                        )
                      );
                    }
                  }}
                  className={`absolute select-none rounded-lg transition-shadow ${
                    canvasTool === 'pan'
                      ? 'cursor-grab'
                      : canvasTool === 'wire'
                        ? 'cursor-crosshair'
                        : 'cursor-move'
                  } ${
                    isSelected ? 'ring-2 ring-cyan-400 shadow-xl shadow-cyan-500/20' : ''
                  }`}
                >
                  <SolarHardwareSvg
                    comp={comp}
                    evalState={evalState}
                    running={running}
                    theme={canvasTheme}
                  />

                  {/* Corner Drag Resize Handle (Bottom-Right when selected) */}
                  {isSelected && (
                    <button
                      type="button"
                      data-resize-handle="true"
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        resizeDragRef.current = {
                          id: comp.id,
                          sx: e.clientX,
                          sy: e.clientY,
                          oScale: compScale,
                          baseW: baseDim.w,
                        };
                      }}
                      className="absolute -bottom-2.5 -right-2.5 w-6 h-6 rounded-md bg-cyan-500 hover:bg-cyan-400 border-2 border-white text-slate-950 flex items-center justify-center shadow-lg cursor-nwse-resize z-20"
                      title={isAr ? 'اسحب لتكبير أو تصغير القطعة' : 'Drag to resize component'}
                    >
                      <MoveDiagonal2 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {/* Floating (!) Info & Config Button (visible when zoom >= 45% and eye toggle ON) */}
                  {guidesVisibleNow && (
                    <button
                      type="button"
                      data-info-btn="true"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedCompId(comp.id);
                        setInspectorOpen(true);
                      }}
                      className="absolute -right-7 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-[#0f172a] border border-amber-400 text-amber-300 text-xs font-extrabold flex items-center justify-center shadow-lg cursor-pointer hover:scale-110 transition-transform"
                      title={isAr ? 'معلومات وتعديل القطعة' : 'Component Info & Settings'}
                    >
                      !
                    </button>
                  )}

                  {/* Clickable Terminal Connection Pins (Rotated & Scaled dynamically) */}
                  {terms.map((tm) => {
                    const isStart =
                      wireStart?.compId === comp.id && wireStart?.termId === tm.id;
                    const sigColor = getSignalColor(tm.signal);
                    const isWireMode = canvasTool === 'wire';
                    const showPinLabel =
                      isWireMode || wireStart !== null || isSelected || zoom >= 0.65;
                    const pinOffset = isWireMode ? 11 : 8;
                    const pinPos = getRotatedTerminalOffset(
                      comp.kind,
                      tm,
                      comp.rotation ?? 0,
                      compScale
                    );
                    return (
                      <div
                        key={tm.id}
                        style={{
                          left: pinPos.x - pinOffset,
                          top: pinPos.y - pinOffset,
                        }}
                        className="absolute z-10"
                      >
                        <button
                          type="button"
                          data-term-pin="true"
                          onClick={(e) => {
                            if (canvasTool === 'pan') return;
                            handleTerminalTap(e, comp.id, tm.id, sigColor);
                          }}
                          style={{
                            borderColor: isStart ? (canvasTheme === 'light' ? '#0f172a' : '#ffffff') : sigColor,
                            backgroundColor: isStart
                              ? sigColor
                              : canvasTheme === 'light'
                                ? '#ffffff'
                                : '#0f172a',
                            boxShadow: isWireMode ? `0 0 0 3px ${sigColor}40` : undefined,
                          }}
                          className={`${
                            isWireMode ? 'w-[22px] h-[22px]' : 'w-4 h-4'
                          } rounded-full border-2 cursor-crosshair transition-transform hover:scale-125 flex items-center justify-center ${
                            isStart ? 'scale-125 ring-2 ring-white' : ''
                          }`}
                          title={`${comp.label}: ${tm.label}`}
                        />
                        {showPinLabel && (
                          <span
                            dir="ltr"
                            className={`pointer-events-none absolute left-1/2 -translate-x-1/2 ${
                              isWireMode
                                ? 'top-6 text-[9.5px] border-cyan-500/50'
                                : 'top-4 text-[8.5px] border-slate-700/80'
                            } px-1 rounded border font-mono-num font-bold whitespace-nowrap ${
                              canvasTheme === 'light'
                                ? 'bg-white/95 text-slate-900 border-slate-400 shadow-sm'
                                : 'bg-[#091122]/95 text-slate-100'
                            }`}
                          >
                            {tm.label}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>

        {/* BOTTOM-LEFT FLOATING TOOL DOCK: SELECT | MOVE/PAN | WIRING */}
        <div
          dir={isAr ? 'rtl' : 'ltr'}
          className="fixed bottom-12 left-3 z-20 flex items-center gap-1 bg-[#111c33]/95 border border-slate-600/80 rounded-xl p-1 shadow-2xl backdrop-blur-md"
        >
          <button
            type="button"
            onClick={() => {
              setCanvasTool('select');
              setWireStart(null);
              setWireHoverPos(null);
            }}
            className={`h-10 px-2.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer transition-colors ${
              canvasTool === 'select'
                ? 'bg-cyan-600 text-white shadow'
                : 'text-slate-300 hover:bg-[#1e2d4a]'
            }`}
            title={isAr ? 'تحديد وتحريك القطع' : 'Select & Move Parts'}
          >
            <MousePointer2 className="w-4 h-4" />
            <span>{isAr ? 'تحديد' : 'Select'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCanvasTool('pan');
              setWireStart(null);
              setWireHoverPos(null);
            }}
            className={`h-10 px-2.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer transition-colors ${
              canvasTool === 'pan'
                ? 'bg-sky-600 text-white shadow'
                : 'text-slate-300 hover:bg-[#1e2d4a]'
            }`}
            title={isAr ? 'تحريك شاشة المحاكاة باللمس' : 'Pan / Move View'}
          >
            <Hand className="w-4 h-4" />
            <span>{isAr ? 'تحريك' : 'Move'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCanvasTool((prev) => (prev === 'wire' ? 'select' : 'wire'));
              setSelectedCompId(null);
            }}
            className={`h-10 px-2.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold cursor-pointer transition-colors ${
              canvasTool === 'wire'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-300 hover:bg-[#1e2d4a]'
            }`}
            title={isAr ? 'وضع التوصيلات والتسليك السريع' : 'Wiring / Connections Mode'}
          >
            <Cable className="w-4 h-4" />
            <span>{isAr ? 'التوصيلات' : 'Wiring'}</span>
          </button>
        </div>

        {/* RIGHT FLOATING QUICK ZOOM & VIEW CONTROLS */}
        <div
          dir="ltr"
          className="fixed bottom-12 right-3 z-20 flex flex-col gap-1.5"
        >
          <button
            type="button"
            onClick={() => {
              if (!selectedCompId && comps.length > 0) setSelectedCompId(comps[0].id);
              setInspectorOpen((v) => !v);
            }}
            className={`w-10 h-10 rounded-lg border flex items-center justify-center shadow-lg cursor-pointer ${
              inspectorOpen
                ? 'bg-[#0284c7] border-cyan-300 text-white'
                : 'bg-[#1a2640]/95 hover:bg-[#233354] border-slate-600 text-cyan-300'
            }`}
            title={isAr ? 'خصائص القطعة المحددة' : 'Component Properties'}
          >
            <Settings className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={() => setShowGrid((g) => !g)}
            className={`w-10 h-10 rounded-lg border flex items-center justify-center shadow-lg cursor-pointer ${
              showGrid
                ? 'bg-[#1a2640]/95 border-cyan-500/50 text-slate-200'
                : 'bg-[#111c33] border-slate-700 text-slate-500'
            }`}
            title={isAr ? 'إظهار/إخفاء الشبكة' : 'Toggle Grid'}
          >
            <Grid3X3 className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => zoomAtCenter(zoom * 1.18)}
            className="w-10 h-10 rounded-lg bg-[#1a2640]/95 hover:bg-[#233354] border border-slate-600 text-slate-100 flex items-center justify-center shadow-lg cursor-pointer"
            title={isAr ? 'تكبير الشاشة (+)' : 'Zoom In (+)'}
          >
            <ZoomIn className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => zoomAtCenter(1)}
            className="w-10 h-7 rounded-lg bg-[#111c33]/95 hover:bg-[#1e2d4a] border border-slate-600 text-[10px] font-mono-num font-bold text-amber-300 flex items-center justify-center shadow-lg cursor-pointer"
            title={isAr ? 'إعادة التكبير إلى 100%' : 'Reset Zoom 100%'}
          >
            {Math.round(zoom * 100)}%
          </button>

          <button
            type="button"
            onClick={() => zoomAtCenter(zoom / 1.18)}
            className="w-10 h-10 rounded-lg bg-[#1a2640]/95 hover:bg-[#233354] border border-slate-600 text-slate-100 flex items-center justify-center shadow-lg cursor-pointer"
            title={isAr ? 'تصغير الشاشة (-)' : 'Zoom Out (-)'}
          >
            <ZoomOut className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleFitCanvas}
            className="w-10 h-10 rounded-lg bg-[#1a2640]/95 hover:bg-[#233354] border border-slate-600 text-emerald-300 flex items-center justify-center shadow-lg cursor-pointer"
            title={isAr ? 'ملاءمة الشاشة للكل' : 'Fit All'}
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>

        {/* LEFT SLIDE-OVER: SOLAR PARTS CATALOG & READY TEMPLATES */}
        {libraryOpen && (
          <div className="fixed inset-0 top-13 z-40 flex bg-black/45">
            <div className="w-[88vw] max-w-[375px] h-full bg-[#0f192d] border-e border-slate-700 shadow-2xl flex flex-col overflow-hidden">
              <div className="px-3 py-2.5 bg-[#111c33] border-b border-slate-700 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-cyan-300">
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span>{isAr ? 'مكتبة قطع الطاقة الشمسية الكاملة' : 'Full Solar PV Catalog'}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setLibraryOpen(false)}
                    className="px-2.5 py-1 rounded bg-cyan-600 hover:bg-cyan-500 text-white text-[11px] font-bold cursor-pointer"
                  >
                    {isAr ? `عرض اللوحة (${comps.length})` : `Canvas (${comps.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => setLibraryOpen(false)}
                    className="p-1 rounded hover:bg-slate-700 text-slate-300 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Search & Quick Feedback Strip */}
              <div className="p-2 border-b border-slate-800 space-y-2">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute top-1/2 -translate-y-1/2 start-2.5 pointer-events-none" />
                  <input
                    type="text"
                    value={librarySearch}
                    onChange={(e) => setLibrarySearch(e.target.value)}
                    placeholder={
                      isAr ? 'ابحث عن شركة أو قطعة (Deye, Jinko, قاطع...)' : 'Search brand or part...'
                    }
                    className="w-full h-8 ps-8 pe-2.5 rounded-lg bg-[#0b1426] border border-slate-700 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-500"
                  />
                </div>

                {addedFeedback && (
                  <div className="px-2.5 py-1.5 rounded-md bg-emerald-950/60 border border-emerald-500/40 text-emerald-200 text-[11px] font-bold flex items-center justify-between">
                    <span className="truncate">{addedFeedback}</span>
                    <span className="font-mono-num text-emerald-300 shrink-0 ms-2">
                      {comps.length} {isAr ? 'قطعة' : 'parts'}
                    </span>
                  </div>
                )}

                {/* Category Filter */}
                <div className="flex items-center gap-1 overflow-x-auto no-scrollbar">
                  {(
                    [
                      { id: 'all', ar: 'الكل', en: 'All' },
                      { id: 'generation', ar: 'ألواح', en: 'Panels' },
                      { id: 'inverters', ar: 'إنفيرتر/MPPT', en: 'Inverters' },
                      { id: 'storage', ar: 'بطاريات', en: 'Batteries' },
                      { id: 'protection', ar: 'حماية', en: 'Protection' },
                      { id: 'loads', ar: 'أحمال وشبكة', en: 'Loads/Grid' },
                    ] as const
                  ).map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setLibraryFilter(cat.id)}
                      className={`px-2.5 py-1 rounded text-[11px] font-bold whitespace-nowrap cursor-pointer border ${
                        libraryFilter === cat.id
                          ? 'bg-cyan-600 border-cyan-400 text-white'
                          : 'bg-[#17233b] border-slate-700 text-slate-300'
                      }`}
                    >
                      {isAr ? cat.ar : cat.en}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-2.5 space-y-3">
                {/* Empty Canvas + Ready Templates */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <div className="text-[11px] font-bold text-amber-300">
                      {isAr ? 'بدء التصميم أو القوالب الجاهزة' : 'Start Blank or Ready Templates'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearCanvas}
                    className="w-full p-2.5 rounded-lg bg-emerald-950/50 hover:bg-emerald-900/50 border border-emerald-500/45 text-start cursor-pointer flex items-center justify-between gap-2"
                  >
                    <div>
                      <div className="text-xs font-extrabold text-emerald-200">
                        {isAr ? 'لوحة فارغة (أضف القطع ووصلها بنفسك)' : 'Empty Canvas (Add & Wire Yourself)'}
                      </div>
                      <div className="text-[10px] text-emerald-300/80 mt-0.5">
                        {isAr
                          ? 'مسح ساحة العمل للبدء من الصفر وإضافة عدة قطع وتوصيلها يدوياً'
                          : 'Clear canvas to place multiple components & wire terminals'}
                      </div>
                    </div>
                    <Trash2 className="w-4 h-4 text-emerald-300 shrink-0" />
                  </button>

                  {STARTER_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => handleLoadTemplate(tpl.id)}
                      className="w-full p-2.5 rounded-lg bg-[#16223b] hover:bg-[#1e2e4f] border border-amber-500/30 text-start cursor-pointer"
                    >
                      <div className="text-xs font-extrabold text-amber-200">
                        {isAr ? tpl.nameAr : tpl.nameEn}
                      </div>
                      <div className="text-[10.5px] text-slate-400 mt-0.5 leading-relaxed">
                        {isAr ? tpl.descAr : tpl.descEn}
                      </div>
                    </button>
                  ))}
                </div>

                {/* All Individual Visual Components with Hardware SVG Thumbnails */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-cyan-300 flex items-center justify-between">
                    <span>{isAr ? 'اضغط على أي قطعة لإضافتها (تبقى القائمة مفتوحة)' : 'Tap to add parts (multi-add)'}</span>
                  </div>
                  {SOLAR_PARTS_CATALOG.filter((item) => {
                    if (libraryFilter !== 'all' && item.category !== libraryFilter) return false;
                    const q = librarySearch.trim().toLowerCase();
                    if (!q) return true;
                    return (
                      item.nameAr.toLowerCase().includes(q) ||
                      item.nameEn.toLowerCase().includes(q) ||
                      item.descAr.toLowerCase().includes(q) ||
                      item.descEn.toLowerCase().includes(q)
                    );
                  }).map((item) => {
                    const previewComp: SolarWorkbenchComp = {
                      id: `preview_${item.id}`,
                      kind: item.kind,
                      x: 0,
                      y: 0,
                      label: item.presetLabel || (isAr ? item.nameAr : item.nameEn),
                      panelModelId: item.panelModelId,
                      inverterModelId: item.inverterModelId,
                      batteryModelId: item.batteryModelId,
                      seriesCount: 8,
                      parallelCount: 1,
                      irradianceWm2: 920,
                      socPct: 80,
                      bmsProtocol: 'CAN',
                      breakerClosed: true,
                    };
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleAddPart(item)}
                        className="w-full p-2 rounded-lg bg-[#141f35] hover:bg-[#1c2b48] border border-slate-700/80 hover:border-cyan-500/60 flex items-center gap-2.5 text-start cursor-pointer group"
                      >
                        <div className="w-14 h-14 rounded-lg bg-[#091020] border border-slate-700/80 flex items-center justify-center shrink-0 overflow-hidden p-1">
                          <SolarHardwareSvg
                            comp={previewComp}
                            running={false}
                            thumbnailSize={46}
                            theme="dark"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-xs font-bold text-slate-100 truncate">
                            {isAr ? item.nameAr : item.nameEn}
                          </div>
                          <div className="text-[10px] text-slate-400 truncate mt-0.5">
                            {isAr ? item.descAr : item.descEn}
                          </div>
                        </div>
                        <div className="w-7 h-7 rounded-md bg-cyan-600/25 group-hover:bg-cyan-500 text-cyan-300 group-hover:text-slate-950 flex items-center justify-center shrink-0 transition-colors">
                          <Plus className="w-4 h-4" />
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
            <div className="flex-1" onClick={() => setLibraryOpen(false)} />
          </div>
        )}

        {/* NOTIFICATIONS / FAULT ALERTS DRAWER (Matches Screenshot 1!) */}
        {notificationsOpen && (
          <div className="fixed inset-0 top-13 z-40 flex items-start justify-center sm:justify-start p-3 bg-black/45">
            <div className="w-full max-w-md bg-[#111c33]/95 border border-slate-600/80 rounded-xl shadow-2xl overflow-hidden backdrop-blur-md">
              <div className="px-3.5 py-2.5 border-b border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
                  <Bell className="w-4 h-4" />
                  <span>{isAr ? 'الإشعارات وتنبيهات التوصيل' : 'Notifications & Wiring Alerts'}</span>
                </div>
                <div className="flex items-center gap-3">
                  {visibleAlerts.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setDismissedAlertIds(evalResult.alerts.map((a) => a.id))
                      }
                      className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
                    >
                      {isAr ? 'مسح الكل' : 'Clear all'}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setNotificationsOpen(false)}
                    className="p-1 rounded hover:bg-slate-700 text-slate-300 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="max-h-[65dvh] overflow-y-auto p-3 space-y-2.5 text-xs">
                {visibleAlerts.length === 0 ? (
                  <div className="p-4 rounded-lg bg-emerald-950/35 border border-emerald-500/40 text-emerald-200 flex items-center gap-2.5">
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                    <div>
                      <div className="font-bold">
                        {isAr ? 'جميع التوصيلات سليمة' : 'All Connections Verified'}
                      </div>
                      <div className="text-[11px] text-emerald-300/80 mt-0.5">
                        {isAr
                          ? 'لم يتم اكتشاف أخطاء قطبية أو زيادة جهد أو عدم تطابق في بروتوكول BMS.'
                          : 'No reverse polarity, overvoltage, or BMS protocol mismatch detected.'}
                      </div>
                    </div>
                  </div>
                ) : (
                  visibleAlerts.map((al) => (
                    <div
                      key={al.id}
                      className={`p-3 rounded-lg border flex items-start justify-between gap-2 ${
                        al.severity === 'error'
                          ? 'bg-rose-950/50 border-rose-500/60 text-rose-100'
                          : 'bg-amber-950/45 border-amber-500/50 text-amber-100'
                      }`}
                    >
                      <div className="flex items-start gap-2">
                        {al.severity === 'error' ? (
                          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                        )}
                        <div>
                          <div className="font-bold">{isAr ? al.titleAr : al.titleEn}</div>
                          <div className="text-[11px] opacity-90 mt-0.5 leading-relaxed">
                            {isAr ? al.detailAr : al.detailEn}
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setDismissedAlertIds((prev) => [...prev, al.id])}
                        className="p-0.5 text-slate-400 hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))
                )}

                {/* Built-in Quick Guide Card */}
                <div className="p-3 rounded-lg bg-[#16223b] border border-slate-700 text-slate-300 space-y-1">
                  <div className="font-bold text-cyan-300 flex items-center gap-1.5">
                    <Info className="w-3.5 h-3.5" />
                    <span>{isAr ? 'دليل التوصيل الذكي السريع' : 'Smart Wiring Guide'}</span>
                  </div>
                  <p className="text-[11px] leading-relaxed text-slate-300">
                    {isAr
                      ? '• اضغط على أي طرف دائري ثم اضغط الطرف المقابل لرسم السلك. • اختر بين CAN أو RS485 من خصائص الإنفرتر والبطارية. • اضغط على زر (!) بجانب أي قطعة لاختيار الشركة العالمية وضبط القيم.'
                      : '• Tap any terminal dot then tap target terminal to draw a wire. • Match CAN or RS485 protocol between Inverter & LiFePO4 battery. • Tap (!) beside any component to pick global brands & ratings.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* COMPONENT GUIDE & GLOBAL BRAND INSPECTOR MODAL (From (!) button or Gear button) */}
        {inspectorOpen && selectedComp && (
          <div className="fixed inset-0 top-13 z-40 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/50">
            <div className="w-full sm:max-w-lg max-h-[82dvh] bg-[#0f192d] border border-slate-700 rounded-t-2xl sm:rounded-xl shadow-2xl flex flex-col overflow-hidden">
              <div className="px-4 py-3 bg-[#111c33] border-b border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-extrabold text-amber-300">
                  <Wrench className="w-4 h-4" />
                  <span>{selectedComp.label}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setInspectorOpen(false)}
                  className="p-1 rounded hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">
                {/* Editable Component Label */}
                <div className="p-3 rounded-lg bg-[#142038] border border-slate-700 space-y-1.5">
                  <label className="block font-bold text-slate-300">
                    {isAr ? 'اسم القطعة / الرمز' : 'Component Label'}
                  </label>
                  <input
                    type="text"
                    value={selectedComp.label}
                    onChange={(e) => updateSelectedComp({ label: e.target.value })}
                    className="w-full h-8 rounded bg-[#0b1426] border border-slate-600 px-2.5 text-xs text-slate-100 focus:outline-none focus:border-cyan-400"
                  />
                </div>

                {/* Rotation 0 / 90 / 180 / 270 */}
                <div className="p-3 rounded-lg bg-[#142038] border border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-cyan-300 flex items-center gap-1.5">
                      <RotateCw className="w-3.5 h-3.5" />
                      <span>{isAr ? 'اتجاه القطعة (التدوير)' : 'Rotation Angle'}</span>
                    </span>
                    <span className="font-mono-num text-amber-300 font-bold">
                      {selectedComp.rotation ?? 0}°
                    </span>
                  </div>
                  <div className="grid grid-cols-4 gap-1.5" dir="ltr">
                    {([0, 90, 180, 270] as const).map((deg) => (
                      <button
                        key={deg}
                        type="button"
                        onClick={() => updateSelectedComp({ rotation: deg })}
                        className={`h-8 rounded font-mono-num font-bold border cursor-pointer ${
                          (selectedComp.rotation ?? 0) === deg
                            ? 'bg-cyan-600 border-cyan-400 text-white'
                            : 'bg-[#0b1426] border-slate-700 text-slate-300 hover:bg-slate-800'
                        }`}
                      >
                        {deg}°
                      </button>
                    ))}
                  </div>
                </div>

                {/* Per-component Size Slider (50% - 220%) */}
                <div className="p-3 rounded-lg bg-[#142038] border border-slate-700 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-cyan-300">
                      {isAr ? 'حجم القطعة على الشاشة' : 'Component Size Scale'}
                    </span>
                    <span className="font-mono-num text-amber-300 font-bold">
                      {Math.round((selectedComp.scale ?? 1) * 100)}%
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        adjustCompScale(selectedComp.id, (selectedComp.scale ?? 1) - 0.15)
                      }
                      className="w-7 h-7 rounded bg-[#0b1426] border border-slate-600 flex items-center justify-center text-slate-200 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <input
                      type="range"
                      min={50}
                      max={220}
                      step={5}
                      value={Math.round((selectedComp.scale ?? 1) * 100)}
                      onChange={(e) => adjustCompScale(selectedComp.id, Number(e.target.value) / 100)}
                      className="flex-1 accent-cyan-400"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        adjustCompScale(selectedComp.id, (selectedComp.scale ?? 1) + 0.15)
                      }
                      className="w-7 h-7 rounded bg-[#0b1426] border border-slate-600 flex items-center justify-center text-slate-200 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => adjustCompScale(selectedComp.id, 1)}
                      className="h-7 px-2 rounded bg-[#0b1426] border border-slate-600 text-[10px] font-mono-num text-slate-300 cursor-pointer"
                    >
                      100%
                    </button>
                  </div>
                </div>

                {/* PV Panel Global Brand Selector */}
                {selectedComp.kind === 'pv_panel' && (
                  <>
                    <div>
                      <label className="block text-slate-300 font-bold mb-1">
                        {isAr ? 'الشركة والموديل العالمي للوح' : 'Global Panel Brand & Model'}
                      </label>
                      <select
                        value={selectedComp.panelModelId || SOLAR_PANELS[0].id}
                        onChange={(e) => {
                          const p = SOLAR_PANELS.find((x) => x.id === e.target.value);
                          updateSelectedComp({
                            panelModelId: e.target.value,
                            label: p ? `${p.brand} ${p.pmaxW}W` : selectedComp.label,
                          });
                        }}
                        className="w-full h-9 rounded bg-[#0b1426] border border-slate-600 px-2.5 text-slate-100"
                      >
                        {SOLAR_PANELS.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.brand} — {p.model} ({p.technology} · {p.pmaxW}W · {p.efficiencyPct}%)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-slate-300">{isAr ? 'عدد الألواح توالي (Ns)' : 'Series Count (Ns)'}</span>
                          <span className="font-mono-num text-amber-300 font-bold">{selectedComp.seriesCount ?? 8}</span>
                        </div>
                        <input
                          type="range"
                          min={1}
                          max={24}
                          value={selectedComp.seriesCount ?? 8}
                          onChange={(e) => updateSelectedComp({ seriesCount: Number(e.target.value) })}
                          className="w-full accent-amber-400"
                        />
                      </div>
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-slate-300">{isAr ? 'الإشعاع W/m²' : 'Irradiance W/m²'}</span>
                          <span className="font-mono-num text-cyan-300 font-bold">{selectedComp.irradianceWm2 ?? 920}</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={1200}
                          step={20}
                          value={selectedComp.irradianceWm2 ?? 920}
                          onChange={(e) => updateSelectedComp({ irradianceWm2: Number(e.target.value) })}
                          className="w-full accent-cyan-400"
                        />
                      </div>
                    </div>
                  </>
                )}

                {/* Solar Inverter Global Brand Selector + BMS CAN/RS485 */}
                {selectedComp.kind === 'solar_inverter' && (
                  <>
                    <div>
                      <label className="block text-slate-300 font-bold mb-1">
                        {isAr ? 'الشركة العالمية وموديل الإنفرتر' : 'Global Inverter Brand & Model'}
                      </label>
                      <select
                        value={selectedComp.inverterModelId || SOLAR_INVERTERS[7].id}
                        onChange={(e) => {
                          const inv = SOLAR_INVERTERS.find((x) => x.id === e.target.value);
                          updateSelectedComp({
                            inverterModelId: e.target.value,
                            label: inv ? `${inv.brand} ${inv.acRatedKw}kW` : selectedComp.label,
                          });
                        }}
                        className="w-full h-9 rounded bg-[#0b1426] border border-slate-600 px-2.5 text-slate-100"
                      >
                        {SOLAR_INVERTERS.map((inv) => (
                          <option key={inv.id} value={inv.id}>
                            {inv.brand} — {inv.model} ({inv.topology} · {inv.acRatedKw}kW · {inv.phase})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-slate-300 font-bold mb-1">
                        {isAr ? 'بروتوكول اتصال BMS بالبطاريات' : 'Battery BMS Communication Protocol'}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        {(['CAN', 'RS485'] as const).map((proto) => (
                          <button
                            key={proto}
                            type="button"
                            onClick={() => updateSelectedComp({ bmsProtocol: proto })}
                            className={`h-9 rounded font-bold border cursor-pointer ${
                              (selectedComp.bmsProtocol || 'CAN') === proto
                                ? 'bg-cyan-600 border-cyan-400 text-white'
                                : 'bg-[#0b1426] border-slate-700 text-slate-300'
                            }`}
                          >
                            {proto}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* LiFePO4 Battery Global Brand & SoC */}
                {selectedComp.kind === 'lifepo4_battery' && (
                  <>
                    <div>
                      <label className="block text-slate-300 font-bold mb-1">
                        {isAr ? 'موديل بطارية الليثيوم' : 'LiFePO4 Battery Model'}
                      </label>
                      <select
                        value={selectedComp.batteryModelId || SOLAR_BATTERIES[1].id}
                        onChange={(e) => updateSelectedComp({ batteryModelId: e.target.value })}
                        className="w-full h-9 rounded bg-[#0b1426] border border-slate-600 px-2.5 text-slate-100"
                      >
                        {SOLAR_BATTERIES.filter((b) => b.id !== 'none').map((b) => (
                          <option key={b.id} value={b.id}>
                            {b.brand} — {b.model} ({b.capacityKwh} kWh · {b.nominalV}V)
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-300">{isAr ? 'نسبة الشحن (SoC %)' : 'Battery SoC %'}</span>
                        <span className="font-mono-num text-emerald-300 font-bold">{selectedComp.socPct ?? 79}%</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={100}
                        value={selectedComp.socPct ?? 79}
                        onChange={(e) => updateSelectedComp({ socPct: Number(e.target.value) })}
                        className="w-full accent-emerald-400"
                      />
                    </div>
                  </>
                )}

                {/* LiFePO4 Prismatic Cell 3.2V Parameters */}
                {selectedComp.kind === 'lifepo4_cell' && (
                  <div className="p-3 rounded-lg bg-[#142038] border border-slate-700 space-y-2.5">
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-300">{isAr ? 'جهد الخلية (V)' : 'Cell Voltage (V)'}</span>
                        <span className="font-mono-num text-cyan-300 font-bold">
                          {(selectedComp.cellVoltageV ?? 3.32).toFixed(3)}V
                        </span>
                      </div>
                      <input
                        type="range"
                        min={2.8}
                        max={3.65}
                        step={0.01}
                        value={selectedComp.cellVoltageV ?? 3.32}
                        onChange={(e) => updateSelectedComp({ cellVoltageV: Number(e.target.value) })}
                        className="w-full accent-cyan-400"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-300">{isAr ? 'سعة الخلية (Ah)' : 'Cell Capacity (Ah)'}</span>
                        <span className="font-mono-num text-amber-300 font-bold">
                          {selectedComp.cellCapacityAh ?? 280}Ah
                        </span>
                      </div>
                      <input
                        type="range"
                        min={100}
                        max={320}
                        step={10}
                        value={selectedComp.cellCapacityAh ?? 280}
                        onChange={(e) => updateSelectedComp({ cellCapacityAh: Number(e.target.value) })}
                        className="w-full accent-amber-400"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-300">{isAr ? 'حالة الشحن (SoC %)' : 'State of Charge (%)'}</span>
                        <span className="font-mono-num text-emerald-300 font-bold">
                          {selectedComp.socPct ?? 85}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={100}
                        value={selectedComp.socPct ?? 85}
                        onChange={(e) => updateSelectedComp({ socPct: Number(e.target.value) })}
                        className="w-full accent-emerald-400"
                      />
                    </div>
                  </div>
                )}

                {/* BMS Module Protocol */}
                {selectedComp.kind === 'bms_module' && (
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      {isAr ? 'بروتوكول الاتصال (BMS Protocol)' : 'BMS Communication Protocol'}
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      {(['CAN', 'RS485'] as const).map((proto) => (
                        <button
                          key={proto}
                          type="button"
                          onClick={() => updateSelectedComp({ bmsProtocol: proto })}
                          className={`h-9 rounded font-bold border cursor-pointer ${
                            (selectedComp.bmsProtocol || 'CAN') === proto
                              ? 'bg-cyan-600 border-cyan-400 text-white'
                              : 'bg-[#0b1426] border-slate-700 text-slate-300'
                          }`}
                        >
                          {proto}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Gel Battery SoC & Voltage */}
                {selectedComp.kind === 'gel_battery' && (
                  <div className="p-3 rounded-lg bg-[#142038] border border-slate-700 space-y-2.5">
                    <div>
                      <div className="flex justify-between mb-1">
                        <span className="text-slate-300">{isAr ? 'نسبة الشحن (SoC %)' : 'Battery SoC %'}</span>
                        <span className="font-mono-num text-emerald-300 font-bold">{selectedComp.socPct ?? 85}%</span>
                      </div>
                      <input
                        type="range"
                        min={10}
                        max={100}
                        value={selectedComp.socPct ?? 85}
                        onChange={(e) => updateSelectedComp({ socPct: Number(e.target.value) })}
                        className="w-full accent-emerald-400"
                      />
                    </div>
                    <div>
                      <label className="block text-slate-300 font-bold mb-1">
                        {isAr ? 'جهد البطارية (V)' : 'Battery Voltage (V)'}
                      </label>
                      <div className="grid grid-cols-3 gap-1.5" dir="ltr">
                        {[12, 24, 48].map((v) => (
                          <button
                            key={v}
                            type="button"
                            onClick={() => updateSelectedComp({ ratedVolts: v })}
                            className={`h-8 rounded font-mono-num font-bold border cursor-pointer ${
                              (selectedComp.ratedVolts ?? 12) === v
                                ? 'bg-cyan-600 border-cyan-400 text-white'
                                : 'bg-[#0b1426] border-slate-700 text-slate-300'
                            }`}
                          >
                            {v}V
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                {/* Breaker / Rotary Isolator Toggle */}
                {(selectedComp.kind === 'dc_mcb' ||
                  selectedComp.kind === 'ac_mcb' ||
                  selectedComp.kind === 'dc_isolator_4p') && (
                  <div className="flex items-center justify-between p-3 rounded bg-[#142038] border border-slate-700">
                    <span className="font-bold">
                      {isAr ? 'حالة المفتاح / القاطع (ON / OFF)' : 'Switch / Breaker State'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        updateSelectedComp({ breakerClosed: selectedComp.breakerClosed === false })
                      }
                      className={`px-4 py-1.5 rounded font-bold cursor-pointer ${
                        selectedComp.breakerClosed !== false
                          ? 'bg-emerald-600 text-white'
                          : 'bg-rose-600 text-white'
                      }`}
                    >
                      {selectedComp.breakerClosed !== false ? 'ON (مغلق)' : 'OFF (مفصول)'}
                    </button>
                  </div>
                )}

                {/* Rated Current (A) for Breakers / Fuses / Isolators / MPPT / ATS */}
                {(selectedComp.kind === 'dc_mcb' ||
                  selectedComp.kind === 'ac_mcb' ||
                  selectedComp.kind === 'dc_isolator_4p' ||
                  selectedComp.kind === 'dc_fuse' ||
                  selectedComp.kind === 'battery_fuse_classt' ||
                  selectedComp.kind === 'mppt_controller' ||
                  selectedComp.kind === 'ac_ats') && (
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-300 font-bold">
                        {isAr ? 'التيار المقنن (Rated Amps)' : 'Rated Current (A)'}
                      </span>
                      <span className="font-mono-num text-amber-300 font-bold">
                        {selectedComp.ratedAmps ??
                          (selectedComp.kind === 'battery_fuse_classt'
                            ? 200
                            : selectedComp.kind === 'mppt_controller'
                              ? 100
                              : selectedComp.kind === 'dc_mcb'
                                ? 16
                                : 32)}
                        A
                      </span>
                    </div>
                    <input
                      type="range"
                      min={selectedComp.kind === 'battery_fuse_classt' ? 100 : 10}
                      max={selectedComp.kind === 'battery_fuse_classt' ? 400 : 125}
                      step={selectedComp.kind === 'battery_fuse_classt' ? 25 : 5}
                      value={
                        selectedComp.ratedAmps ??
                        (selectedComp.kind === 'battery_fuse_classt'
                          ? 200
                          : selectedComp.kind === 'mppt_controller'
                            ? 100
                            : selectedComp.kind === 'dc_mcb'
                              ? 16
                              : 32)
                      }
                      onChange={(e) => updateSelectedComp({ ratedAmps: Number(e.target.value) })}
                      className="w-full accent-amber-400"
                    />
                  </div>
                )}

                {/* Rated DC Voltage (V) for SPD / Isolator / Combiner / Fuse */}
                {(selectedComp.kind === 'dc_spd' ||
                  selectedComp.kind === 'dc_isolator_4p' ||
                  selectedComp.kind === 'dc_combiner' ||
                  selectedComp.kind === 'dc_fuse') && (
                  <div>
                    <label className="block text-slate-300 font-bold mb-1">
                      {isAr ? 'الجهد المقنن (Rated DC Voltage)' : 'Rated DC Voltage'}
                    </label>
                    <div className="grid grid-cols-4 gap-1.5" dir="ltr">
                      {[600, 1000, 1200, 1500].map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => updateSelectedComp({ ratedVolts: v })}
                          className={`h-8 rounded font-mono-num font-bold border cursor-pointer ${
                            (selectedComp.ratedVolts ??
                              (selectedComp.kind === 'dc_isolator_4p' ? 1200 : 1000)) === v
                              ? 'bg-cyan-600 border-cyan-400 text-white'
                              : 'bg-[#0b1426] border-slate-700 text-slate-300'
                          }`}
                        >
                          {v}V
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Load Power */}
                {(selectedComp.kind === 'ac_pump' ||
                  selectedComp.kind === 'ac_home_load' ||
                  selectedComp.kind === 'ac_lamp' ||
                  selectedComp.kind === 'dc_load') && (
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-slate-300">{isAr ? 'قدرة الحمل (kW)' : 'Load Power (kW)'}</span>
                      <span className="font-mono-num text-cyan-300 font-bold">
                        {selectedComp.loadKw ?? (selectedComp.kind === 'ac_lamp' ? 0.12 : 2.5)} kW
                      </span>
                    </div>
                    <input
                      type="range"
                      min={selectedComp.kind === 'ac_lamp' ? 0.02 : 0.2}
                      max={selectedComp.kind === 'ac_lamp' ? 1.0 : 15}
                      step={selectedComp.kind === 'ac_lamp' ? 0.02 : 0.2}
                      value={selectedComp.loadKw ?? (selectedComp.kind === 'ac_lamp' ? 0.12 : 2.5)}
                      onChange={(e) => updateSelectedComp({ loadKw: Number(e.target.value) })}
                      className="w-full accent-cyan-400"
                    />
                  </div>
                )}

                {/* Terminal Guide List */}
                <div className="p-3 rounded-lg bg-[#0b1426] border border-slate-800 space-y-1">
                  <div className="font-bold text-cyan-300">
                    {isAr ? 'أطراف التوصيل المتاحة' : 'Available Terminals'}
                  </div>
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {getSolarCompTerminals(selectedComp.kind).map((t) => (
                      <span
                        key={t.id}
                        className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 text-[10.5px] font-mono-num text-slate-200"
                      >
                        {t.label}
                      </span>
                    ))}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDeleteSelected}
                  className="w-full py-2 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 border border-rose-500/50 text-rose-200 font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>{isAr ? 'حذف هذه القطعة من ساحة العمل' : 'Remove Component'}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ENGINEERING ANALYTICS & PROTECTION DRAWER */}
        {analyticsOpen && (
          <div className="fixed inset-0 top-13 z-40 flex items-center justify-center p-3 bg-black/55">
            <div className="w-full max-w-2xl max-h-[85dvh] bg-[#0f192d] border border-slate-700 rounded-xl shadow-2xl flex flex-col overflow-hidden">
              <div className="px-4 py-3 bg-[#111c33] border-b border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs sm:text-sm font-extrabold text-amber-300">
                  <Cpu className="w-4 h-4" />
                  <span>
                    {isAr
                      ? 'التحليل الهندسي ومنحنيات الأداء وحماية IEC 62548'
                      : 'Solar Engineering Analytics & IEC 62548 Protection'}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAnalyticsOpen(false)}
                  className="p-1 rounded hover:bg-slate-700 text-slate-300 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-4 space-y-3.5 text-xs">
                {/* Safety Checks */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <div
                    className={`p-2.5 rounded-lg border ${
                      analyticsSim.res.checks.vocSafe
                        ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
                        : 'bg-rose-950/50 border-rose-500 text-rose-200'
                    }`}
                  >
                    <div className="font-bold flex items-center gap-1">
                      {analyticsSim.res.checks.vocSafe ? (
                        <ShieldCheck className="w-3.5 h-3.5" />
                      ) : (
                        <ShieldAlert className="w-3.5 h-3.5" />
                      )}
                      <span>{isAr ? 'الجهد البارد' : 'Cold Voc'}</span>
                    </div>
                    <div className="font-mono-num mt-1">
                      {analyticsSim.res.vocColdStringV.toFixed(0)}V / {analyticsSim.inverter.maxDcV}V
                    </div>
                  </div>

                  <div
                    className={`p-2.5 rounded-lg border ${
                      analyticsSim.res.checks.mpptInWindow
                        ? 'bg-emerald-950/35 border-emerald-500/40 text-emerald-200'
                        : 'bg-amber-950/45 border-amber-500 text-amber-200'
                    }`}
                  >
                    <div className="font-bold">{isAr ? 'نطاق MPPT' : 'MPPT Window'}</div>
                    <div className="font-mono-num mt-1">
                      {analyticsSim.res.vmpArrayV.toFixed(0)}V ({analyticsSim.inverter.mpptVmin}–{analyticsSim.inverter.mpptVmax}V)
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg border border-slate-700 bg-[#142038]">
                    <div className="font-bold text-amber-300">{isAr ? 'الإنتاج اليومي' : 'Daily Yield'}</div>
                    <div className="font-mono-num mt-1 text-white">
                      {analyticsSim.res.dailyYieldKwh.toFixed(1)} kWh/d
                    </div>
                  </div>

                  <div className="p-2.5 rounded-lg border border-slate-700 bg-[#142038]">
                    <div className="font-bold text-cyan-300">{isAr ? 'القواطع الموصى بها' : 'Breakers'}</div>
                    <div className="font-mono-num mt-1 text-white">
                      DC {analyticsSim.res.recommendedDcFuseA}A · AC {analyticsSim.res.recommendedAcBreakerA}A
                    </div>
                  </div>
                </div>

                {/* Protection & Cable Table */}
                <div className="rounded-lg border border-slate-700 bg-[#0b1426] p-3 space-y-2">
                  <div className="font-bold text-cyan-300 flex items-center gap-1.5">
                    <BatteryCharging className="w-4 h-4" />
                    <span>{isAr ? 'مواصفات الحماية والكابلات القياسية' : 'Standard Cable & Protection Schedule'}</span>
                  </div>
                  <div className="grid grid-cols-2 gap-2 font-mono-num text-[11px]">
                    <div className="flex justify-between border-b border-slate-800 pb-1">
                      <span className="text-slate-400">PV Cable:</span>
                      <span className="text-amber-300">{analyticsSim.res.recommendedDcCableMm2} mm² H1Z2Z2-K</span>
                    </div>
                    <div className="flex justify-between border-b border-slate-800 pb-1">
                      <span className="text-slate-400">AC Cable:</span>
                      <span className="text-emerald-300">{analyticsSim.res.recommendedAcCableMm2} mm² Cu</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">DC SPD:</span>
                      <span className="text-slate-100">Type II · {analyticsSim.panel.maxSystemV}V</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-400">CO₂ Offset:</span>
                      <span className="text-emerald-300">{analyticsSim.res.co2OffsetTonsYr.toFixed(1)} t/yr</span>
                    </div>
                  </div>
                </div>

                {onExportSummary && (
                  <button
                    type="button"
                    onClick={handleExportReport}
                    className="w-full py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold flex items-center justify-center gap-2 cursor-pointer"
                  >
                    <ClipboardCheck className="w-4 h-4" />
                    <span>
                      {exportedToast
                        ? isAr
                          ? 'تم حفظ التقرير في سجل التطبيق ✓'
                          : 'Saved to ELAPPRO Log ✓'
                        : isAr
                          ? 'تصدير التقرير الهندسي إلى السجل'
                          : 'Export Report to ELAPPRO Log'}
                    </span>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* BOTTOM STATUS BAR (Exact Match to Reference Screenshots: Sheet 1 · N comp · M wire · Zoom% · RUNNING/Design) */}
      <footer
        dir="ltr"
        className="h-9 shrink-0 bg-[#111c33] border-t border-slate-700/80 px-3 flex items-center justify-between text-[11.5px] font-mono-num text-slate-300 z-20"
      >
        <div className="flex items-center gap-3 overflow-x-auto no-scrollbar whitespace-nowrap">
          <span className="flex items-center gap-1.5 font-bold text-slate-100">
            <Folder className="w-3.5 h-3.5 text-sky-400" />
            <span>Sheet 1</span>
          </span>
          <span>{comps.length} comp</span>
          <span>{wires.length} wire</span>
          <span>{Math.round(zoom * 100)}%</span>
          <span
            className={`font-bold flex items-center gap-1 ${
              evalResult.hasErrors
                ? 'text-rose-400'
                : running
                  ? 'text-emerald-400'
                  : 'text-slate-400'
            }`}
          >
            <span>{evalResult.hasErrors ? 'FAULT' : running ? 'RUNNING' : 'Design'}</span>
          </span>
        </div>

        <div className="hidden sm:flex items-center gap-3 text-[11px]">
          <span className="text-amber-300">PV: {evalResult.totalPvWatts}W</span>
          <span className="text-cyan-300">Load: {evalResult.totalLoadWatts}W</span>
        </div>
      </footer>
    </div>
  );
};
