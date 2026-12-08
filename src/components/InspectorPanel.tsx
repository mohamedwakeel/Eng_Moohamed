import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignHorizontalSpaceAround,
  AlignStartHorizontal,
  AlignStartVertical,
  AlignVerticalSpaceAround,
  CheckCircle2,
  Copy,
  Eye,
  FlipHorizontal2,
  FlipVertical2,
  GitBranch,
  Info,
  Palette,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Sliders,
  Trash2,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  CATEGORY_LABELS,
  COMPONENT_CATALOG,
  getComponentPins,
  getComponentSize,
} from '../sim/catalog';
import { formatPinVoltage, getPotentialLabel } from '../sim/solver';
import {
  AppLanguage,
  BreakerKind,
  ComponentType,
  DrawingStandard,
  LampColor,
  OverloadTripClass,
  SchematicComponent,
  SchematicNote,
  SchematicWire,
  SimulationState,
  TimeUnit,
  TripCurve,
  WireKind,
} from '../sim/types';
import {
  AlignAction,
  canRegroupThreePhase,
  canUngroupThreePhase,
} from '../utils/cadOperations';
import { CoreSymbolIcon } from './LibraryThumbnail';

export type { AlignAction };

interface InspectorPanelProps {
  mode: 'sim' | 'edit';
  lang: AppLanguage;
  standard?: DrawingStandard;
  components: SchematicComponent[];
  wires: SchematicWire[];
  selectedCompIds: string[];
  selectedWire: SchematicWire | null;
  selectedNote: SchematicNote | null;
  simState: SimulationState;
  showUnusedTerminals?: boolean;
  onToggleShowUnusedTerminals?: () => void;
  onUpdateComp: (id: string, patch: Partial<SchematicComponent>) => void;
  onUpdateCompParams: (id: string, paramsPatch: Partial<SchematicComponent['params']>) => void;
  onReplaceComponent?: (id: string, newType: ComponentType) => void;
  onUngroupTerminals?: (compId: string) => void;
  onRegroupTerminals?: (compIds: string[]) => void;
  onAddJunctionOnWire?: (wireId: string) => void;
  onDeleteComps: (ids: string[]) => void;
  onDuplicateComp: (comp: SchematicComponent) => void;
  onCopySelected: () => void;
  onAlignSelected: (action: AlignAction) => void;
  onUpdateWire: (id: string, patch: Partial<SchematicWire>) => void;
  onDeleteWire: (id: string) => void;
  onUpdateNote: (id: string, patch: Partial<SchematicNote>) => void;
  onDeleteNote: (id: string) => void;
  onTriggerOverloadTest: (tag: string) => void;
  onResetOverload: (tag: string) => void;
  onResetBreaker?: (compId: string) => void;
  onSelectComp: (id: string) => void;
  onInspectInLibrary?: (comp: SchematicComponent) => void;
  onOpenComponentEditor?: (comp?: SchematicComponent) => void;
}

const LAMP_COLOR_OPTIONS: Array<{ value: LampColor; labelAr: string; labelEn: string; dot: string }> = [
  { value: 'green', labelAr: 'أخضر (تشغيل)', labelEn: 'Green (Run)', dot: 'bg-emerald-500' },
  { value: 'red', labelAr: 'أحمر (عطل/توقف)', labelEn: 'Red (Fault/Stop)', dot: 'bg-red-500' },
  { value: 'amber', labelAr: 'أصفر (تحذير)', labelEn: 'Amber (Warn)', dot: 'bg-amber-500' },
  { value: 'blue', labelAr: 'أزرق (جاهزية)', labelEn: 'Blue (Ready)', dot: 'bg-sky-400' },
  { value: 'white', labelAr: 'أبيض (تغذية)', labelEn: 'White (Power)', dot: 'bg-slate-200' },
];

const GRAPHIC_COLOR_SWATCHES = [
  { value: '', labelAr: 'افتراضي', color: '#94a3b8' },
  { value: '#38bdf8', labelAr: 'أزرق سماوي', color: '#38bdf8' },
  { value: '#22c55e', labelAr: 'أخضر', color: '#22c55e' },
  { value: '#f59e0b', labelAr: 'كهرماني', color: '#f59e0b' },
  { value: '#ef4444', labelAr: 'أحمر', color: '#ef4444' },
  { value: '#a855f7', labelAr: 'بنفسجي', color: '#a855f7' },
];

const WIRE_COLOR_SWATCHES = [
  { value: '', labelAr: 'تلقائي', color: '#64748b' },
  { value: '#ef4444', labelAr: 'L1 أحمر', color: '#ef4444' },
  { value: '#eab308', labelAr: 'L2 أصفر', color: '#eab308' },
  { value: '#3b82f6', labelAr: 'L3 أزرق', color: '#3b82f6' },
  { value: '#38bdf8', labelAr: 'N بارد', color: '#38bdf8' },
  { value: '#22c55e', labelAr: 'PE أرضي', color: '#22c55e' },
  { value: '#f97316', labelAr: '+24V', color: '#f97316' },
  { value: '#cbd5e1', labelAr: 'تحكم أبيض', color: '#cbd5e1' },
];

const REPLACEABLE_GROUPS: Array<{ labelAr: string; labelEn: string; types: ComponentType[] }> = [
  { labelAr: 'مصادر التغذية', labelEn: 'Power Sources', types: ['source_3p', 'source_3pn', 'smps_24v', 'gen_3p', 'transformer_1p', 'battery_24v'] },
  { labelAr: 'القواطع والحماية', labelEn: 'Breakers & Protection', types: ['mcb_3p', 'mccb_3p', 'rccb_4p', 'mcb_1p', 'fuse_1p', 'overload_3p', 'overload_nc', 'overload_no', 'phase_relay'] },
  { labelAr: 'الملامسات والملفات والمرحلات', labelEn: 'Contactors & Relays', types: ['contactor_3p', 'coil_km', 'coil_ka', 'aux_no', 'aux_nc'] },
  { labelAr: 'المؤقتات والعدادات', labelEn: 'Timers & Counters', types: ['timer_ton', 'timer_tof', 'timer_star_delta', 'timer_no', 'timer_nc', 'counter_up'] },
  { labelAr: 'الأزرار والمفاتيح', labelEn: 'Buttons & Switches', types: ['pb_no', 'pb_nc', 'estop_nc', 'selector_2p', 'selector_3p'] },
  { labelAr: 'الحساسات', labelEn: 'Sensors', types: ['sensor_inductive', 'sensor_capacitive', 'sensor_photo', 'limit_no', 'limit_nc', 'float_switch', 'pressure_switch', 'thermostat'] },
  { labelAr: 'المحركات والمشغلات', labelEn: 'Motors & Drives', types: ['motor_3p', 'motor_3p_6', 'motor_1p', 'vfd_drive', 'soft_starter', 'ats_switch'] },
  { labelAr: 'الإلكترونيات والأحمال', labelEn: 'Electronics & Loads', types: ['lamp', 'buzzer', 'solenoid', 'resistor_1p', 'capacitor_1p', 'diode_1p'] },
];

