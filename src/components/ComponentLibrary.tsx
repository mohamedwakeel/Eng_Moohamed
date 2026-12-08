import React, { useEffect, useMemo, useState } from 'react';
import { BookOpen, ChevronDown, ChevronRight, Lock, Plus, Search, X } from 'lucide-react';
import { CUSTOM_LIBRARY_CHANGED_EVENT } from '../library/customComponents';
import { getAllLibraryComponentsWithCustom } from '../library/database';
import { LibraryComponentRecord } from '../library/types';
import { COMPONENT_CATALOG } from '../sim/catalog';
import {
  AppLanguage,
  ComponentType,
  DrawingStandard,
} from '../sim/types';
import {
  isCoreComponentPro,
  isLibraryRecordPro,
  ProLockPrompt,
} from '../utils/subscription';
import { CoreSymbolIcon, LibraryThumbnail } from './LibraryThumbnail';

interface ComponentLibraryProps {
  onAddComponent: (type: ComponentType) => void;
  onAddLibraryRecord: (record: LibraryComponentRecord) => void;
  onOpenFullLibrary: () => void;
  onOpenComponentEditor?: () => void;
  isPro: boolean;
  onRequestPro: (prompt: ProLockPrompt) => void;
  mode: 'sim' | 'edit';
  standard: DrawingStandard;
  lang: AppLanguage;
  onSwitchToEdit: () => void;
  onCloseMobile?: () => void;
}

type SidebarItem =
  | {
      kind: 'core';
      id: string;
      type: ComponentType;
      nameAr: string;
      nameEn: string;
      code: string;
      searchText: string;
    }
  | {
      kind: 'lib';
      id: string;
      record: LibraryComponentRecord;
      nameAr: string;
      nameEn: string;
      code: string;
      searchText: string;
    };

interface SidebarCategoryDef {
  id: string;
  nameAr: string;
  nameEn: string;
  accent: string;
  items: SidebarItem[];
}

const CORE_EN_NAMES: Partial<Record<ComponentType, string>> = {
  source_l1: 'Phase L1',
  source_l2: 'Phase L2',
  source_l3: 'Phase L3',
  source_n: 'Neutral N',
  source_pe: 'Protective Earth PE',
  source_24v: 'DC (+24V)',
  source_0v: 'DC (0V / -)',
  source_3p: '3-Phase Supply (L1-L2-L3)',
  source_3pn: '3-Phase + N (L1-L2-L3-N)',
  smps_24v: 'Power Supply 24V',
  mcb_3p: '3P Circuit Breaker',
  mcb_1p: '1P Circuit Breaker',
  fuse_1p: '1P Cartridge Fuse',
  overload_3p: 'Thermal Overload 3P',
  overload_nc: 'Overload NC (95-96)',
  overload_no: 'Overload NO (97-98)',
  phase_relay: 'Phase Failure Relay',
  contactor_3p: '3P Power Contactor',
  coil_km: 'Contactor Coil A1-A2',
  coil_ka: 'Control Relay Coil',
  timer_ton: 'ON-Delay Timer TON',
  timer_tof: 'OFF-Delay Timer TOF',
  aux_no: 'Aux Contact NO',
  aux_nc: 'Aux Contact NC',
  timer_no: 'Timer Contact NO',
  timer_nc: 'Timer Contact NC',
  counter_up: 'Digital Counter',
  pb_no: 'Push Button NO',
  pb_nc: 'Push Button NC',
  estop_nc: 'Emergency Stop NC',
  selector_2p: '2-Pos Selector Switch',
  selector_3p: '3-Pos Selector Switch',
  limit_no: 'Limit Switch NO',
  limit_nc: 'Limit Switch NC',
  float_switch: 'Float Level Switch',
  sensor_inductive: 'Inductive Sensor',
  sensor_capacitive: 'Capacitive Sensor',
  sensor_photo: 'Photoelectric Sensor',
  pressure_switch: 'Pressure Switch',
  thermostat: 'Thermostat Switch',
  motor_3p: '3-Phase Motor',
  motor_3p_6: 'Star-Delta Motor',
  motor_1p: '1-Phase Motor',
  vfd_drive: 'VFD Inverter Drive',
  plc_unit: 'PLC Controller',
  solenoid: 'Solenoid Actuator',
  pneumatic_valve: 'Pneumatic Valve 5/2',
  lamp: 'Pilot Lamp',
  buzzer: 'Alarm Buzzer',
  panel_meter: 'Digital Panel Meter',
  soft_starter: 'Soft Starter',
  ats_switch: 'ATS Transfer Switch',
  timer_star_delta: 'Star-Delta Timer',
  gen_3p: '3-Phase Generator',
  transformer_1p: 'Isolation Transformer',
  battery_24v: '24V DC Battery',
  mccb_3p: '3P MCCB Breaker',
  rccb_4p: '4P RCCB / RCD',
  resistor_1p: 'Resistor (Ω)',
  capacitor_1p: 'Capacitor (µF)',
  diode_1p: 'Rectifier Diode',
  junction_node: 'Wire Junction Node',
};