export const InspectorPanel: React.FC<InspectorPanelProps> = ({
  mode,
  lang,
  standard = 'IEC',
  components,
  wires,
  selectedCompIds,
  selectedWire,
  selectedNote,
  simState,
  showUnusedTerminals = false,
  onToggleShowUnusedTerminals,
  onUpdateComp,
  onUpdateCompParams,
  onReplaceComponent,
  onUngroupTerminals,
  onRegroupTerminals,
  onAddJunctionOnWire,
  onDeleteComps,
  onDuplicateComp,
  onCopySelected,
  onAlignSelected,
  onUpdateWire,
  onDeleteWire,
  onUpdateNote,
  onDeleteNote,
  onTriggerOverloadTest,
  onResetOverload,
  onResetBreaker,
  onSelectComp,
  onInspectInLibrary,
  onOpenComponentEditor,
}) => {
  const isEn = lang === 'en';
  const [compSubTab, setCompSubTab] = useState<'electrical' | 'graphics' | 'terminals'>('electrical');
  const [showScopeInfo, setShowScopeInfo] = useState(false);

  const selectedComps = useMemo(() => {
    const set = new Set(selectedCompIds);
    return components.filter((c) => set.has(c.id));
  }, [components, selectedCompIds]);

  const regroupCheck = useMemo(() => canRegroupThreePhase(selectedComps), [selectedComps]);

  const selectedComp = useMemo(() => {
    if (selectedCompIds.length !== 1) return null;
    return components.find((c) => c.id === selectedCompIds[0]) ?? null;
  }, [components, selectedCompIds]);

  const linkableTags = useMemo(() => {
    const tags = new Set<string>();
    for (const c of components) {
      if (
        [
          'coil_km',
          'coil_ka',
          'timer_ton',
          'timer_tof',
          'timer_star_delta',
          'overload_3p',
          'counter_up',
          'pneumatic_valve',
          'solenoid',
        ].includes(c.type) ||
        (c.type === 'generic_symbol' && c.params.genericBehavior === 'coil')
      ) {
        tags.add(c.tag);
      }
    }
    return Array.from(tags);
  }, [components]);

  const liveVfds = useMemo(() => components.filter((c) => c.type === 'vfd_drive'), [components]);
  const liveSoftStarters = useMemo(() => components.filter((c) => c.type === 'soft_starter'), [components]);
  const liveAts = useMemo(() => components.filter((c) => c.type === 'ats_switch'), [components]);
  const liveGens = useMemo(() => components.filter((c) => c.type === 'gen_3p'), [components]);
  const livePlcs = useMemo(() => components.filter((c) => c.type === 'plc_unit'), [components]);
  const liveSensors = useMemo(
    () =>
      components.filter((c) =>
        [
          'sensor_inductive',
          'sensor_capacitive',
          'sensor_photo',
          'limit_no',
          'limit_nc',
          'float_switch',
          'pressure_switch',
          'thermostat',
        ].includes(c.type)
      ),
    [components]
  );
  const liveOverloads = useMemo(() => components.filter((c) => c.type === 'overload_3p'), [components]);
  const liveMotors = useMemo(
    () => components.filter((c) => ['motor_3p', 'motor_3p_6', 'motor_1p'].includes(c.type)),
    [components]
  );

  const def = selectedComp ? COMPONENT_CATALOG[selectedComp.type] : null;
  const runtime = selectedComp ? simState.compState[selectedComp.id] : undefined;
  const compPins = useMemo(() => (selectedComp ? getComponentPins(selectedComp) : []), [selectedComp]);
  const compSize = useMemo(() => (selectedComp ? getComponentSize(selectedComp) : { width: 80, height: 80 }), [selectedComp]);

  const pinConnections = useMemo(() => {
    if (!selectedComp) return {};
    const map: Record<string, string[]> = {};
    for (const w of wires) {
      if (w.fromCompId === selectedComp.id) {
        const target = components.find((c) => c.id === w.toCompId);
        const label = `${target?.tag ?? '?'}:${w.toPinId}${w.label ? ` [${w.label}]` : ''}`;
        if (!map[w.fromPinId]) map[w.fromPinId] = [];
        map[w.fromPinId].push(label);
      } else if (w.toCompId === selectedComp.id) {
        const target = components.find((c) => c.id === w.fromCompId);
        const label = `${target?.tag ?? '?'}:${w.fromPinId}${w.label ? ` [${w.label}]` : ''}`;
        if (!map[w.toPinId]) map[w.toPinId] = [];
        map[w.toPinId].push(label);
      }
    }
    return map;
  }, [selectedComp, wires, components]);

  const diagnostics = simState.diagnostics ?? [];
  const errorDiags = diagnostics.filter((d) => d.severity === 'error');
  const warnDiags = diagnostics.filter((d) => d.severity === 'warning');

  const isContactorType =
    selectedComp && ['contactor_3p', 'coil_km', 'coil_ka', 'aux_no', 'aux_nc'].includes(selectedComp.type);
  const isTimerType =
    selectedComp &&
    ['timer_ton', 'timer_tof', 'timer_star_delta', 'timer_no', 'timer_nc'].includes(selectedComp.type);
  const isOverloadType =
    selectedComp && ['overload_3p', 'overload_nc', 'overload_no'].includes(selectedComp.type);
  const isBreakerType =
    selectedComp && ['mcb_3p', 'mcb_1p', 'mccb_3p', 'rccb_4p', 'fuse_1p'].includes(selectedComp.type);

  const handleToggleNoNc = () => {
    if (!selectedComp || !onReplaceComponent) return;
    const swapMap: Partial<Record<ComponentType, ComponentType>> = {
      aux_no: 'aux_nc',
      aux_nc: 'aux_no',
      timer_no: 'timer_nc',
      timer_nc: 'timer_no',
      overload_no: 'overload_nc',
      overload_nc: 'overload_no',
      pb_no: 'pb_nc',
      pb_nc: 'pb_no',
      limit_no: 'limit_nc',
      limit_nc: 'limit_no',
    };
    const next = swapMap[selectedComp.type];
    if (next) onReplaceComponent(selectedComp.id, next);
  };

  const canSwapNoNc =
    selectedComp &&
    ['aux_no', 'aux_nc', 'timer_no', 'timer_nc', 'overload_no', 'overload_nc', 'pb_no', 'pb_nc', 'limit_no', 'limit_nc'].includes(
      selectedComp.type
    );

  return (
    <aside className="no-print w-full md:w-72 lg:w-80 shrink-0 h-full bg-[#141519] md:border-r border-[#262830] flex flex-col select-none overflow-hidden">
      {/* Live Electrical Readout Summary */}
      <div className="px-4 py-3 border-b border-slate-800/80 bg-[#0b111d]">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
          <span>{isEn ? 'Live Circuit Telemetry' : 'حالة الدائرة المباشرة'}</span>
          <span className={simState.running ? 'text-emerald-400 font-semibold' : 'text-slate-500'}>
            {simState.running ? (isEn ? 'RUNNING' : 'قيد التشغيل') : isEn ? 'STOPPED' : 'متوقفة'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="bg-[#1a1c22] border border-slate-800 rounded-lg px-3 py-2">
            <div className="text-[10.5px] text-slate-400">{isEn ? 'Active Current' : 'التيار المسحوب'}</div>
            <div className="text-base font-bold text-sky-300 font-mono-num">
              {simState.activeCurrentA.toFixed(2)} A
            </div>
          </div>
          <div className="bg-[#1a1c22] border border-slate-800 rounded-lg px-3 py-2">
            <div className="text-[10.5px] text-slate-400">{isEn ? 'Active Power' : 'القدرة الفعلية'}</div>
            <div className="text-base font-bold text-emerald-400 font-mono-num">
              {simState.totalPowerKw.toFixed(2)} kW
            </div>
          </div>
        </div>
        {onToggleShowUnusedTerminals && (
          <button
            type="button"
            onClick={onToggleShowUnusedTerminals}
            className={`mt-2 w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
              showUnusedTerminals
                ? 'bg-amber-500/15 border-amber-500/50 text-amber-300'
                : 'bg-[#1a1c22] border-slate-800 text-slate-400 hover:text-slate-200'
            }`}
          >
            <span className="flex items-center gap-1.5">
              <Eye className="w-3.5 h-3.5" />
              <span>{isEn ? 'Highlight Unused Terminals' : 'إظهار الأطراف غير المستخدمة'}</span>
            </span>
            <span className="font-mono-num">{showUnusedTerminals ? 'ON' : 'OFF'}</span>
          </button>
        )}
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* MULTI-SELECT GROUP TOOLS */}
        {mode === 'edit' && selectedCompIds.length > 1 && (
          <div className="space-y-3 pb-4 border-b border-slate-800/80">
            <h3 className="text-sm font-bold text-sky-300">
              {isEn ? `${selectedCompIds.length} Symbols Selected` : `تحديد متعدد (${selectedCompIds.length} عناصر)`}
            </h3>
            <div className="grid grid-cols-4 gap-1.5">
              {[
                { id: 'left' as AlignAction, icon: AlignStartVertical, title: isEn ? 'Align Left' : 'محاذاة لليسار' },
                { id: 'centerH' as AlignAction, icon: AlignCenterVertical, title: isEn ? 'Align Center H' : 'توسيط أفقي' },
                { id: 'right' as AlignAction, icon: AlignEndVertical, title: isEn ? 'Align Right' : 'محاذاة لليمين' },
                { id: 'distH' as AlignAction, icon: AlignHorizontalSpaceAround, title: isEn ? 'Distribute H' : 'توزيع أفقي' },
                { id: 'top' as AlignAction, icon: AlignStartHorizontal, title: isEn ? 'Align Top' : 'محاذاة للأعلى' },
                { id: 'middleV' as AlignAction, icon: AlignCenterHorizontal, title: isEn ? 'Align Middle V' : 'توسيط عمودي' },
                { id: 'bottom' as AlignAction, icon: AlignEndHorizontal, title: isEn ? 'Align Bottom' : 'محاذاة للأسفل' },
                { id: 'distV' as AlignAction, icon: AlignVerticalSpaceAround, title: isEn ? 'Distribute V' : 'توزيع عمودي' },
              ].map((btn) => {
                const Icon = btn.icon;
                return (
                  <button
                    key={btn.id}
                    type="button"
                    title={btn.title}
                    onClick={() => onAlignSelected(btn.id)}
                    className="p-2 rounded-lg bg-[#1a1c22] hover:bg-slate-800 border border-slate-700 text-slate-200 flex items-center justify-center cursor-pointer"
                  >
                    <Icon className="w-4 h-4" />
                  </button>
                );
              })}
            </div>
            {regroupCheck.valid && onRegroupTerminals && (
              <button
                type="button"
                onClick={() => onRegroupTerminals(selectedCompIds)}
                className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-[#1d232b] hover:bg-[#252d38] border border-[#82cfa0]/45 text-[#82cfa0] text-xs font-bold cursor-pointer"
              >
                <Zap className="w-3.5 h-3.5" />
                <span>
                  {regroupCheck.targetType === 'source_3pn'
                    ? isEn
                      ? 'Group as 3-Phase + N (L1-L2-L3-N)'
                      : 'تجميع كأطراف ثلاثية + بارد (L1-L2-L3-N)'
                    : isEn
                      ? 'Group as 3-Phase Terminals (L1-L2-L3)'
                      : 'تجميع كأطراف ثلاثية الطور (L1-L2-L3)'}
                </span>
              </button>
            )}
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onCopySelected}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{isEn ? 'Copy Group' : 'نسخ المجموعة'}</span>
              </button>
              <button
                type="button"
                onClick={() => onDeleteComps(selectedCompIds)}
                className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-red-950/60 hover:bg-red-900/70 border border-red-800/60 text-red-300 text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{isEn ? 'Delete All' : 'حذف المحدد'}</span>
              </button>
            </div>
          </div>
        )}

        {/* SELECTED WIRE EDITOR (Number, Color, Type, Gauge, Route Reset, Add Junction) */}
        {selectedWire && (
          <div className="space-y-3 pb-4 border-b border-slate-800/80">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-100">
                {isEn ? 'Wire & Connection Editor' : 'تعديل السلك والتوصيل'}
              </h3>
              {mode === 'edit' && (
                <button
                  type="button"
                  onClick={() => onDeleteWire(selectedWire.id)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-red-950/60 hover:bg-red-900/70 border border-red-800/60 text-red-300 text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Delete' : 'حذف'}</span>
                </button>
              )}
            </div>

            {simState.running && (
              <div className="p-2.5 rounded-lg bg-[#1a1c22] border border-slate-800 flex items-center justify-between text-xs">
                <span className="text-slate-400">{isEn ? 'Live Potential:' : 'الجهد المباشر:'}</span>
                <span className="font-mono-num font-bold text-sky-300">
                  {getPotentialLabel(simState.wirePotentials[selectedWire.id], lang)}
                </span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {isEn ? 'Wire Number' : 'رقم / تسمية السلك'}
                </label>
                <input
                  type="text"
                  value={selectedWire.label ?? ''}
                  onChange={(e) => onUpdateWire(selectedWire.id, { label: e.target.value })}
                  placeholder="101 / L1-1"
                  className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono-num text-slate-100 focus:outline-none focus:border-sky-500"
                  dir="ltr"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                  {isEn ? 'Cross-Section' : 'مقطع السلك mm²'}
                </label>
                <select
                  value={selectedWire.gaugeMm2 ?? '1.5'}
                  onChange={(e) => onUpdateWire(selectedWire.id, { gaugeMm2: e.target.value })}
                  className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2 py-1.5 text-xs font-mono-num text-slate-100"
                >
                  {['0.75', '1.0', '1.5', '2.5', '4', '6', '10', '16', '25'].map((g) => (
                    <option key={g} value={g}>{g} mm²</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                {isEn ? 'Connection Type' : 'نوع التوصيل'}
              </label>
              <div className="grid grid-cols-3 gap-1">
                {(
                  [
                    { id: 'power', ar: 'قدرة', en: 'Power' },
                    { id: 'control', ar: 'تحكم', en: 'Control' },
                    { id: 'signal', ar: 'إشارة', en: 'Signal' },
                    { id: 'earth', ar: 'أرضي PE', en: 'Earth PE' },
                    { id: 'comm', ar: 'اتصال', en: 'Comm' },
                  ] as Array<{ id: WireKind; ar: string; en: string }>
                ).map((wt) => (
                  <button
                    key={wt.id}
                    type="button"
                    onClick={() => onUpdateWire(selectedWire.id, { wireType: wt.id })}
                    className={`py-1 rounded text-[11px] font-semibold border cursor-pointer ${
                      (selectedWire.wireType ?? 'control') === wt.id
                        ? 'bg-sky-600 border-sky-400 text-white'
                        : 'bg-[#090e18] border-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {isEn ? wt.en : wt.ar}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-300 mb-1.5">
                {isEn ? 'Wire Color' : 'لون السلك'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {WIRE_COLOR_SWATCHES.map((sw) => (
                  <button
                    key={sw.value || 'auto'}
                    type="button"
                    title={sw.labelAr}
                    onClick={() => onUpdateWire(selectedWire.id, { customColor: sw.value || undefined })}
                    className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                      (selectedWire.customColor ?? '') === sw.value
                        ? 'border-white scale-110'
                        : 'border-slate-700'
                    }`}
                    style={{ backgroundColor: sw.color }}
                  />
                ))}
              </div>
            </div>

            {mode === 'edit' && (
              <div className="flex items-center gap-1.5 pt-1">
                {onAddJunctionOnWire && (
                  <button
                    type="button"
                    onClick={() => onAddJunctionOnWire(selectedWire.id)}
                    className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-lg bg-sky-950/60 hover:bg-sky-900/70 border border-sky-700/60 text-sky-300 text-[11px] font-semibold cursor-pointer"
                  >
                    <GitBranch className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Add Junction' : 'إضافة نقطة تفرع'}</span>
                  </button>
                )}
                {selectedWire.waypoints.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onUpdateWire(selectedWire.id, { waypoints: [] })}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-semibold cursor-pointer"
                  >
                    {isEn ? 'Reset Route' : 'إعادة المسار'}
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {/* SELECTED CANVAS NOTE EDITOR */}
        {selectedNote && (
          <div className="space-y-3 pb-4 border-b border-slate-800/80">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-amber-300">
                {isEn ? 'Schematic Annotation' : 'ملاحظة هندسية على المخطط'}
              </h3>
              {mode === 'edit' && (
                <button
                  type="button"
                  onClick={() => onDeleteNote(selectedNote.id)}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-red-950/60 hover:bg-red-900/70 border border-red-800/60 text-red-300 text-xs font-semibold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Delete' : 'حذف'}</span>
                </button>
              )}
            </div>
            <textarea
              rows={3}
              value={selectedNote.text}
              onChange={(e) => onUpdateNote(selectedNote.id, { text: e.target.value })}
              className="w-full bg-[#090e18] border border-slate-700 rounded-lg p-2.5 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
            />
            <div>
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-slate-300">{isEn ? 'Font Size' : 'حجم الخط'}</span>
                <span className="font-mono-num text-amber-300">{selectedNote.fontSize ?? 12}px</span>
              </div>
              <input
                type="range"
                min={10}
                max={24}
                step={1}
                value={selectedNote.fontSize ?? 12}
                onChange={(e) => onUpdateNote(selectedNote.id, { fontSize: Number(e.target.value) })}
                className="w-full accent-amber-500"
              />
            </div>
          </div>
        )}

        {/* SELECTED COMPONENT: 3-TAB CONTEXT-SENSITIVE INSPECTOR */}
        {selectedComp && def && (
          <div className="space-y-3.5 pb-4 border-b border-slate-800/80">
            <div className="flex items-start gap-2.5">
              <div className="w-12 h-12 rounded bg-[#18191d] border border-[#262830] flex items-center justify-center shrink-0">
                <CoreSymbolIcon
                  type={selectedComp.type}
                  standard={standard}
                  accentColor="#82cfa0"
                  className="w-10 h-10"
                />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-1.5">
                  <div className="text-sm font-bold text-slate-100 truncate">
                    {isEn
                      ? selectedComp.params.customLabelEn || def.nameEn || def.shortAr
                      : selectedComp.params.customLabelAr || def.shortAr}
                  </div>
                  <span className="font-mono-num text-[11px] font-bold text-[#82cfa0] bg-[#1c1f26] border border-[#2c303b] px-1.5 py-0.5 rounded shrink-0">
                    {selectedComp.tag}
                  </span>
                </div>
                <div className="text-[11px] text-slate-400 truncate mt-0.5">
                  {CATEGORY_LABELS[def.category]?.label ?? def.category} · <span className="font-mono-num">{selectedComp.type}</span>
                </div>
                <div className="flex flex-wrap items-center gap-2 mt-1 text-[10px] font-mono-num text-slate-400 tabular-nums">
                  <span>{compSize.width}×{compSize.height}px</span>
                  <span>·</span>
                  <span>{compPins.length} {isEn ? 'pins' : 'طرف'}</span>
                  {(selectedComp.params.poles || def.defaultParams.poles) && (
                    <>
                      <span>·</span>
                      <span>{selectedComp.params.poles ?? def.defaultParams.poles}P</span>
                    </>
                  )}
                  {(selectedComp.params.noCount !== undefined || selectedComp.params.ncCount !== undefined) && (
                    <>
                      <span>·</span>
                      <span>{selectedComp.params.noCount ?? 0}NO/{selectedComp.params.ncCount ?? 0}NC</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* 3 Clean Separated Tabs: Electrical Specs | Graphical Symbol | Terminals */}
            <div className="grid grid-cols-3 gap-1 p-0.5 rounded-lg bg-[#090e18] border border-slate-800">
              <button
                type="button"
                onClick={() => setCompSubTab('electrical')}
                className={`py-1.5 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                  compSubTab === 'electrical' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isEn ? 'Electrical' : 'كهربائية'}
              </button>
              <button
                type="button"
                onClick={() => setCompSubTab('graphics')}
                className={`py-1.5 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                  compSubTab === 'graphics' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isEn ? 'Symbol' : 'الرمز 2D'}
              </button>
              <button
                type="button"
                onClick={() => setCompSubTab('terminals')}
                className={`py-1.5 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                  compSubTab === 'terminals' ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {isEn ? `Pins (${compPins.length})` : `الأطراف (${compPins.length})`}
              </button>
            </div>

            {/* ==================== TAB 1: CONTEXT-SENSITIVE ELECTRICAL PROPERTIES ==================== */}
            {compSubTab === 'electrical' && (
              <div className="space-y-3">
                {/* Editable Component Name & IEC Reference Tag */}
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      {isEn ? 'Component Name' : 'اسم المكون'}
                    </label>
                    <input
                      type="text"
                      value={
                        isEn
                          ? selectedComp.params.customLabelEn ?? def.nameEn ?? def.shortAr
                          : selectedComp.params.customLabelAr ?? def.shortAr
                      }
                      disabled={mode !== 'edit'}
                      onChange={(e) =>
                        onUpdateCompParams(
                          selectedComp.id,
                          isEn
                            ? { customLabelEn: e.target.value }
                            : { customLabelAr: e.target.value }
                        )
                      }
                      className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-100 disabled:opacity-70"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                      {isEn ? 'Reference Tag' : 'الرمز المرجعي'}
                    </label>
                    <input
                      type="text"
                      value={selectedComp.tag}
                      disabled={mode !== 'edit'}
                      onChange={(e) => onUpdateComp(selectedComp.id, { tag: e.target.value.toUpperCase() })}
                      className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2 py-1.5 text-xs font-mono-num text-slate-100 disabled:opacity-70"
                      dir="ltr"
                    />
                  </div>
                </div>
                {mode === 'edit' && def.linkableTag && linkableTags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {linkableTags.map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => onUpdateComp(selectedComp.id, { tag: t })}
                        className={`px-2 py-0.5 rounded text-[10.5px] font-mono-num border cursor-pointer ${
                          selectedComp.tag === t
                            ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                            : 'bg-slate-800/70 border-slate-700 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                )}

                {/* Grouped Three-Phase Terminal Controls (Phase Pitch & Ungroup to Individual Terminals) */}
                {canUngroupThreePhase(selectedComp) && (
                  <div className="p-2.5 rounded-lg bg-[#18191d] border border-[#262830] space-y-2">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-bold text-[#82cfa0]">
                        {isEn ? 'Grouped 3-Phase Terminals' : 'أطراف ثلاثية مجمعة (معزولة)'}
                      </span>
                      <span className="font-mono-num text-slate-400">
                        {selectedComp.params.pinSpacing ?? 40}px
                      </span>
                    </div>
                    <div>
                      <div className="text-[10.5px] text-slate-400 mb-1">
                        {isEn ? 'Phase Spacing' : 'تباعد الفازات'}
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {[20, 40, 60].map((sp) => (
                          <button
                            key={sp}
                            type="button"
                            disabled={mode !== 'edit'}
                            onClick={() => onUpdateCompParams(selectedComp.id, { pinSpacing: sp })}
                            className={`py-1 rounded text-[11px] font-mono-num font-bold border cursor-pointer disabled:opacity-60 ${
                              (selectedComp.params.pinSpacing ?? 40) === sp
                                ? 'bg-sky-600 border-sky-400 text-white'
                                : 'bg-[#090e18] border-slate-700 text-slate-300'
                            }`}
                          >
                            {sp}px
                          </button>
                        ))}
                      </div>
                    </div>
                    {mode === 'edit' && onUngroupTerminals && (
                      <button
                        type="button"
                        onClick={() => onUngroupTerminals(selectedComp.id)}
                        className="w-full py-1.5 px-2.5 rounded bg-[#22252e] hover:bg-[#2a2e39] border border-[#323644] text-slate-100 text-xs font-semibold cursor-pointer"
                      >
                        {isEn
                          ? 'Ungroup into Individual Phases (Keep Wires)'
                          : 'فصل إلى أطراف مستقلة (مع الحفاظ على الأسلاك)'}
                      </button>
                    )}
                  </div>
                )}

                {/* Direct Component Type Conversion in Electrical Inspector */}
                {mode === 'edit' && onReplaceComponent && (
                  <div className="p-2.5 rounded-lg bg-[#18191d] border border-[#262830] space-y-1.5">
                    <label className="block text-[11px] font-bold text-sky-300">
                      {isEn ? 'Convert Component Type' : 'تحويل نوع المكون (مع فحص التوصيلات)'}
                    </label>
                    <select
                      value={selectedComp.type}
                      onChange={(e) => onReplaceComponent(selectedComp.id, e.target.value as ComponentType)}
                      className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-100"
                    >
                      {REPLACEABLE_GROUPS.map((grp) => (
                        <optgroup key={grp.labelAr} label={isEn ? grp.labelEn : grp.labelAr}>
                          {grp.types.map((t) => (
                            <option key={t} value={t}>
                              {isEn ? COMPONENT_CATALOG[t]?.nameEn ?? COMPONENT_CATALOG[t]?.shortAr ?? t : COMPONENT_CATALOG[t]?.shortAr ?? t} ({t})
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                )}

                {/* Quick NO <-> NC Contact Switch when supported */}
                {mode === 'edit' && canSwapNoNc && onReplaceComponent && (
                  <button
                    type="button"
                    onClick={handleToggleNoNc}
                    className="w-full flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-indigo-950/60 hover:bg-indigo-900/70 border border-indigo-700/60 text-indigo-200 text-xs font-bold cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>
                      {selectedComp.type.endsWith('_no')
                        ? isEn
                          ? 'Convert Contact NO → NC'
                          : 'تحويل الملامس من مفتوح NO إلى مغلق NC'
                        : isEn
                          ? 'Convert Contact NC → NO'
                          : 'تحويل الملامس من مغلق NC إلى مفتوح NO'}
                    </span>
                  </button>
                )}

                {/* Common Manufacturer & Model (for industrial equipment) */}
                {mode === 'edit' && !selectedComp.type.startsWith('source_') && selectedComp.type !== 'junction_node' && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[10.5px] text-slate-400 mb-1">
                        {isEn ? 'Manufacturer' : 'الشركة المصنعة'}
                      </label>
                      <input
                        type="text"
                        value={selectedComp.params.manufacturer ?? ''}
                        onChange={(e) => onUpdateCompParams(selectedComp.id, { manufacturer: e.target.value })}
                        placeholder="Schneider / ABB"
                        className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2 py-1 text-xs text-slate-100"
                        dir="ltr"
                      />
                    </div>
                    <div>
                      <label className="block text-[10.5px] text-slate-400 mb-1">
                        {isEn ? 'Model' : 'الموديل'}
                      </label>
                      <input
                        type="text"
                        value={selectedComp.params.modelNumber ?? ''}
                        onChange={(e) => onUpdateCompParams(selectedComp.id, { modelNumber: e.target.value })}
                        placeholder="LC1D / iC60N"
                        className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2 py-1 text-xs font-mono-num text-slate-100"
                        dir="ltr"
                      />
                    </div>
                  </div>
                )}

                {/* 1. CONTACTOR-SPECIFIC FIELDS */}
                {isContactorType && (
                  <div className="p-2.5 rounded-xl bg-[#1a1c22] border border-slate-800 space-y-2.5">
                    <div className="text-[11px] font-bold text-emerald-400">
                      {isEn ? 'Contactor / Relay Specs' : 'مواصفات الكونتاكتور / المرحل'}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Rated V (Ue)' : 'الجهد المقنن (V)'}</label>
                        <input
                          type="number"
                          value={selectedComp.params.ratedVoltage ?? 400}
                          onChange={(e) => onUpdateCompParams(selectedComp.id, { ratedVoltage: Number(e.target.value) || 400 })}
                          className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-slate-100"
                          dir="ltr"
                        />
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Rated A (Ie)' : 'التيار المقنن (A)'}</label>
                        <input
                          type="number"
                          value={selectedComp.params.ratedCurrent ?? 25}
                          onChange={(e) => onUpdateCompParams(selectedComp.id, { ratedCurrent: Number(e.target.value) || 25 })}
                          className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-slate-100"
                          dir="ltr"
                        />
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Coil Voltage' : 'جهد الملف (V)'}</label>
                        <select
                          value={selectedComp.params.coilVoltage ?? 230}
                          onChange={(e) => onUpdateCompParams(selectedComp.id, { coilVoltage: Number(e.target.value) })}
                          className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-slate-100"
                        >
                          <option value={24}>24V</option>
                          <option value={110}>110V</option>
                          <option value={230}>230V</option>
                          <option value={400}>400V</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Coil AC/DC' : 'نوع الملف'}</label>
                        <div className="grid grid-cols-2 gap-1">
                          {(['AC', 'DC'] as const).map((ct) => (
                            <button
                              key={ct}
                              type="button"
                              onClick={() => onUpdateCompParams(selectedComp.id, { coilType: ct })}
                              className={`py-1 rounded text-[11px] font-bold border cursor-pointer ${
                                (selectedComp.params.coilType ?? 'AC') === ct
                                  ? 'bg-emerald-600 border-emerald-400 text-white'
                                  : 'bg-[#090e18] border-slate-700 text-slate-400'
                              }`}
                            >
                              {ct}
                            </button>
                          ))}
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'NO / NC Aux' : 'عدد NO / NC'}</label>
                        <div className="flex gap-1">
                          <input
                            type="number"
                            min={0}
                            max={6}
                            value={selectedComp.params.noCount ?? 1}
                            onChange={(e) => onUpdateCompParams(selectedComp.id, { noCount: Number(e.target.value) })}
                            className="w-1/2 bg-[#090e18] border border-slate-700 rounded px-1.5 py-1 text-xs font-mono-num text-slate-100"
                            title="NO"
                          />
                          <input
                            type="number"
                            min={0}
                            max={6}
                            value={selectedComp.params.ncCount ?? 1}
                            onChange={(e) => onUpdateCompParams(selectedComp.id, { ncCount: Number(e.target.value) })}
                            className="w-1/2 bg-[#090e18] border border-slate-700 rounded px-1.5 py-1 text-xs font-mono-num text-slate-100"
                            title="NC"
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Pick-up (ms)' : 'زمن اللقط (ms)'}</label>
                        <input
                          type="number"
                          min={5}
                          max={200}
                          value={selectedComp.params.operatingTimeMs ?? 20}
                          onChange={(e) => onUpdateCompParams(selectedComp.id, { operatingTimeMs: Number(e.target.value) || 20 })}
                          className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-slate-100"
                          dir="ltr"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 2. TIMER-SPECIFIC FIELDS */}
                {isTimerType && (
                  <div className="p-2.5 rounded-xl bg-[#1a1c22] border border-slate-800 space-y-2.5">
                    <div className="text-[11px] font-bold text-amber-400">
                      {isEn ? 'Timer Configuration' : 'خصائص المؤقت الزمني'}
                    </div>
                    {['timer_ton', 'timer_tof', 'timer_star_delta'].includes(selectedComp.type) && (
                      <>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Time Value' : 'قيمة الزمن'}</label>
                            <input
                              type="number"
                              min={0.1}
                              max={3600}
                              step={0.5}
                              value={selectedComp.params.delaySeconds ?? 5}
                              onChange={(e) =>
                                onUpdateCompParams(selectedComp.id, { delaySeconds: Math.max(0.1, Number(e.target.value) || 1) })
                              }
                              className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-amber-300 font-bold"
                              dir="ltr"
                            />
                          </div>
                          <div>
                            <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Time Unit' : 'وحدة الزمن'}</label>
                            <select
                              value={selectedComp.params.timeUnit ?? 's'}
                              onChange={(e) => onUpdateCompParams(selectedComp.id, { timeUnit: e.target.value as TimeUnit })}
                              className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-slate-100"
                            >
                              <option value="ms">ms (مللي ثانية)</option>
                              <option value="s">s (ثانية)</option>
                              <option value="min">min (دقيقة)</option>
                            </select>
                          </div>
                        </div>

                        {selectedComp.type === 'timer_star_delta' && (
                          <div>
                            <div className="flex items-center justify-between text-[11px] mb-1">
                              <span className="text-slate-300">{isEn ? 'Y→Δ Dead-Time' : 'زمن الأمان بين Y و Δ'}</span>
                              <span className="font-mono-num text-sky-300 font-bold">{selectedComp.params.deadTimeMs ?? 100} ms</span>
                            </div>
                            <input
                              type="range"
                              min={50}
                              max={500}
                              step={50}
                              value={selectedComp.params.deadTimeMs ?? 100}
                              onChange={(e) => onUpdateCompParams(selectedComp.id, { deadTimeMs: Number(e.target.value) })}
                              className="w-full accent-sky-500"
                            />
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Reset Mode' : 'إعادة الضبط'}</label>
                            <select
                              value={selectedComp.params.timerResetMode ?? 'AUTO'}
                              onChange={(e) =>
                                onUpdateCompParams(selectedComp.id, { timerResetMode: e.target.value as 'AUTO' | 'MANUAL' })
                              }
                              className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs text-slate-100"
                            >
                              <option value="AUTO">{isEn ? 'Auto on Power-Off' : 'تلقائي بفصل التغذية'}</option>
                              <option value="MANUAL">{isEn ? 'Manual Reset' : 'يدوي'}</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Coil Voltage' : 'جهد الملف'}</label>
                            <select
                              value={selectedComp.params.coilVoltage ?? 230}
                              onChange={(e) => onUpdateCompParams(selectedComp.id, { coilVoltage: Number(e.target.value) })}
                              className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-slate-100"
                            >
                              <option value={24}>24V DC/AC</option>
                              <option value={230}>230V AC</option>
                              <option value={400}>400V AC</option>
                            </select>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                )}

                {/* 3. OVERLOAD RELAY-SPECIFIC FIELDS */}
                {isOverloadType && (
                  <div className="p-2.5 rounded-xl bg-[#1a1c22] border border-slate-800 space-y-2.5">
                    <div className="text-[11px] font-bold text-red-400">
                      {isEn ? 'Thermal Overload Specs' : 'خصائص الأوفرلود الحراري'}
                    </div>
                    {selectedComp.type === 'overload_3p' && (
                      <>
                        <div>
                          <div className="flex items-center justify-between text-xs mb-1">
                            <span className="text-slate-300">{isEn ? 'Trip Current (Ir)' : 'تيار الفصل (Ir)'}</span>
                            <span className="font-mono-num text-red-400 font-bold">
                              {(selectedComp.params.tripCurrent ?? 5.0).toFixed(1)} A
                            </span>
                          </div>
                          <input
                            type="range"
                            min={selectedComp.params.currentRangeMin ?? 1}
                            max={selectedComp.params.currentRangeMax ?? 32}
                            step={0.5}
                            value={selectedComp.params.tripCurrent ?? 5.0}
                            onChange={(e) => onUpdateCompParams(selectedComp.id, { tripCurrent: Number(e.target.value) })}
                            className="w-full accent-red-500"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div>
                            <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Trip Class' : 'فئة الفصل (Class)'}</label>
                            <select
                              value={selectedComp.params.overloadClass ?? 10}
                              onChange={(e) =>
                                onUpdateCompParams(selectedComp.id, {
                                  overloadClass: Number(e.target.value) as OverloadTripClass,
                                })
                              }
                              className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-slate-100"
                            >
                              <option value={10}>Class 10 (سريع)</option>
                              <option value={20}>Class 20 (متوسط)</option>
                              <option value={30}>Class 30 (ثقيل)</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Reset Mode' : 'نمط إعادة الضبط'}</label>
                            <select
                              value={selectedComp.params.overloadResetMode ?? 'MANUAL'}
                              onChange={(e) =>
                                onUpdateCompParams(selectedComp.id, {
                                  overloadResetMode: e.target.value as 'MANUAL' | 'AUTO',
                                })
                              }
                              className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs text-slate-100"
                            >
                              <option value="MANUAL">{isEn ? 'Manual (H)' : 'يدوي (Manual)'}</option>
                              <option value="AUTO">{isEn ? 'Auto (A)' : 'تلقائي (Auto)'}</option>
                            </select>
                          </div>
                        </div>
                      </>
                    )}
                    <div className="text-[10.5px] text-slate-400">
                      {isEn
                        ? 'Auxiliary contacts: 95-96 (NC Trip) & 97-98 (NO Alarm).'
                        : 'الملامسات المساعدة القياسية: 95-96 (مغلق للفصل) و 97-98 (مفتوح للإنذار).'}
                    </div>
                  </div>
                )}

                {/* 4. CIRCUIT BREAKER-SPECIFIC FIELDS */}
                {isBreakerType && (
                  <div className="p-2.5 rounded-xl bg-[#1a1c22] border border-slate-800 space-y-2.5">
                    <div className="text-[11px] font-bold text-red-400">
                      {isEn ? 'Circuit Breaker Protection Specs' : 'مواصفات القاطع الكهربائي'}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Breaker Type' : 'نوع القاطع'}</label>
                        <select
                          value={
                            selectedComp.params.breakerType ??
                            (selectedComp.type === 'mccb_3p' ? 'MCCB' : selectedComp.type === 'rccb_4p' ? 'RCCB' : 'MCB')
                          }
                          onChange={(e) =>
                            onUpdateCompParams(selectedComp.id, { breakerType: e.target.value as BreakerKind })
                          }
                          className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-slate-100"
                        >
                          <option value="MCB">MCB</option>
                          <option value="MCCB">MCCB</option>
                          <option value="RCCB">RCCB</option>
                          <option value="MPCB">MPCB</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Rated In (A)' : 'التيار المقنن In (A)'}</label>
                        <input
                          type="number"
                          min={1}
                          max={1600}
                          value={
                            selectedComp.params.ratedCurrent ??
                            (selectedComp.type === 'mccb_3p' ? 100 : selectedComp.type === 'mcb_3p' ? 32 : 10)
                          }
                          onChange={(e) =>
                            onUpdateCompParams(selectedComp.id, { ratedCurrent: Math.max(1, Number(e.target.value) || 16) })
                          }
                          className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-sky-300 font-bold"
                          dir="ltr"
                        />
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Trip Curve' : 'منحنى الفصل'}</label>
                        <select
                          value={selectedComp.params.tripCurve ?? 'C'}
                          onChange={(e) =>
                            onUpdateCompParams(selectedComp.id, { tripCurve: e.target.value as TripCurve })
                          }
                          className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-slate-100"
                        >
                          <option value="B">Curve B (3–5×In)</option>
                          <option value="C">Curve C (5–10×In)</option>
                          <option value="D">Curve D (10–20×In)</option>
                          <option value="K">Curve K (Motor)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Breaking Icu (kA)' : 'سعة القطع Icu (kA)'}</label>
                        <input
                          type="number"
                          min={3}
                          max={100}
                          value={selectedComp.params.breakingCapacityKa ?? (selectedComp.type === 'mccb_3p' ? 36 : 10)}
                          onChange={(e) =>
                            onUpdateCompParams(selectedComp.id, { breakingCapacityKa: Number(e.target.value) || 10 })
                          }
                          className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-slate-100"
                          dir="ltr"
                        />
                      </div>
                    </div>
                    {selectedComp.type === 'rccb_4p' && (
                      <div>
                        <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Sensitivity IΔn (mA)' : 'حساسية التسريب IΔn (mA)'}</label>
                        <select
                          value={selectedComp.params.residualCurrentMa ?? 30}
                          onChange={(e) => onUpdateCompParams(selectedComp.id, { residualCurrentMa: Number(e.target.value) })}
                          className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-rose-300"
                        >
                          <option value={30}>30 mA (حماية أشخاص)</option>
                          <option value={100}>100 mA (حماية حريق)</option>
                          <option value={300}>300 mA (رئيسي)</option>
                        </select>
                      </div>
                    )}
                    {mode === 'sim' && runtime?.breakerTripped && onResetBreaker && (
                      <button
                        type="button"
                        onClick={() => onResetBreaker(selectedComp.id)}
                        className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
                      >
                        {isEn ? 'Reset Tripped Breaker' : 'إعادة تفعيل القاطع المفصول'}
                      </button>
                    )}
                  </div>
                )}

                {/* 5. SOFT STARTER-SPECIFIC FIELDS */}
                {selectedComp.type === 'soft_starter' && (
                  <div className="p-2.5 rounded-xl bg-[#1a1c22] border border-slate-800 space-y-2">
                    <div className="text-[11px] font-bold text-sky-400">
                      {isEn ? 'Soft Starter Ramp Settings' : 'إعدادات البادئ الناعم'}
                    </div>
                    <div className="grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">{isEn ? 'Ramp Up (s)' : 'تسارع (s)'}</label>
                        <input
                          type="number"
                          min={1}
                          max={30}
                          value={selectedComp.params.rampUpSeconds ?? 4}
                          onChange={(e) => onUpdateCompParams(selectedComp.id, { rampUpSeconds: Number(e.target.value) || 4 })}
                          className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">{isEn ? 'Ramp Dn (s)' : 'تباطؤ (s)'}</label>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          value={selectedComp.params.rampDownSeconds ?? 3}
                          onChange={(e) => onUpdateCompParams(selectedComp.id, { rampDownSeconds: Number(e.target.value) || 0 })}
                          className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-slate-100"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-1">{isEn ? 'Init V%' : 'جهد بدء%'}</label>
                        <input
                          type="number"
                          min={25}
                          max={80}
                          value={selectedComp.params.initialVoltagePct ?? 40}
                          onChange={(e) => onUpdateCompParams(selectedComp.id, { initialVoltagePct: Number(e.target.value) || 40 })}
                          className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-sky-300"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 6. ATS SWITCH-SPECIFIC FIELDS */}
                {selectedComp.type === 'ats_switch' && (
                  <div className="p-2.5 rounded-xl bg-[#1a1c22] border border-slate-800 space-y-2.5">
                    <div className="text-[11px] font-bold text-amber-400">
                      {isEn ? 'ATS Transfer Controller' : 'إعدادات التحويل التلقائي ATS'}
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {(['AUTO', 'MAINS_ONLY', 'GEN_ONLY'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => onUpdateCompParams(selectedComp.id, { atsMode: m })}
                          className={`py-1 rounded text-[10px] font-bold border cursor-pointer ${
                            (selectedComp.params.atsMode ?? 'AUTO') === m
                              ? 'bg-amber-500 text-slate-950 border-amber-300'
                              : 'bg-[#090e18] border-slate-700 text-slate-400'
                          }`}
                        >
                          {m === 'AUTO' ? 'AUTO' : m === 'MAINS_ONLY' ? 'MAINS' : 'GEN'}
                        </button>
                      ))}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Priority' : 'الأولوية'}</label>
                        <select
                          value={selectedComp.params.atsPriority ?? 'MAINS'}
                          onChange={(e) => onUpdateCompParams(selectedComp.id, { atsPriority: e.target.value as 'MAINS' | 'GEN' })}
                          className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs text-slate-100"
                        >
                          <option value="MAINS">{isEn ? 'Mains Grid' : 'الشبكة العمومية'}</option>
                          <option value="GEN">{isEn ? 'Generator' : 'المولد الاحتياطي'}</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Delay (s)' : 'زمن التحويل (s)'}</label>
                        <input
                          type="number"
                          min={0.5}
                          max={30}
                          step={0.5}
                          value={selectedComp.params.atsTransferDelay ?? 3}
                          onChange={(e) => onUpdateCompParams(selectedComp.id, { atsTransferDelay: Number(e.target.value) || 3 })}
                          className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-amber-300"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 7. GENERATOR / TRANSFORMER / BATTERY / ELECTRONICS */}
                {selectedComp.type === 'gen_3p' && (
                  <div className="p-2.5 rounded-xl bg-[#1a1c22] border border-slate-800 space-y-2">
                    <div className="text-[11px] font-bold text-emerald-400">{isEn ? 'Generator Control' : 'تحكم المولد 3~'}</div>
                    <div className="grid grid-cols-3 gap-1">
                      {(['RUN', 'AUTO', 'STOP'] as const).map((gm) => (
                        <button
                          key={gm}
                          type="button"
                          onClick={() => onUpdateCompParams(selectedComp.id, { generatorMode: gm })}
                          className={`py-1.5 rounded text-xs font-bold border cursor-pointer ${
                            (selectedComp.params.generatorMode ?? 'RUN') === gm
                              ? gm === 'STOP'
                                ? 'bg-red-600 border-red-400 text-white'
                                : 'bg-emerald-600 border-emerald-400 text-white'
                              : 'bg-[#090e18] border-slate-700 text-slate-400'
                          }`}
                        >
                          {gm}
                        </button>
                      ))}
                    </div>
                    <div>
                      <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Rating (kVA)' : 'القدرة (kVA)'}</label>
                      <input
                        type="number"
                        min={5}
                        max={2000}
                        value={selectedComp.params.generatorKva ?? 50}
                        onChange={(e) => onUpdateCompParams(selectedComp.id, { generatorKva: Number(e.target.value) || 50 })}
                        className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-slate-100"
                      />
                    </div>
                  </div>
                )}

                {selectedComp.type === 'transformer_1p' && (
                  <div className="grid grid-cols-2 gap-2 p-2.5 rounded-xl bg-[#1a1c22] border border-slate-800">
                    <div>
                      <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Primary (V)' : 'الابتدائي (V)'}</label>
                      <input
                        type="number"
                        value={selectedComp.params.transformerPrimaryV ?? 400}
                        onChange={(e) => onUpdateCompParams(selectedComp.id, { transformerPrimaryV: Number(e.target.value) || 400 })}
                        className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-slate-100"
                      />
                    </div>
                    <div>
                      <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Secondary (V)' : 'الثانوي (V)'}</label>
                      <input
                        type="number"
                        value={selectedComp.params.transformerSecondaryV ?? 230}
                        onChange={(e) => onUpdateCompParams(selectedComp.id, { transformerSecondaryV: Number(e.target.value) || 230 })}
                        className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-slate-100"
                      />
                    </div>
                  </div>
                )}

                {selectedComp.type === 'resistor_1p' && (
                  <div className="p-2.5 rounded-xl bg-[#1a1c22] border border-slate-800">
                    <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Resistance (Ω)' : 'قيمة المقاومة (أوم Ω)'}</label>
                    <input
                      type="number"
                      min={1}
                      max={1000000}
                      value={selectedComp.params.resistanceOhm ?? 1000}
                      onChange={(e) => onUpdateCompParams(selectedComp.id, { resistanceOhm: Math.max(1, Number(e.target.value) || 1000) })}
                      className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-pink-300 font-bold"
                      dir="ltr"
                    />
                  </div>
                )}

                {selectedComp.type === 'capacitor_1p' && (
                  <div className="p-2.5 rounded-xl bg-[#1a1c22] border border-slate-800">
                    <label className="block text-[10.5px] text-slate-400 mb-1">{isEn ? 'Capacitance (µF)' : 'سعة المكثف (µF)'}</label>
                    <input
                      type="number"
                      min={1}
                      max={100000}
                      value={selectedComp.params.capacitanceUf ?? 100}
                      onChange={(e) => onUpdateCompParams(selectedComp.id, { capacitanceUf: Math.max(1, Number(e.target.value) || 100) })}
                      className="w-full bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono-num text-sky-300 font-bold"
                      dir="ltr"
                    />
                  </div>
                )}

                {/* Lamp Color */}
                {selectedComp.type === 'lamp' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      {isEn ? 'Indicator Lamp Color' : 'لون مصباح الإشارة'}
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {LAMP_COLOR_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => onUpdateCompParams(selectedComp.id, { lampColor: opt.value })}
                          className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs border cursor-pointer ${
                            (selectedComp.params.lampColor ?? 'green') === opt.value
                              ? 'bg-slate-800 border-sky-400 text-white'
                              : 'bg-[#090e18] border-slate-800 text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          <span className={`w-2.5 h-2.5 rounded-full ${opt.dot}`} />
                          <span className="truncate">{isEn ? opt.labelEn : opt.labelAr}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* VFD Frequency */}
                {selectedComp.type === 'vfd_drive' && (
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-300 font-semibold">{isEn ? 'Output Frequency (Hz)' : 'تردد الخرج (Hz)'}</span>
                      <span className="font-mono-num text-emerald-400 font-bold">
                        {selectedComp.params.vfdFrequencyHz ?? 50} Hz
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5}
                      max={60}
                      step={1}
                      value={selectedComp.params.vfdFrequencyHz ?? 50}
                      onChange={(e) => onUpdateCompParams(selectedComp.id, { vfdFrequencyHz: Number(e.target.value) })}
                      className="w-full accent-emerald-500"
                    />
                  </div>
                )}

                {/* PLC Program */}
                {selectedComp.type === 'plc_unit' && (
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1">
                      {isEn ? 'PLC Ladder Logic' : 'برنامج منطق الـ PLC'}
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['DIRECT', 'AND', 'OR', 'LATCH'] as const).map((p) => (
                        <button
                          key={p}
                          type="button"
                          onClick={() => onUpdateCompParams(selectedComp.id, { plcProgram: p })}
                          className={`py-1.5 rounded-lg text-xs font-bold font-mono-num border cursor-pointer ${
                            (selectedComp.params.plcProgram ?? 'DIRECT') === p
                              ? 'bg-cyan-500/20 border-cyan-400 text-cyan-300'
                              : 'bg-[#090e18] border-slate-800 text-slate-400'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Counter Preset */}
                {selectedComp.type === 'counter_up' && (
                  <div>
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-300 font-semibold">{isEn ? 'Count Preset' : 'عدد النبضات المستهدف'}</span>
                      <span className="font-mono-num text-amber-400 font-bold">{selectedComp.params.countTarget ?? 3}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={20}
                      step={1}
                      value={selectedComp.params.countTarget ?? 3}
                      onChange={(e) => onUpdateCompParams(selectedComp.id, { countTarget: Number(e.target.value) })}
                      className="w-full accent-amber-500"
                    />
                  </div>
                )}

                {/* Motor Rated Current & Power */}
                {['motor_3p', 'motor_3p_6', 'motor_1p'].includes(selectedComp.type) && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        {isEn ? 'Rated Current (A)' : 'التيار المقنن (A)'}
                      </label>
                      <input
                        type="number"
                        step={0.1}
                        min={0.5}
                        max={200}
                        value={selectedComp.params.ratedCurrent ?? 4.14}
                        onChange={(e) =>
                          onUpdateCompParams(selectedComp.id, { ratedCurrent: Number(e.target.value) || 4.14 })
                        }
                        className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2.5 py-1 text-xs font-mono-num text-slate-100"
                        dir="ltr"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-slate-400 mb-1">
                        {isEn ? 'Power (kW)' : 'القدرة (kW)'}
                      </label>
                      <input
                        type="number"
                        step={0.25}
                        min={0.25}
                        max={250}
                        value={selectedComp.params.ratedPowerKw ?? 2.2}
                        onChange={(e) =>
                          onUpdateCompParams(selectedComp.id, { ratedPowerKw: Number(e.target.value) || 2.2 })
                        }
                        className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2.5 py-1 text-xs font-mono-num text-slate-100"
                        dir="ltr"
                      />
                    </div>
                  </div>
                )}

                {/* Sensor Mode & Setpoint */}
                {['sensor_inductive', 'sensor_capacitive', 'sensor_photo', 'float_switch', 'pressure_switch', 'thermostat'].includes(
                  selectedComp.type
                ) && (
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-1.5">
                      {(['NO', 'NC'] as const).map((m) => (
                        <button
                          key={m}
                          type="button"
                          onClick={() => onUpdateCompParams(selectedComp.id, { sensorMode: m })}
                          className={`py-1.5 rounded-lg text-xs font-bold font-mono-num border cursor-pointer ${
                            (selectedComp.params.sensorMode ?? 'NO') === m
                              ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                              : 'bg-[#090e18] border-slate-800 text-slate-400'
                          }`}
                        >
                          {m}
                        </button>
                      ))}
                    </div>
                    {['float_switch', 'pressure_switch', 'thermostat'].includes(selectedComp.type) && (
                      <div>
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="text-slate-300">{isEn ? 'Setpoint' : 'نقطة التفعيل'}</span>
                          <span className="font-mono-num text-sky-300 font-bold">
                            {selectedComp.params.setpoint ?? 50} {selectedComp.params.unit}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={selectedComp.type === 'pressure_switch' ? 1 : 10}
                          max={selectedComp.type === 'pressure_switch' ? 12 : 100}
                          step={selectedComp.type === 'pressure_switch' ? 0.5 : 5}
                          value={selectedComp.params.setpoint ?? 50}
                          onChange={(e) => onUpdateCompParams(selectedComp.id, { setpoint: Number(e.target.value) })}
                          className="w-full accent-sky-500"
                        />
                      </div>
                    )}
                  </div>
                )}

                {/* SIM MODE QUICK ACTIONS */}
                {mode === 'sim' && runtime && (
                  <div className="space-y-2 pt-1">
                    {['overload_3p', 'overload_nc', 'overload_no'].includes(selectedComp.type) && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onTriggerOverloadTest(selectedComp.tag)}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-bold cursor-pointer"
                        >
                          <AlertTriangle className="w-3.5 h-3.5" />
                          <span>TEST</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => onResetOverload(selectedComp.tag)}
                          className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          <span>RESET</span>
                        </button>
                      </div>
                    )}
                    {selectedComp.type === 'selector_3p' && (
                      <div className="grid grid-cols-3 gap-1.5">
                        {[
                          { pos: 1, label: isEn ? 'MAN' : 'يدوي (M)' },
                          { pos: 0, label: isEn ? 'OFF' : 'إيقاف (0)' },
                          { pos: 2, label: isEn ? 'AUTO' : 'أوتوماتيك' },
                        ].map((opt) => (
                          <button
                            key={opt.pos}
                            type="button"
                            onClick={() => onUpdateCompParams(selectedComp.id, { position: opt.pos })}
                            className={`py-1.5 rounded-lg text-xs font-bold border cursor-pointer ${
                              (selectedComp.params.position ?? 0) === opt.pos
                                ? 'bg-sky-600 border-sky-400 text-white'
                                : 'bg-[#090e18] border-slate-700 text-slate-400 hover:text-white'
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {onInspectInLibrary && (
                  <button
                    type="button"
                    onClick={() => onInspectInLibrary(selectedComp)}
                    className="w-full py-2 px-3 rounded-lg bg-sky-950/60 hover:bg-sky-900/70 border border-sky-700/60 text-sky-300 text-xs font-semibold cursor-pointer"
                  >
                    {isEn ? 'Inspect Datasheet & Photo in Library' : 'عرض البطاقة الفنية والصورة المرجعية بالمكتبة'}
                  </button>
                )}
              </div>
            )}

            {/* ==================== TAB 2: GRAPHICAL SYMBOL EDITING (DECOUPLED FROM SOLVER) ==================== */}
            {compSubTab === 'graphics' && (
              <div className="space-y-3">
                <div className="text-[10.5px] text-slate-400 bg-[#090e18] border border-slate-800 rounded-lg p-2">
                  {isEn
                    ? 'Visual changes (scale, rotation, color, labels) are strictly separated from electrical simulation logic.'
                    : 'التعديلات الرسومية (الحجم، التدوير، اللون، النصوص) مفصولة تماماً عن السلوك الكهربائي للمحاكاة.'}
                </div>

                {/* Scale Slider */}
                <div>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="text-slate-300 font-semibold">{isEn ? 'Symbol Scale' : 'حجم الرمز 2D'}</span>
                    <button
                      type="button"
                      onClick={() => onUpdateComp(selectedComp.id, { scale: 1 })}
                      className="font-mono-num text-sky-400 hover:underline cursor-pointer"
                    >
                      {Math.round((selectedComp.scale ?? 1) * 100)}%
                    </button>
                  </div>
                  <input
                    type="range"
                    min={0.6}
                    max={1.6}
                    step={0.1}
                    disabled={mode !== 'edit'}
                    value={selectedComp.scale ?? 1}
                    onChange={(e) => onUpdateComp(selectedComp.id, { scale: Number(e.target.value) })}
                    className="w-full accent-sky-500"
                  />
                </div>

                {/* Rotation & Flip */}
                {mode === 'edit' && (
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-1.5">
                      <span>{isEn ? 'Rotate & Mirror' : 'تدوير وعكس الرمز'}</span>
                      <span className="font-mono-num text-sky-400">{selectedComp.rotation ?? 0}°</span>
                    </div>
                    <div className="grid grid-cols-6 gap-1">
                      {([0, 90, 180, 270] as const).map((deg) => (
                        <button
                          key={deg}
                          type="button"
                          onClick={() => onUpdateComp(selectedComp.id, { rotation: deg })}
                          className={`py-1.5 rounded text-[10.5px] font-mono-num font-bold border cursor-pointer ${
                            (selectedComp.rotation ?? 0) === deg
                              ? 'bg-sky-600 border-sky-400 text-white'
                              : 'bg-[#090e18] border-slate-700 text-slate-300'
                          }`}
                        >
                          {deg}°
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={() => onUpdateComp(selectedComp.id, { flipX: !selectedComp.flipX })}
                        className={`py-1.5 rounded border flex items-center justify-center cursor-pointer ${
                          selectedComp.flipX ? 'bg-sky-600 border-sky-400 text-white' : 'bg-[#090e18] border-slate-700 text-slate-300'
                        }`}
                      >
                        <FlipHorizontal2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateComp(selectedComp.id, { flipY: !selectedComp.flipY })}
                        className={`py-1.5 rounded border flex items-center justify-center cursor-pointer ${
                          selectedComp.flipY ? 'bg-sky-600 border-sky-400 text-white' : 'bg-[#090e18] border-slate-700 text-slate-300'
                        }`}
                      >
                        <FlipVertical2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const nextRot = (((selectedComp.rotation ?? 0) + 90) % 360) as 0 | 90 | 180 | 270;
                        onUpdateComp(selectedComp.id, { rotation: nextRot });
                      }}
                      className="mt-1.5 w-full py-1.5 rounded-lg bg-[#1a1c22] hover:bg-slate-800 border border-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                    >
                      <RotateCw className="w-3.5 h-3.5 text-sky-400" />
                      <span>{isEn ? 'Rotate +90° (R)' : 'تدوير +90 درجة (R)'}</span>
                    </button>
                  </div>
                )}

                {/* Symbol Stroke Color */}
                <div>
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-300 mb-1.5">
                    <Palette className="w-3.5 h-3.5 text-sky-400" />
                    <span>{isEn ? 'Symbol Stroke Color' : 'لون خط الرمز'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    {GRAPHIC_COLOR_SWATCHES.map((sw) => (
                      <button
                        key={sw.value || 'default'}
                        type="button"
                        title={sw.labelAr}
                        onClick={() => onUpdateComp(selectedComp.id, { customColor: sw.value || undefined })}
                        className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                          (selectedComp.customColor ?? '') === sw.value
                            ? 'border-white scale-110'
                            : 'border-slate-700'
                        }`}
                        style={{ backgroundColor: sw.color }}
                      />
                    ))}
                  </div>
                </div>

                {/* Custom Subtitle on Schematic */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300 mb-1">
                    {isEn ? 'Schematic Subtitle / Note' : 'نص إضافي أسفل الرمز'}
                  </label>
                  <input
                    type="text"
                    value={selectedComp.customSubtitle ?? ''}
                    onChange={(e) => onUpdateComp(selectedComp.id, { customSubtitle: e.target.value })}
                    placeholder="e.g. Main Pump / 5.5kW"
                    className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
                  />
                </div>

                {/* Dimensions & Pitch */}
                <div className="p-2.5 rounded-lg bg-[#18191d] border border-[#262830] space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-semibold">{isEn ? 'Component Dimensions' : 'أبعاد الرمز'}</span>
                    <span className="font-mono-num text-[#82cfa0] tabular-nums">
                      {compSize.width} × {compSize.height} px ({Math.round(compSize.width / 2)} × {Math.round(compSize.height / 2)} mm)
                    </span>
                  </div>
                  {(selectedComp.type === 'source_3p' || selectedComp.type === 'source_3pn') && mode === 'edit' && (
                    <div>
                      <div className="text-[10.5px] text-slate-400 mb-1">{isEn ? 'Phase Terminal Spacing' : 'تباعد أطراف الفازات'}</div>
                      <div className="grid grid-cols-3 gap-1">
                        {[20, 40, 60].map((sp) => (
                          <button
                            key={sp}
                            type="button"
                            onClick={() => onUpdateCompParams(selectedComp.id, { pinSpacing: sp })}
                            className={`py-1 rounded text-[11px] font-mono-num font-bold border cursor-pointer ${
                              (selectedComp.params.pinSpacing ?? 40) === sp
                                ? 'bg-sky-600 border-sky-400 text-white'
                                : 'bg-[#090e18] border-slate-700 text-slate-300'
                            }`}
                          >
                            {sp}px
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Replace Component (Preserves Compatible Wires!) */}
                {mode === 'edit' && onReplaceComponent && (
                  <div className="p-2.5 rounded-xl bg-[#1a1c22] border border-slate-800 space-y-1.5">
                    <label className="block text-[11px] font-bold text-sky-300">
                      {isEn ? 'Convert Component Type' : 'تحويل نوع المكون (مع فحص الأسلاك)'}
                    </label>
                    <select
                      value={selectedComp.type}
                      onChange={(e) => onReplaceComponent(selectedComp.id, e.target.value as ComponentType)}
                      className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2 py-1.5 text-xs text-slate-100"
                    >
                      {REPLACEABLE_GROUPS.map((grp) => (
                        <optgroup key={grp.labelAr} label={isEn ? grp.labelEn : grp.labelAr}>
                          {grp.types.map((t) => (
                            <option key={t} value={t}>
                              {isEn ? COMPONENT_CATALOG[t]?.nameEn ?? COMPONENT_CATALOG[t]?.shortAr ?? t : COMPONENT_CATALOG[t]?.shortAr ?? t} ({t})
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                  </div>
                )}

                {/* Edit in Component Editor */}
                {onOpenComponentEditor && (
                  <button
                    type="button"
                    onClick={() => onOpenComponentEditor(selectedComp)}
                    className="w-full flex items-center justify-center gap-1.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                  >
                    <Wrench className="w-3.5 h-3.5 text-amber-400" />
                    <span>{isEn ? 'Customize in Component Editor' : 'تخصيص في محرر المكونات'}</span>
                  </button>
                )}

                {/* Duplicate & Delete */}
                {mode === 'edit' && (
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onDuplicateComp(selectedComp)}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Duplicate' : 'تكرار'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteComps([selectedComp.id])}
                      className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg bg-red-950/60 hover:bg-red-900/70 border border-red-800/60 text-red-300 text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>{isEn ? 'Delete' : 'حذف'}</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* ==================== TAB 3: TERMINALS & PINS ==================== */}
            {compSubTab === 'terminals' && (
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[11px] text-slate-400">
                    {isEn ? 'Rename pins, adjust position, or inspect live voltage.' : 'عدّل أرقام الأطراف وافحص التوصيلات والجهد المباشر.'}
                  </p>
                  {mode === 'edit' && selectedComp.type === 'generic_symbol' && (
                    <button
                      type="button"
                      onClick={() => {
                        const curr = selectedComp.params.customPins ?? compPins;
                        const idx = curr.length + 1;
                        onUpdateCompParams(selectedComp.id, {
                          customPins: [
                            ...curr,
                            { id: `AUX${idx}`, label: `${idx}`, dx: idx % 2 === 0 ? 40 : -40, dy: 40, labelSide: 'right' },
                          ],
                        });
                      }}
                      className="shrink-0 inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-600 hover:bg-sky-500 text-white text-[10.5px] font-bold cursor-pointer"
                    >
                      <Plus className="w-3 h-3" />
                      <span>{isEn ? 'Pin' : 'طرف'}</span>
                    </button>
                  )}
                </div>

                {compPins.length === 0 ? (
                  <div className="text-xs text-slate-500 p-3 rounded-lg bg-[#090e18] border border-slate-800">
                    {isEn ? 'No electrical wire terminals on this actuator.' : 'هذا العنصر ميكانيكي ولا يحتوي على أطراف أسلاك.'}
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {compPins.map((pin) => {
                      const labelVal = selectedComp.customPinLabels?.[pin.id] ?? pin.label;
                      const targets = pinConnections[pin.id] ?? [];
                      const pots = simState.pinPotentials[`${selectedComp.id}:${pin.id}`];
                      return (
                        <div key={pin.id} className="p-2 rounded-lg bg-[#1a1c22] border border-slate-800 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`w-2 h-2 rounded-full ${
                                  targets.length > 0 ? 'bg-sky-400' : 'bg-amber-500'
                                }`}
                              />
                              <input
                                type="text"
                                value={labelVal}
                                disabled={mode !== 'edit'}
                                onChange={(e) =>
                                  onUpdateComp(selectedComp.id, {
                                    customPinLabels: {
                                      ...(selectedComp.customPinLabels ?? {}),
                                      [pin.id]: e.target.value,
                                    },
                                  })
                                }
                                className="w-16 bg-[#090e18] border border-slate-700 rounded px-1.5 py-0.5 text-xs font-mono-num font-bold text-sky-300 disabled:opacity-75"
                                dir="ltr"
                              />
                            </div>
                            <span
                              className={`text-[10.5px] font-mono-num ${
                                simState.running
                                  ? 'text-emerald-300'
                                  : targets.length > 0
                                    ? 'text-sky-300'
                                    : 'text-amber-400'
                              }`}
                            >
                              {simState.running
                                ? formatPinVoltage(pots, lang)
                                : targets.length > 0
                                  ? isEn
                                    ? 'Connected'
                                    : 'متصل'
                                  : isEn
                                    ? 'Unused'
                                    : 'غير مستخدم'}
                            </span>
                          </div>
                          {targets.length > 0 && (
                            <div className="text-[10px] font-mono-num text-slate-400 truncate" dir="ltr">
                              → {targets.join(', ')}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* ==================== CIRCUIT DIAGNOSTICS & ERRORS ==================== */}
        {diagnostics.length > 0 && (
          <div className="space-y-2 pb-4 border-b border-slate-800/80">
            <div className="flex items-center justify-between text-xs font-bold">
              <span className="flex items-center gap-1.5 text-slate-200">
                {errorDiags.length > 0 ? (
                  <AlertCircle className="w-3.5 h-3.5 text-red-400" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                )}
                <span>{isEn ? 'Circuit Diagnostics' : 'تشخيص أخطاء الدائرة'}</span>
              </span>
              <span className="font-mono-num text-[11px] text-slate-400">
                {errorDiags.length}E · {warnDiags.length}W
              </span>
            </div>
            <div className="space-y-1.5 max-h-48 overflow-y-auto">
              {diagnostics.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => {
                    if (d.compId) onSelectComp(d.compId);
                  }}
                  className={`w-full text-start p-2 rounded-lg border text-[11px] transition-colors cursor-pointer ${
                    d.severity === 'error'
                      ? 'bg-red-950/50 border-red-700/70 text-red-200 hover:bg-red-950/80'
                      : d.severity === 'warning'
                        ? 'bg-amber-950/40 border-amber-700/60 text-amber-200 hover:bg-amber-950/70'
                        : 'bg-slate-900/70 border-slate-800 text-slate-300'
                  }`}
                >
                  <div className="font-bold">{isEn ? d.titleEn : d.titleAr}</div>
                  <div className="text-[10.5px] opacity-85 mt-0.5 leading-snug">{isEn ? d.detailEn : d.detailAr}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* ==================== LIVE CONTROL DECK (SIMULATION MODE) ==================== */}
        {mode === 'sim' && (
          <div className="space-y-4">
            {liveGens.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                  <Power className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{isEn ? 'Generators Control' : 'التحكم بالمولدات'}</span>
                </div>
                {liveGens.map((g) => (
                  <div key={g.id} className="p-2.5 rounded-lg bg-[#1a1c22] border border-slate-800 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-num font-bold text-slate-100">{g.tag}</span>
                      <span className="font-mono-num text-emerald-400">{g.params.generatorMode ?? 'RUN'}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-1">
                      {(['RUN', 'AUTO', 'STOP'] as const).map((gm) => (
                        <button
                          key={gm}
                          type="button"
                          onClick={() => onUpdateCompParams(g.id, { generatorMode: gm })}
                          className={`py-1 rounded text-[10.5px] font-bold border cursor-pointer ${
                            (g.params.generatorMode ?? 'RUN') === gm
                              ? 'bg-emerald-600 border-emerald-400 text-white'
                              : 'bg-slate-900 border-slate-700 text-slate-400'
                          }`}
                        >
                          {gm}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {liveAts.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                  <Zap className="w-3.5 h-3.5 text-amber-400" />
                  <span>{isEn ? 'ATS Transfer Status' : 'حالة التحويل التلقائي ATS'}</span>
                </div>
                {liveAts.map((a) => {
                  const st = simState.compState[a.id];
                  return (
                    <div key={a.id} className="p-2.5 rounded-lg bg-[#1a1c22] border border-slate-800 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-mono-num font-bold text-slate-100">{a.tag}</span>
                        <span className="font-mono-num font-bold text-amber-400">
                          {st?.atsActiveSource ?? 'OFF'}
                          {st?.atsCountdown ? ` (${st.atsCountdown.toFixed(1)}s)` : ''}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {liveSoftStarters.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                  <Zap className="w-3.5 h-3.5 text-sky-400" />
                  <span>{isEn ? 'Soft Starters' : 'البادئ الناعم (Soft Starter)'}</span>
                </div>
                {liveSoftStarters.map((ss) => {
                  const st = simState.compState[ss.id];
                  const pct = Math.round(st?.softStarterPercent ?? 0);
                  return (
                    <div key={ss.id} className="p-2.5 rounded-lg bg-[#1a1c22] border border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono-num font-bold text-slate-100">{ss.tag}</span>
                        <span className="font-mono-num text-sky-300 font-bold">{pct}% V</span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div className="h-full bg-sky-500 transition-all" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {liveVfds.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                  <Zap className="w-3.5 h-3.5 text-sky-400" />
                  <span>{isEn ? 'VFD Frequency Control' : 'التحكم بتردد الإنفرتر (VFD)'}</span>
                </div>
                {liveVfds.map((v) => {
                  const freq = v.params.vfdFrequencyHz ?? 50;
                  const st = simState.compState[v.id];
                  return (
                    <div key={v.id} className="p-3 rounded-lg bg-[#1a1c22] border border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono-num font-bold text-slate-100">
                          {v.tag} · {st?.vfdRunning ? (isEn ? 'RUN' : 'يعمل') : isEn ? 'RDY' : 'جاهز'}
                        </span>
                        <span className="font-mono-num font-bold text-emerald-400">
                          {freq} Hz · {Math.round(freq * 29)} RPM
                        </span>
                      </div>
                      <input
                        type="range"
                        min={5}
                        max={60}
                        step={1}
                        value={freq}
                        onChange={(e) => onUpdateCompParams(v.id, { vfdFrequencyHz: Number(e.target.value) })}
                        className="w-full accent-emerald-500"
                      />
                    </div>
                  );
                })}
              </div>
            )}

            {livePlcs.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                  <Sliders className="w-3.5 h-3.5 text-cyan-400" />
                  <span>{isEn ? 'Live PLC Logic' : 'برمجة PLC المباشرة'}</span>
                </div>
                {livePlcs.map((p) => (
                  <div key={p.id} className="p-3 rounded-lg bg-[#1a1c22] border border-slate-800 space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono-num font-bold text-slate-100">{p.tag}</span>
                      <span className="font-mono-num text-cyan-400 text-[11px]">{p.params.plcProgram ?? 'DIRECT'}</span>
                    </div>
                    <div className="grid grid-cols-4 gap-1">
                      {(['DIRECT', 'AND', 'OR', 'LATCH'] as const).map((prog) => (
                        <button
                          key={prog}
                          type="button"
                          onClick={() => onUpdateCompParams(p.id, { plcProgram: prog })}
                          className={`py-1 rounded text-[10.5px] font-bold font-mono-num border cursor-pointer ${
                            (p.params.plcProgram ?? 'DIRECT') === prog
                              ? 'bg-cyan-600 border-cyan-400 text-white'
                              : 'bg-slate-900 border-slate-700 text-slate-400'
                          }`}
                        >
                          {prog}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {liveOverloads.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                  <span>{isEn ? 'Thermal Overload Protection' : 'الحماية الحرارية (الأوفرلود)'}</span>
                </div>
                {liveOverloads.map((ov) => {
                  const st = simState.compState[ov.id];
                  const tripped = Boolean(st?.tripped);
                  const heat = st?.thermalPercent ?? 0;
                  return (
                    <div
                      key={ov.id}
                      onClick={() => onSelectComp(ov.id)}
                      className={`p-3 rounded-lg border cursor-pointer ${
                        tripped ? 'bg-red-950/40 border-red-500/70' : 'bg-[#1a1c22] border-slate-800 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span className="font-mono-num font-bold text-slate-100">
                          {ov.tag} (C{ov.params.overloadClass ?? 10})
                        </span>
                        <span className={`font-mono-num font-semibold ${tripped ? 'text-red-400' : 'text-sky-300'}`}>
                          {(st?.currentAmps ?? 0).toFixed(2)} A · {heat}%
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-slate-800 overflow-hidden mb-2.5">
                        <div
                          className={`h-full transition-all ${
                            tripped || heat > 80 ? 'bg-red-500' : heat > 45 ? 'bg-amber-400' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${Math.min(100, heat)}%` }}
                        />
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onTriggerOverloadTest(ov.tag);
                          }}
                          className="flex-1 py-1.5 rounded bg-red-600/90 hover:bg-red-500 text-white text-[11px] font-bold cursor-pointer"
                        >
                          {isEn ? 'TEST Trip' : 'اختبار TEST'}
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onResetOverload(ov.tag);
                          }}
                          disabled={!tripped}
                          className={`flex-1 py-1.5 rounded text-[11px] font-bold ${
                            tripped
                              ? 'bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer'
                              : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                          }`}
                        >
                          {isEn ? 'RESET' : 'إعادة RESET'}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {liveMotors.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                  <Zap className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{isEn ? 'Motor Mechanical Load' : 'التحكم بحمل المحركات'}</span>
                </div>
                {liveMotors.map((m) => {
                  const st = simState.compState[m.id];
                  const load = m.params.loadPercent ?? 100;
                  return (
                    <div key={m.id} className="p-3 rounded-lg bg-[#1a1c22] border border-slate-800 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono-num font-bold text-slate-100">
                          {m.tag}{' '}
                          <span className="text-[11px] font-normal text-slate-400">
                            {st?.motorRunning ? (st.motorDirection === 'CCW' ? '(CCW ↺)' : '(CW ↻)') : '(STOP)'}
                          </span>
                        </span>
                        <span className={`font-mono-num font-bold ${load > 125 ? 'text-red-400' : 'text-emerald-400'}`}>
                          {load}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={30}
                        max={180}
                        step={5}
                        value={load}
                        onChange={(e) => onUpdateCompParams(m.id, { loadPercent: Number(e.target.value) })}
                        className="w-full accent-emerald-500"
                      />
                    </div>
                  );
                })}
              </div>
            )}

            {liveSensors.length > 0 && (
              <div className="space-y-2">
                <div className="flex items-center gap-1.5 text-xs font-bold text-slate-300">
                  <Sliders className="w-3.5 h-3.5 text-purple-400" />
                  <span>{isEn ? 'Live Sensors Simulation' : 'محاكاة الحساسات المباشرة'}</span>
                </div>
                {liveSensors.map((s) => {
                  const sDef = COMPONENT_CATALOG[s.type];
                  const isAnalog = ['float_switch', 'pressure_switch', 'thermostat'].includes(s.type);

                  if (isAnalog) {
                    const val = s.params.sensorValue ?? 0;
                    const sp = s.params.setpoint ?? 50;
                    const unit = s.params.unit ?? '';
                    const maxVal = s.type === 'pressure_switch' ? 12 : 100;
                    return (
                      <div key={s.id} className="p-3 rounded-lg bg-[#1a1c22] border border-slate-800 space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-200">
                            {s.tag} · {sDef.shortAr}
                          </span>
                          <span className="font-mono-num font-bold text-sky-300">
                            {val} {unit}
                          </span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={maxVal}
                          step={s.type === 'pressure_switch' ? 0.2 : 1}
                          value={val}
                          onChange={(e) => onUpdateCompParams(s.id, { sensorValue: Number(e.target.value) })}
                          className="w-full accent-sky-500"
                        />
                        <div className="flex justify-between text-[10px] text-slate-400 font-mono-num">
                          <span>SP: {sp} {unit}</span>
                          <span>{val >= sp ? (isEn ? 'TRIGGERED' : 'تجاوز الحد') : isEn ? 'NORMAL' : 'ضمن الحد'}</span>
                        </div>
                      </div>
                    );
                  }

                  const triggered = Boolean(s.params.triggered);
                  return (
                    <div
                      key={s.id}
                      className="p-2.5 rounded-lg bg-[#1a1c22] border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-slate-200 truncate">{sDef.shortAr}</div>
                        <div className="text-[10.5px] font-mono-num text-slate-400">
                          {s.tag} · {triggered ? (isEn ? 'DETECTED' : 'مُفعّل') : isEn ? 'IDLE' : 'خامل'}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => onUpdateCompParams(s.id, { triggered: !triggered })}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap shrink-0 cursor-pointer ${
                          triggered ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                        }`}
                      >
                        {triggered ? (isEn ? 'Release' : 'إبعاد') : isEn ? 'Trigger' : 'تفعيل'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Transparent Engineering Scope & Solver Limitations Disclosure */}
        <div className="pt-1">
          <button
            type="button"
            onClick={() => setShowScopeInfo((v) => !v)}
            className="w-full flex items-center justify-between px-3 py-2 rounded-lg bg-[#0b111d] border border-slate-800 text-[11px] text-slate-400 hover:text-slate-200 cursor-pointer"
          >
            <span className="flex items-center gap-1.5 font-semibold">
              <Info className="w-3.5 h-3.5 text-sky-400" />
              <span>{isEn ? 'Solver Scope & Assumptions' : 'نطاق المحاكاة والافتراضات الهندسية'}</span>
            </span>
            <span>{showScopeInfo ? '−' : '+'}</span>
          </button>
          {showScopeInfo && (
            <div className="mt-1.5 p-3 rounded-lg bg-[#090e18] border border-slate-800 text-[10.5px] text-slate-400 space-y-1.5 leading-relaxed">
              <div className="flex items-center gap-1 text-emerald-400 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>{isEn ? 'Modeled Accurately:' : 'ما يُحاكي بدقة هندسية:'}</span>
              </div>
              <p>
                {isEn
                  ? '3-phase 400V/230V AC & 24V DC nodal potentials, DOL, Forward/Reverse phase reversal, Star-Delta dead-time, Soft Starter voltage ramp, VFD speed, ATS break-before-make, IEC Class 10/20/30 thermal overload curves, breaker overcurrent/short-circuit trips, PLC logic, diode polarity, and Ohm’s law resistive current.'
                  : 'توزيع الجهود العقدية (400/230V AC و 24V DC)، دوائر DOL والعكس وفحص تتابع الفازات، ستار-دلتا مع Dead-Time، البادئ الناعم، VFD، التحويل التلقائي ATS، منحنيات فصل الأوفرلود Class 10/20/30، فصل القواطع ضد زيادة التيار والقصر، منطق PLC، قطبية الدايود، وقانون أوم للمقاومات.'}
              </p>
              <div className="text-amber-400 font-semibold pt-1">
                {isEn ? 'Simplifications:' : 'التبسيطات والقيود المعلنة:'}
              </div>
              <p>
                {isEn
                  ? 'Steady-state RMS & discrete logic timestep (~100ms). Does not perform microsecond SPICE transient/harmonic waveform solving or fluid-pressure CFD.'
                  : 'محاكاة حالة مستقرة RMS بخطوة زمنية 100ms؛ لا تجري تحليلاً عابراً بالميكروثانية (SPICE/Harmonics) ولا ديناميكيا موائع هيدروليكية.'}
              </p>
            </div>
          )}
        </div>
      </div>
    </aside>
  );
};