function coreItem(type: ComponentType): SidebarItem {
  const c = COMPONENT_CATALOG[type];
  const en = CORE_EN_NAMES[type] ?? c.type;
  return {
    kind: 'core',
    id: `core_${type}`,
    type,
    nameAr: c.shortAr,
    nameEn: en,
    code: c.iecCode,
    searchText: `${c.nameAr} ${c.shortAr} ${en} ${c.iecCode} ${c.type}`.toLowerCase(),
  };
}

function libItem(rec: LibraryComponentRecord): SidebarItem {
  const models = rec.manufacturers.map((m) => `${m.brand} ${m.series} ${m.model}`).join(' ');
  return {
    kind: 'lib',
    id: `lib_${rec.id}`,
    record: rec,
    nameAr: rec.nameAr,
    nameEn: rec.nameEn,
    code: rec.iecCode,
    searchText: `${rec.nameAr} ${rec.nameEn} ${rec.iecCode} ${rec.id} ${rec.subCategoryAr} ${models}`.toLowerCase(),
  };
}

function buildSidebarCategories(allLib: LibraryComponentRecord[]): SidebarCategoryDef[] {
  const byCat = (catId: string) =>
    allLib.filter(
      (r) => !r.isCustom && (r.category === catId || r.secondaryCategories?.includes(catId as never))
    );

  const customRecords = allLib.filter((r) => r.isCustom);

  const isFuse = (r: LibraryComponentRecord) => {
    const s = `${r.nameEn} ${r.nameAr}`.toLowerCase();
    return s.includes('fuse') || s.includes('فيوز') || s.includes('مصهر');
  };

  const isEarth = (r: LibraryComponentRecord) => {
    const s = `${r.nameEn} ${r.nameAr} ${r.iecCode}`.toLowerCase();
    return (
      s.includes('earth') ||
      s.includes('ground') ||
      s.includes('surge') ||
      s.includes('spd') ||
      s.includes('pe') ||
      s.includes('تأريض') ||
      s.includes('أرضي')
    );
  };

  const isPushButton = (r: LibraryComponentRecord) => {
    const s = `${r.nameEn} ${r.nameAr}`.toLowerCase();
    return (
      s.includes('push button') ||
      s.includes('emergency stop') ||
      s.includes('زر') ||
      s.includes('طوارئ')
    );
  };

  const switchesAll = byCat('switches');
  const protectionAll = byCat('protection');

  const cats: SidebarCategoryDef[] = [];

  if (customRecords.length > 0) {
    cats.push({
      id: 'custom_user',
      nameAr: 'مكوناتي المخصصة (2D)',
      nameEn: 'My Custom 2D Symbols',
      accent: '#f472b6',
      items: customRecords.map(libItem),
    });
  }

  cats.push(
    {
      id: 'power_supply',
      nameAr: 'مصادر الطاقة والتغذية',
      nameEn: 'Power & Supply',
      accent: '#10b981',
      items: [
        coreItem('source_3p'),
        coreItem('source_3pn'),
        coreItem('source_l1'),
        coreItem('source_l2'),
        coreItem('source_l3'),
        coreItem('source_n'),
        coreItem('source_24v'),
        coreItem('source_0v'),
        coreItem('smps_24v'),
        coreItem('gen_3p'),
        coreItem('transformer_1p'),
        coreItem('battery_24v'),
        coreItem('ats_switch'),
        ...byCat('power_supply').map(libItem),
      ],
    },
    {
      id: 'wires_connections',
      nameAr: 'الأسلاك والتوصيلات',
      nameEn: 'Wires & Connections',
      accent: '#ef4444',
      items: [
        coreItem('junction_node'),
        ...byCat('wiring_terminals').map(libItem),
      ],
    },
    {
      id: 'grounding',
      nameAr: 'الأرضي والتأريض',
      nameEn: 'Grounding & Earthing',
      accent: '#84cc16',
      items: [
        coreItem('source_pe'),
        ...allLib.filter((r) => !r.isCustom && isEarth(r)).map(libItem),
      ],
    },
    {
      id: 'breakers_protection',
      nameAr: 'القواطع والحماية',
      nameEn: 'Circuit Breakers & Protection',
      accent: '#38bdf8',
      items: [
        coreItem('mcb_3p'),
        coreItem('mcb_1p'),
        coreItem('mccb_3p'),
        coreItem('rccb_4p'),
        coreItem('overload_3p'),
        coreItem('overload_nc'),
        coreItem('overload_no'),
        coreItem('phase_relay'),
        ...protectionAll.filter((r) => !isFuse(r)).map(libItem),
      ],
    },
    {
      id: 'fuses',
      nameAr: 'الفيوزات',
      nameEn: 'Fuses',
      accent: '#f59e0b',
      items: [
        coreItem('fuse_1p'),
        ...protectionAll.filter(isFuse).map(libItem),
      ],
    },
    {
      id: 'contactors',
      nameAr: 'الكونتاكتورات',
      nameEn: 'Contactors',
      accent: '#06b6d4',
      items: [
        coreItem('contactor_3p'),
        coreItem('coil_km'),
        coreItem('aux_no'),
        coreItem('aux_nc'),
        ...byCat('contactors').map(libItem),
      ],
    },
    {
      id: 'relays',
      nameAr: 'الريليات',
      nameEn: 'Relays',
      accent: '#eab308',
      items: [
        coreItem('coil_ka'),
        coreItem('phase_relay'),
        ...byCat('relays').map(libItem),
      ],
    },
    {
      id: 'timers_counters',
      nameAr: 'التايمرات والعدادات',
      nameEn: 'Timers & Counters',
      accent: '#a78bfa',
      items: [
        coreItem('timer_ton'),
        coreItem('timer_tof'),
        coreItem('timer_star_delta'),
        coreItem('timer_no'),
        coreItem('timer_nc'),
        coreItem('counter_up'),
        ...byCat('timers_counters').map(libItem),
      ],
    },
    {
      id: 'push_buttons',
      nameAr: 'أزرار التشغيل والإيقاف',
      nameEn: 'Start / Stop Push Buttons',
      accent: '#f43f5e',
      items: [
        coreItem('pb_no'),
        coreItem('pb_nc'),
        coreItem('estop_nc'),
        ...switchesAll.filter(isPushButton).map(libItem),
      ],
    },
    {
      id: 'electrical_switches',
      nameAr: 'المفاتيح الكهربائية',
      nameEn: 'Electrical Switches',
      accent: '#fb923c',
      items: [
        coreItem('selector_2p'),
        coreItem('selector_3p'),
        coreItem('limit_no'),
        coreItem('limit_nc'),
        coreItem('float_switch'),
        ...switchesAll.filter((r) => !isPushButton(r)).map(libItem),
      ],
    },
    {
      id: 'sensors',
      nameAr: 'الحساسات',
      nameEn: 'Sensors',
      accent: '#14b8a6',
      items: [
        coreItem('sensor_inductive'),
        coreItem('sensor_capacitive'),
        coreItem('sensor_photo'),
        coreItem('pressure_switch'),
        coreItem('thermostat'),
        ...byCat('sensors').map(libItem),
      ],
    },
    {
      id: 'motors_loads',
      nameAr: 'المحركات والأحمال',
      nameEn: 'Motors & Loads',
      accent: '#6366f1',
      items: [
        coreItem('motor_3p'),
        coreItem('motor_3p_6'),
        coreItem('motor_1p'),
        coreItem('vfd_drive'),
        coreItem('soft_starter'),
        coreItem('solenoid'),
        ...byCat('motors_drives').map(libItem),
        ...byCat('loads').map(libItem),
      ],
    },
    {
      id: 'plc',
      nameAr: 'PLC',
      nameEn: 'PLC & Automation',
      accent: '#c084fc',
      items: [
        coreItem('plc_unit'),
        ...byCat('plc').map(libItem),
      ],
    },
    {
      id: 'measurement',
      nameAr: 'أجهزة القياس',
      nameEn: 'Measurement Instruments',
      accent: '#22c55e',
      items: [
        coreItem('panel_meter'),
        ...byCat('measurement').map(libItem),
      ],
    },
    {
      id: 'signaling',
      nameAr: 'أجهزة الإشارة والتنبيه',
      nameEn: 'Signaling & Alarms',
      accent: '#facc15',
      items: [
        coreItem('lamp'),
        coreItem('buzzer'),
        ...byCat('signaling').map(libItem),
      ],
    },
    {
      id: 'safety',
      nameAr: 'أنظمة السلامة',
      nameEn: 'Safety Systems',
      accent: '#f87171',
      items: byCat('safety').map(libItem),
    },
    {
      id: 'control_panel',
      nameAr: 'مكونات لوحات السيطرة',
      nameEn: 'Control Panel Components',
      accent: '#94a3b8',
      items: [
        ...byCat('control_panel').map(libItem),
        ...byCat('electromechanical').map(libItem),
      ],
    },
    {
      id: 'electronics',
      nameAr: 'إلكترونيات',
      nameEn: 'Electronics',
      accent: '#e879f9',
      items: [
        coreItem('resistor_1p'),
        coreItem('capacitor_1p'),
        coreItem('diode_1p'),
        ...byCat('electronics').map(libItem),
        ...byCat('passive_control').map(libItem),
      ],
    },
    {
      id: 'communication',
      nameAr: 'أنظمة الاتصال الصناعي',
      nameEn: 'Industrial Communication',
      accent: '#0ea5e9',
      items: byCat('communication').map(libItem),
    },
    {
      id: 'pneumatic_hydraulic',
      nameAr: 'المكونات الهوائية والهيدروليكية',
      nameEn: 'Pneumatic & Hydraulic',
      accent: '#3b82f6',
      items: [
        coreItem('pneumatic_valve'),
        coreItem('solenoid'),
        ...byCat('pneumatic_hydraulic').map(libItem),
      ],
    }
  );

  return cats;
}

export const ComponentLibrary: React.FC<ComponentLibraryProps> = ({
  onAddComponent,
  onAddLibraryRecord,
  onOpenFullLibrary,
  onOpenComponentEditor,
  isPro,
  onRequestPro,
  mode,
  standard,
  lang,
  onSwitchToEdit,
  onCloseMobile,
}) => {
  const isEn = lang === 'en';
  const [selectedCatFilter, setSelectedCatFilter] = useState<string>('all');
  const [query, setQuery] = useState('');
  const [showEnglishSubtitle, setShowEnglishSubtitle] = useState(false);
  const [customVersion, setCustomVersion] = useState(0);

  useEffect(() => {
    const onCustomChange = () => setCustomVersion((v) => v + 1);
    window.addEventListener(CUSTOM_LIBRARY_CHANGED_EVENT, onCustomChange);
    return () => window.removeEventListener(CUSTOM_LIBRARY_CHANGED_EVENT, onCustomChange);
  }, []);

  const allSidebarCategories = useMemo(
    () => buildSidebarCategories(getAllLibraryComponentsWithCustom()),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [customVersion]
  );

  // Open the primary categories by default (matching the reference CAD sidebar rhythm)
  const [openCats, setOpenCats] = useState<Record<string, boolean>>({
    custom_user: true,
    power_supply: true,
    breakers_protection: true,
    contactors: true,
    push_buttons: true,
  });

  const toggleCat = (id: string) => {
    setOpenCats((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const filteredCategories = useMemo(() => {
    const q = query.trim().toLowerCase();
    return allSidebarCategories.filter(
      (cat) => selectedCatFilter === 'all' || cat.id === selectedCatFilter
    )
      .map((cat) => {
        if (!q) return cat;
        return {
          ...cat,
          items: cat.items.filter((item) => item.searchText.includes(q)),
        };
      })
      .filter((cat) => cat.items.length > 0);
  }, [allSidebarCategories, selectedCatFilter, query]);

  const totalVisibleItems = useMemo(
    () => filteredCategories.reduce((sum, c) => sum + c.items.length, 0),
    [filteredCategories]
  );

  const isSidebarItemPro = (item: SidebarItem): boolean =>
    item.kind === 'core'
      ? isCoreComponentPro(item.type)
      : isLibraryRecordPro(item.record);

  const handleInsertItem = (item: SidebarItem) => {
    if (!isPro && isSidebarItemPro(item)) {
      onRequestPro({
        kind: 'component',
        titleAr: `${item.nameAr} — متاح في النسخة الكاملة PRO`,
        titleEn: `${item.nameEn} — ELAPPRO PRO Symbol`,
        detailAr:
          'هذا العنصر ضمن 50% من المكونات الاحترافية المدفوعة. اشترك في النسخة الكاملة ELAPPRO PRO مقابل 9.90$ لفتح جميع العناصر والأدوات.',
        detailEn:
          'This component is part of the 50% PRO industrial symbol pack. Unlock the full ELAPPRO PRO version for $9.90.',
      });
      return;
    }
    if (item.kind === 'core') {
      onAddComponent(item.type);
    } else {
      onAddLibraryRecord(item.record);
    }
  };

  return (
    <aside
      dir={isEn ? 'ltr' : 'rtl'}
      className="no-print w-full md:w-[248px] lg:w-[292px] xl:w-[304px] shrink-0 h-full bg-[#141519] border-r border-[#262830] flex flex-col select-none overflow-hidden text-neutral-100"
    >
      {/* Top Filter Dropdown + Bilingual Toggle + Full Datasheet Catalog */}
      <div className="px-2.5 pt-2.5 pb-2 border-b border-[#24262e] bg-[#121317] space-y-2 shrink-0">
        <div className="flex items-center gap-1.5">
          <select
            value={selectedCatFilter}
            onChange={(e) => {
              const val = e.target.value;
              setSelectedCatFilter(val);
              if (val !== 'all') {
                setOpenCats((prev) => ({ ...prev, [val]: true }));
              }
            }}
            className="flex-1 min-w-0 h-8 bg-[#1b1d23] border border-[#2c2f3a] rounded px-2 text-xs font-bold text-neutral-100 focus:outline-none focus:border-[#82cfa0] cursor-pointer"
            aria-label={isEn ? 'Filter Category' : 'تصفية التصنيف'}
          >
            <option value="all">
              {isEn
                ? `All Categories (${allSidebarCategories.length})`
                : `الجميع (${allSidebarCategories.length} تصنيف)`}
            </option>
            {allSidebarCategories.map((c) => (
              <option key={c.id} value={c.id}>
                {isEn ? c.nameEn : c.nameAr} ({c.items.length})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={() => setShowEnglishSubtitle((v) => !v)}
            title={isEn ? 'Toggle Secondary Language Label' : 'إظهار/إخفاء الاسم الإنجليزي أسفل الرمز'}
            className={`h-8 px-2 rounded border text-[10.5px] font-mono-num font-bold transition-colors shrink-0 cursor-pointer ${
              showEnglishSubtitle
                ? 'bg-[#82cfa0]/15 border-[#82cfa0]/60 text-[#82cfa0]'
                : 'bg-[#1b1d23] border-[#2c2f3a] text-neutral-400 hover:text-neutral-200'
            }`}
          >
            EN
          </button>

          {onOpenComponentEditor && (
            <button
              type="button"
              onClick={onOpenComponentEditor}
              title={
                isEn
                  ? `Create Custom 2D Component${!isPro ? ' (PRO)' : ''}`
                  : `إنشاء مكون كهربائي مخصص 2D${!isPro ? ' (PRO)' : ''}`
              }
              className="relative h-8 w-8 rounded bg-[#82cfa0]/15 hover:bg-[#82cfa0]/25 border border-[#82cfa0]/45 text-[#82cfa0] flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              {!isPro && <Lock className="w-2.5 h-2.5 text-amber-400 absolute -top-1 -right-1" />}
            </button>
          )}

          <button
            type="button"
            onClick={onOpenFullLibrary}
            title={
              isEn
                ? `Open Full Engineering Datasheets${!isPro ? ' (PRO)' : ''}`
                : `فتح موسوعة القطع والمواصفات الكاملة${!isPro ? ' (PRO)' : ''}`
            }
            className="relative h-8 w-8 rounded bg-[#1b1d23] hover:bg-[#252831] border border-[#2c2f3a] text-neutral-200 flex items-center justify-center shrink-0 cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5" />
            {!isPro && <Lock className="w-2.5 h-2.5 text-amber-400 absolute -top-1 -right-1" />}
          </button>

          {onCloseMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label={isEn ? 'Close Library' : 'إغلاق المكتبة'}
              className="md:hidden h-8 w-8 rounded bg-[#1b1d23] border border-[#2c2f3a] text-neutral-300 flex items-center justify-center shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Search Input (Arabic, English, IEC Code, Model/Part Number) */}
        <div className="relative">
          <Search
            className={`w-3.5 h-3.5 text-neutral-400 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
              isEn ? 'left-2.5' : 'right-2.5'
            }`}
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={
              isEn
                ? 'Search symbol, code, model...'
                : 'ابحث بالاسم العربي، الإنجليزي، الرمز، الموديل...'
            }
            className={`w-full h-8 bg-[#1b1d23] border border-[#2c2f3a] rounded text-xs text-neutral-100 placeholder:text-neutral-500 focus:outline-none focus:border-[#82cfa0] ${
              isEn ? 'pl-8 pr-7' : 'pr-8 pl-7'
            }`}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className={`absolute top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white cursor-pointer ${
                isEn ? 'right-2' : 'left-2'
              }`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Mode Hint when in Sim Mode */}
        {mode === 'sim' && (
          <div className="px-2 py-1.5 rounded bg-[#1b1e24] border border-[#82cfa0]/35 flex items-center justify-between gap-2">
            <span className="text-[10.5px] text-neutral-200 leading-tight truncate">
              {isEn ? 'Click any symbol to edit & place' : 'انقر أو اسحب أي رمز للإدراج'}
            </span>
            <button
              type="button"
              onClick={onSwitchToEdit}
              className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10px] font-bold shrink-0 cursor-pointer"
            >
              {isEn ? 'CAD Mode' : 'وضع الرسم'}
            </button>
          </div>
        )}
      </div>

      {/* Collapsible Categories with 3-Column Vector SVG Grid */}
      <div className="flex-1 overflow-y-auto divide-y divide-[#22242c]">
        {filteredCategories.length === 0 ? (
          <div className="p-6 text-center space-y-1.5">
            <p className="text-xs font-semibold text-neutral-300">
              {isEn ? 'No matching 2D symbols found' : 'لا توجد رموز مطابقة لبحثك'}
            </p>
            <p className="text-[11px] text-neutral-500">
              {isEn
                ? 'Try searching by Arabic name, English name, IEC code (KM, QF, KT), or model.'
                : 'جرّب البحث بالاسم أو الاختصار الهندسي مثل KM أو QF أو KT أو رقم الموديل.'}
            </p>
          </div>
        ) : (
          filteredCategories.map((cat) => {
            const isExpanded =
              query.trim().length > 0 ||
              selectedCatFilter !== 'all' ||
              Boolean(openCats[cat.id]);

            return (
              <section key={cat.id} className="bg-[#141519]">
                {/* Collapsible Category Header with Count */}
                <button
                  type="button"
                  onClick={() => toggleCat(cat.id)}
                  className="w-full px-2.5 py-2 flex items-center justify-between gap-2 bg-[#18191f] hover:bg-[#20222a] transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-1.5 h-3.5 rounded-xs shrink-0 opacity-85"
                      style={{ backgroundColor: cat.accent }}
                    />
                    <span className="text-[11.5px] font-bold text-neutral-200 truncate">
                      {isEn ? cat.nameEn : cat.nameAr}
                    </span>
                    <span className="text-[10.5px] font-mono-num font-bold text-[#82cfa0] tabular-nums shrink-0">
                      ({cat.items.length})
                    </span>
                  </div>
                  {isExpanded ? (
                    <ChevronDown className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                  ) : (
                    <ChevronRight className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
                  )}
                </button>

                {/* 3-Column Matte Charcoal Grid of Crisp Monochrome 2D Vector SVG Symbols */}
                {isExpanded && (
                  <div className="grid grid-cols-3 gap-1.5 p-1.5 bg-[#111216]">
                    {cat.items.map((item) => {
                      const locked = !isPro && isSidebarItemPro(item);
                      return (
                        <div
                          key={item.id}
                          draggable={!locked}
                          onDragStart={(e) => {
                            if (locked) {
                              e.preventDefault();
                              return;
                            }
                            if (item.kind === 'core') {
                              e.dataTransfer.setData('application/x-sim-comp', item.type);
                            } else {
                              e.dataTransfer.setData('application/x-sim-library-id', item.record.id);
                            }
                            e.dataTransfer.effectAllowed = 'copy';
                          }}
                          onClick={() => handleInsertItem(item)}
                          title={`${item.nameAr} — ${item.nameEn} (${item.code})${locked ? ' · PRO $9.90' : ''}`}
                          className={`group relative flex flex-col items-center justify-between rounded overflow-hidden transition-all ${
                            locked
                              ? 'bg-[#15161b] hover:bg-[#1e1f27] border border-amber-500/25 hover:border-amber-400/60 cursor-pointer'
                              : 'bg-[#18191f] hover:bg-[#22242d] active:scale-[0.98] border border-[#262830] hover:border-[#82cfa0]/60 cursor-grab active:cursor-grabbing'
                          }`}
                        >
                          {locked && (
                            <span
                              dir="ltr"
                              className="absolute top-1 right-1 z-10 px-1 py-[1px] rounded bg-[#121317]/90 border border-amber-400/45 text-[7.5px] font-mono-num font-extrabold text-amber-300 flex items-center gap-0.5 leading-none"
                            >
                              <Lock className="w-2 h-2" />
                              <span>PRO</span>
                            </span>
                          )}

                          {/* 2D Vector SVG Electrical Symbol */}
                          <div className={`w-full pt-2 pb-1 px-1 flex items-center justify-center ${locked ? 'opacity-60' : ''}`}>
                            {item.kind === 'core' ? (
                              <CoreSymbolIcon
                                type={item.type}
                                standard={standard}
                                accentColor="#e4e7ee"
                                className="w-11 h-11 transition-transform duration-150 group-hover:scale-105"
                              />
                            ) : (
                              <LibraryThumbnail
                                record={item.record}
                                standard={standard}
                                theme="dark"
                                accentColor="#e4e7ee"
                                bare
                                showCode={false}
                                className="w-11 h-11 transition-transform duration-150 group-hover:scale-105"
                              />
                            )}
                          </div>

                          {/* Arabic + Optional English Name */}
                          <div className="w-full px-1 pb-1.5 text-center">
                            <div className={`text-[10px] font-semibold leading-tight truncate ${locked ? 'text-neutral-400' : 'text-neutral-200'}`}>
                              {isEn ? item.nameEn : item.nameAr}
                            </div>
                            {showEnglishSubtitle && (
                              <div className="text-[8.5px] font-mono-num text-[#82cfa0]/85 leading-tight truncate mt-0.5">
                                {isEn ? item.nameAr : item.nameEn}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>
            );
          })
        )}
      </div>

      {/* Subtle Footer Summary */}
      <div className="px-2.5 py-1.5 border-t border-[#24262e] bg-[#121317] flex items-center justify-between text-[10px] text-neutral-400 font-mono-num tabular-nums shrink-0">
        <span>
          {isPro
            ? isEn ? 'PRO 100% Unlocked' : 'النسخة الكاملة 100%'
            : isEn ? '50% Free · 50% PRO ($9.90)' : '50% مجاني · 50% PRO ($9.90)'}
        </span>
        <span className="text-[#82cfa0]">
          {totalVisibleItems} {isEn ? 'symbols' : 'رمز'}
        </span>
      </div>
    </aside>
  );
};
