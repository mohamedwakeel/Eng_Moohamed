import {
  SOLAR_BATTERIES,
  SOLAR_INVERTERS,
  SOLAR_PANELS,
  SolarBatterySpec,
  SolarInverterSpec,
  SolarPanelSpec,
} from '../data/solarCatalog';

export type SolarCompKind =
  | 'pv_panel'
  | 'solar_inverter'
  | 'lifepo4_battery'
  | 'lifepo4_cell'
  | 'cell_busbar'
  | 'bms_module'
  | 'gel_battery'
  | 'mppt_controller'
  | 'dc_mcb'
  | 'dc_isolator_4p'
  | 'dc_fuse'
  | 'battery_fuse_classt'
  | 'dc_spd'
  | 'dc_combiner'
  | 'distribution_box'
  | 'ac_mcb'
  | 'ac_ats'
  | 'smart_meter'
  | 'grid_source'
  | 'ac_lamp'
  | 'ac_pump'
  | 'ac_home_load'
  | 'dc_load'
  | 'earth_rod';

export type TerminalSignal =
  | 'pv_pos'
  | 'pv_neg'
  | 'bat_pos'
  | 'bat_neg'
  | 'ac_l'
  | 'ac_n'
  | 'ac_pe'
  | 'bms_can'
  | 'bms_rs485'
  | 'dc_any';

export interface SolarTerminalDef {
  id: string;
  label: string;
  signal: TerminalSignal;
  /** Offset from component top-left (x, y) */
  dx: number;
  dy: number;
}

export interface SolarWorkbenchComp {
  id: string;
  kind: SolarCompKind;
  x: number;
  y: number;
  rotation?: 0 | 90 | 180 | 270;
  scale?: number;
  label: string;
  /** Optional catalog link */
  panelModelId?: string;
  inverterModelId?: string;
  batteryModelId?: string;
  /** Configurable parameters */
  seriesCount?: number; // for pv_panel strings
  parallelCount?: number;
  irradianceWm2?: number;
  bmsProtocol?: 'CAN' | 'RS485';
  socPct?: number;
  breakerClosed?: boolean;
  loadKw?: number;
  ratedAmps?: number;
  ratedVolts?: number;
  cellVoltageV?: number;
  cellCapacityAh?: number;
}

export interface SolarWorkbenchWire {
  id: string;
  fromCompId: string;
  fromTermId: string;
  toCompId: string;
  toTermId: string;
  color: string;
  gaugeMm2: number | 'auto';
  lengthM: number;
  material: 'Cu' | 'Al';
}

export interface WireEvalResult {
  wireId: string;
  energized: boolean;
  isDataLink: boolean;
  currentA: number;
  voltageV: number;
  autoGaugeMm2: number;
  labelTag: string;
  faultAr?: string;
  faultEn?: string;
  severity: 'ok' | 'warn' | 'error';
  midX: number;
  midY: number;
}

export interface CompEvalResult {
  compId: string;
  energized: boolean;
  fault: boolean;
  statusAr: string;
  statusEn: string;
  pvWatts: number;
  pvVolts: number;
  pvAmps: number;
  acVolts: number;
  loadWatts: number;
  batVolts: number;
  batSocPct: number;
  bmsConnected: boolean;
  bmsProtocolActive?: 'CAN' | 'RS485';
}

export interface SolarAlertItem {
  id: string;
  severity: 'error' | 'warn' | 'info';
  titleAr: string;
  titleEn: string;
  detailAr: string;
  detailEn: string;
}

export interface SolarWorkbenchEval {
  comps: Record<string, CompEvalResult>;
  wires: Record<string, WireEvalResult>;
  alerts: SolarAlertItem[];
  totalPvWatts: number;
  totalLoadWatts: number;
  hasErrors: boolean;
}

export const SOLAR_COMP_DIMENSIONS: Record<SolarCompKind, { w: number; h: number }> = {
  pv_panel: { w: 120, h: 170 },
  solar_inverter: { w: 230, h: 225 },
  lifepo4_battery: { w: 155, h: 205 },
  lifepo4_cell: { w: 78, h: 142 },
  cell_busbar: { w: 110, h: 46 },
  bms_module: { w: 150, h: 112 },
  gel_battery: { w: 125, h: 105 },
  mppt_controller: { w: 130, h: 145 },
  dc_mcb: { w: 80, h: 100 },
  dc_isolator_4p: { w: 106, h: 116 },
  dc_fuse: { w: 66, h: 98 },
  battery_fuse_classt: { w: 68, h: 108 },
  dc_spd: { w: 80, h: 96 },
  dc_combiner: { w: 136, h: 120 },
  distribution_box: { w: 260, h: 240 },
  ac_mcb: { w: 80, h: 100 },
  ac_ats: { w: 128, h: 115 },
  smart_meter: { w: 105, h: 115 },
  grid_source: { w: 105, h: 100 },
  ac_lamp: { w: 76, h: 108 },
  ac_pump: { w: 168, h: 124 },
  ac_home_load: { w: 120, h: 105 },
  dc_load: { w: 96, h: 90 },
  earth_rod: { w: 72, h: 86 },
};

export function getSolarCompTerminals(kind: SolarCompKind): SolarTerminalDef[] {
  switch (kind) {
    case 'pv_panel':
      return [
        { id: 'pv_pos', label: 'PV+', signal: 'pv_pos', dx: 42, dy: 166 },
        { id: 'pv_neg', label: 'PV-', signal: 'pv_neg', dx: 78, dy: 166 },
      ];
    case 'solar_inverter':
      return [
        { id: 'bat_pos', label: 'BAT+', signal: 'bat_pos', dx: 24, dy: 215 },
        { id: 'bat_neg', label: 'BAT-', signal: 'bat_neg', dx: 46, dy: 215 },
        { id: 'pv_pos', label: 'PV+', signal: 'pv_pos', dx: 72, dy: 215 },
        { id: 'pv_neg', label: 'PV-', signal: 'pv_neg', dx: 92, dy: 215 },
        { id: 'grid_l', label: 'G-L', signal: 'ac_l', dx: 116, dy: 215 },
        { id: 'grid_n', label: 'G-N', signal: 'ac_n', dx: 134, dy: 215 },
        { id: 'load_l', label: 'L-L', signal: 'ac_l', dx: 158, dy: 215 },
        { id: 'load_n', label: 'L-N', signal: 'ac_n', dx: 176, dy: 215 },
        { id: 'bms', label: 'BMS', signal: 'bms_can', dx: 202, dy: 215 },
      ];
    case 'lifepo4_battery':
      return [
        { id: 'bat_pos', label: 'B+', signal: 'bat_pos', dx: 118, dy: 12 },
        { id: 'bat_neg', label: 'B-', signal: 'bat_neg', dx: 38, dy: 12 },
        { id: 'can', label: 'CAN', signal: 'bms_can', dx: 46, dy: 198 },
        { id: 'rs485', label: 'RS485', signal: 'bms_rs485', dx: 78, dy: 198 },
        { id: 'link_p', label: 'LNK+', signal: 'bat_pos', dx: 108, dy: 198 },
        { id: 'link_n', label: 'LNK-', signal: 'bat_neg', dx: 130, dy: 198 },
      ];
    case 'gel_battery':
      return [
        { id: 'bat_pos', label: '+', signal: 'bat_pos', dx: 94, dy: 14 },
        { id: 'bat_neg', label: '-', signal: 'bat_neg', dx: 30, dy: 14 },
      ];
    case 'mppt_controller':
      return [
        { id: 'pv_pos', label: 'PV+', signal: 'pv_pos', dx: 22, dy: 138 },
        { id: 'pv_neg', label: 'PV-', signal: 'pv_neg', dx: 42, dy: 138 },
        { id: 'bat_pos', label: 'B+', signal: 'bat_pos', dx: 64, dy: 138 },
        { id: 'bat_neg', label: 'B-', signal: 'bat_neg', dx: 84, dy: 138 },
        { id: 'ld_pos', label: 'L+', signal: 'bat_pos', dx: 104, dy: 138 },
        { id: 'ld_neg', label: 'L-', signal: 'bat_neg', dx: 118, dy: 138 },
      ];
    case 'dc_mcb':
    case 'ac_mcb': {
      const posSig: TerminalSignal = kind === 'dc_mcb' ? 'pv_pos' : 'ac_l';
      const negSig: TerminalSignal = kind === 'dc_mcb' ? 'pv_neg' : 'ac_n';
      return [
        { id: 'in_1', label: kind === 'dc_mcb' ? '+IN' : 'L IN', signal: posSig, dx: 24, dy: 8 },
        { id: 'in_2', label: kind === 'dc_mcb' ? '-IN' : 'N IN', signal: negSig, dx: 56, dy: 8 },
        { id: 'out_1', label: kind === 'dc_mcb' ? '+OUT' : 'L OUT', signal: posSig, dx: 24, dy: 92 },
        { id: 'out_2', label: kind === 'dc_mcb' ? '-OUT' : 'N OUT', signal: negSig, dx: 56, dy: 92 },
      ];
    }
    case 'dc_fuse':
      return [
        { id: 'in', label: 'IN', signal: 'pv_pos', dx: 33, dy: 8 },
        { id: 'out', label: 'OUT', signal: 'pv_pos', dx: 33, dy: 90 },
      ];
    case 'battery_fuse_classt':
      return [
        { id: 'in', label: 'BAT IN', signal: 'bat_pos', dx: 34, dy: 8 },
        { id: 'out', label: 'BAT OUT', signal: 'bat_pos', dx: 34, dy: 100 },
      ];
    case 'dc_isolator_4p':
      return [
        { id: 'in_1', label: '1 (+)', signal: 'pv_pos', dx: 20, dy: 8 },
        { id: 'in_2', label: '3 (-)', signal: 'pv_neg', dx: 42, dy: 8 },
        { id: 'in_3', label: '5 (+)', signal: 'pv_pos', dx: 64, dy: 8 },
        { id: 'in_4', label: '7 (-)', signal: 'pv_neg', dx: 86, dy: 8 },
        { id: 'out_1', label: '2 (+)', signal: 'pv_pos', dx: 20, dy: 108 },
        { id: 'out_2', label: '4 (-)', signal: 'pv_neg', dx: 42, dy: 108 },
        { id: 'out_3', label: '6 (+)', signal: 'pv_pos', dx: 64, dy: 108 },
        { id: 'out_4', label: '8 (-)', signal: 'pv_neg', dx: 86, dy: 108 },
      ];
    case 'lifepo4_cell':
      return [
        { id: 'cell_pos', label: '+', signal: 'bat_pos', dx: 39, dy: 10 },
        { id: 'cell_neg', label: '-', signal: 'bat_neg', dx: 39, dy: 132 },
      ];
    case 'cell_busbar':
      return [
        { id: 'left', label: '-', signal: 'bat_neg', dx: 22, dy: 23 },
        { id: 'right', label: '+', signal: 'bat_pos', dx: 88, dy: 23 },
      ];
    case 'bms_module':
      return [
        { id: 'b_neg', label: 'B-', signal: 'bat_neg', dx: 24, dy: 102 },
        { id: 'b_pos', label: 'B+', signal: 'bat_pos', dx: 50, dy: 102 },
        { id: 'p_neg', label: 'P-', signal: 'bat_neg', dx: 76, dy: 102 },
        { id: 'can', label: 'CAN', signal: 'bms_can', dx: 104, dy: 102 },
        { id: 'rs485', label: '485', signal: 'bms_rs485', dx: 130, dy: 102 },
      ];
    case 'dc_spd':
      return [
        { id: 'pos', label: '+', signal: 'pv_pos', dx: 22, dy: 10 },
        { id: 'neg', label: '-', signal: 'pv_neg', dx: 58, dy: 10 },
        { id: 'pe', label: 'PE', signal: 'ac_pe', dx: 40, dy: 88 },
      ];
    case 'dc_combiner':
      return [
        { id: 's1_p', label: 'PV1+', signal: 'pv_pos', dx: 24, dy: 112 },
        { id: 's1_n', label: 'PV1-', signal: 'pv_neg', dx: 44, dy: 112 },
        { id: 's2_p', label: 'PV2+', signal: 'pv_pos', dx: 64, dy: 112 },
        { id: 's2_n', label: 'PV2-', signal: 'pv_neg', dx: 84, dy: 112 },
        { id: 'out_p', label: 'OUT+', signal: 'pv_pos', dx: 104, dy: 112 },
        { id: 'out_n', label: 'OUT-', signal: 'pv_neg', dx: 120, dy: 112 },
      ];
    case 'distribution_box':
      return [
        { id: 'bus_top_1', label: 'BUS+', signal: 'dc_any', dx: 42, dy: 24 },
        { id: 'bus_top_2', label: 'BUS-', signal: 'dc_any', dx: 92, dy: 24 },
        { id: 'bus_top_3', label: 'AC L', signal: 'ac_l', dx: 156, dy: 24 },
        { id: 'bus_top_4', label: 'AC N', signal: 'ac_n', dx: 208, dy: 24 },
        { id: 'pe_bar', label: 'PE', signal: 'ac_pe', dx: 30, dy: 120 },
        { id: 'bus_bot_1', label: 'GND 1', signal: 'ac_pe', dx: 64, dy: 214 },
        { id: 'bus_bot_2', label: 'GND 2', signal: 'ac_pe', dx: 130, dy: 214 },
        { id: 'bus_bot_3', label: 'OUT', signal: 'dc_any', dx: 196, dy: 214 },
      ];
    case 'ac_ats':
      return [
        { id: 'g_l', label: 'G-L', signal: 'ac_l', dx: 20, dy: 10 },
        { id: 'g_n', label: 'G-N', signal: 'ac_n', dx: 40, dy: 10 },
        { id: 'inv_l', label: 'I-L', signal: 'ac_l', dx: 86, dy: 10 },
        { id: 'inv_n', label: 'I-N', signal: 'ac_n', dx: 106, dy: 10 },
        { id: 'ld_l', label: 'OUT-L', signal: 'ac_l', dx: 48, dy: 106 },
        { id: 'ld_n', label: 'OUT-N', signal: 'ac_n', dx: 80, dy: 106 },
      ];
    case 'smart_meter':
      return [
        { id: 'l_in', label: 'L1', signal: 'ac_l', dx: 24, dy: 10 },
        { id: 'n_in', label: 'N1', signal: 'ac_n', dx: 52, dy: 10 },
        { id: 'l_out', label: 'L2', signal: 'ac_l', dx: 24, dy: 106 },
        { id: 'n_out', label: 'N2', signal: 'ac_n', dx: 52, dy: 106 },
        { id: 'rs485', label: '485', signal: 'bms_rs485', dx: 84, dy: 106 },
      ];
    case 'grid_source':
      return [
        { id: 'l', label: 'L', signal: 'ac_l', dx: 30, dy: 92 },
        { id: 'n', label: 'N', signal: 'ac_n', dx: 54, dy: 92 },
        { id: 'pe', label: 'PE', signal: 'ac_pe', dx: 78, dy: 92 },
      ];
    case 'ac_lamp':
      return [
        { id: 'l', label: 'L', signal: 'ac_l', dx: 26, dy: 100 },
        { id: 'n', label: 'N', signal: 'ac_n', dx: 50, dy: 100 },
      ];
    case 'ac_pump':
      return [
        { id: 'pe', label: 'PE', signal: 'ac_pe', dx: 76, dy: 18 },
        { id: 'l', label: 'L', signal: 'ac_l', dx: 98, dy: 18 },
        { id: 'n', label: 'N', signal: 'ac_n', dx: 118, dy: 18 },
      ];
    case 'ac_home_load':
      return [
        { id: 'l', label: 'L', signal: 'ac_l', dx: 36, dy: 10 },
        { id: 'n', label: 'N', signal: 'ac_n', dx: 64, dy: 10 },
        { id: 'pe', label: 'PE', signal: 'ac_pe', dx: 90, dy: 10 },
      ];
    case 'dc_load':
      return [
        { id: 'pos', label: '+', signal: 'bat_pos', dx: 30, dy: 10 },
        { id: 'neg', label: '-', signal: 'bat_neg', dx: 66, dy: 10 },
      ];
    case 'earth_rod':
      return [{ id: 'pe', label: 'PE', signal: 'ac_pe', dx: 36, dy: 10 }];
  }
}

export function getSolarCompSize(comp: SolarWorkbenchComp): { w: number; h: number } {
  const base = SOLAR_COMP_DIMENSIONS[comp.kind];
  const s = comp.scale ?? 1;
  const rot = comp.rotation ?? 0;
  const isRotatedOdd = rot === 90 || rot === 270;
  return {
    w: Math.round((isRotatedOdd ? base.h : base.w) * s),
    h: Math.round((isRotatedOdd ? base.w : base.h) * s),
  };
}

export function getRotatedTerminalOffset(
  kind: SolarCompKind,
  term: SolarTerminalDef,
  rotation: 0 | 90 | 180 | 270 = 0,
  scale = 1
): { x: number; y: number } {
  const base = SOLAR_COMP_DIMENSIONS[kind];
  let rx = term.dx;
  let ry = term.dy;
  if (rotation === 90) {
    rx = base.h - term.dy;
    ry = term.dx;
  } else if (rotation === 180) {
    rx = base.w - term.dx;
    ry = base.h - term.dy;
  } else if (rotation === 270) {
    rx = term.dy;
    ry = base.w - term.dx;
  }
  return { x: rx * scale, y: ry * scale };
}

export function getTerminalWorldCoords(
  comp: SolarWorkbenchComp,
  termId: string
): { x: number; y: number; def?: SolarTerminalDef } {
  const defs = getSolarCompTerminals(comp.kind);
  const def = defs.find((d) => d.id === termId) ?? defs[0];
  const s = comp.scale ?? 1;
  const rot = comp.rotation ?? 0;
  const off = def ? getRotatedTerminalOffset(comp.kind, def, rot, s) : { x: 0, y: 0 };
  return {
    x: comp.x + off.x,
    y: comp.y + off.y,
    def,
  };
}

function areSignalsCompatible(a: TerminalSignal, b: TerminalSignal): {
  ok: boolean;
  reasonAr?: string;
  reasonEn?: string;
} {
  if (a === b) return { ok: true };
  // PV +/- through DC MCB / combiner / battery +/- checks
  if ((a === 'pv_pos' && b === 'pv_neg') || (a === 'pv_neg' && b === 'pv_pos')) {
    return {
      ok: false,
      reasonAr: 'عكس قطبية الألواح الشمسية (+ مع -)!',
      reasonEn: 'Solar PV reverse polarity (+ connected to -)!',
    };
  }
  if ((a === 'bat_pos' && b === 'bat_neg') || (a === 'bat_neg' && b === 'bat_pos')) {
    return {
      ok: false,
      reasonAr: 'قصر أو عكس قطبية البطارية (+ مع -)!',
      reasonEn: 'Battery short circuit / reverse polarity (+ to -)!',
    };
  }
  if ((a === 'ac_l' && b === 'ac_n') || (a === 'ac_n' && b === 'ac_l')) {
    return {
      ok: false,
      reasonAr: 'قصر تيار متردد (L متصل مع N)!',
      reasonEn: 'AC short circuit (Line connected to Neutral)!',
    };
  }
  if ((a === 'pv_pos' || a === 'pv_neg') && (b === 'bat_pos' || b === 'bat_neg')) {
    // Allowed only via combiner / MPPT / DC MCB, warn if direct panel-to-battery
    return { ok: true };
  }
  if ((a === 'bms_can' && b === 'bms_rs485') || (a === 'bms_rs485' && b === 'bms_can')) {
    return { ok: true };
  }
  if (
    ((a === 'ac_l' || a === 'ac_n') && (b === 'pv_pos' || b === 'pv_neg' || b === 'bat_pos' || b === 'bat_neg')) ||
    ((b === 'ac_l' || b === 'ac_n') && (a === 'pv_pos' || a === 'pv_neg' || a === 'bat_pos' || a === 'bat_neg'))
  ) {
    return {
      ok: false,
      reasonAr: 'توصيل خاطئ: خلط جانب DC مع جانب AC!',
      reasonEn: 'Faulty wiring: DC side mixed with AC side!',
    };
  }
  if ((a === 'bms_can' || a === 'bms_rs485') !== (b === 'bms_can' || b === 'bms_rs485')) {
    return {
      ok: false,
      reasonAr: 'توصيل خاطئ: منفذ بيانات BMS متصل بقطب قدرة!',
      reasonEn: 'Faulty wiring: BMS data port wired to a power terminal!',
    };
  }
  return { ok: true };
}

function pickRecommendedMm2(amps: number): number {
  if (amps <= 18) return 2.5;
  if (amps <= 28) return 4;
  if (amps <= 38) return 6;
  if (amps <= 54) return 10;
  if (amps <= 75) return 16;
  if (amps <= 100) return 25;
  if (amps <= 130) return 35;
  return 50;
}

export function evaluateSolarWorkbench(
  components: SolarWorkbenchComp[],
  wires: SolarWorkbenchWire[],
  running: boolean
): SolarWorkbenchEval {
  const compsResult: Record<string, CompEvalResult> = {};
  const wiresResult: Record<string, WireEvalResult> = {};
  const alerts: SolarAlertItem[] = [];

  // Initialize component states
  for (const c of components) {
    compsResult[c.id] = {
      compId: c.id,
      energized: false,
      fault: false,
      statusAr: 'جاهز',
      statusEn: 'Standby',
      pvWatts: 0,
      pvVolts: 0,
      pvAmps: 0,
      acVolts: 0,
      loadWatts: 0,
      batVolts:
        c.kind === 'lifepo4_battery'
          ? 53.1
          : c.kind === 'lifepo4_cell'
            ? c.cellVoltageV ?? 3.32
            : c.kind === 'gel_battery'
              ? 12.8
              : 0,
      batSocPct: c.socPct ?? 85,
      bmsConnected: false,
      bmsProtocolActive: c.bmsProtocol,
    };
  }

  // Adjacency graph respecting breaker open/close state and polarity errors
  const neighbors: Record<string, string[]> = {};
  const addEdge = (a: string, b: string) => {
    if (!neighbors[a]) neighbors[a] = [];
    if (!neighbors[b]) neighbors[b] = [];
    neighbors[a].push(b);
    neighbors[b].push(a);
  };

  const wireFaultSet = new Set<string>();

  for (const w of wires) {
    const c1 = components.find((c) => c.id === w.fromCompId);
    const c2 = components.find((c) => c.id === w.toCompId);
    if (!c1 || !c2) continue;
    const t1 = getTerminalWorldCoords(c1, w.fromTermId);
    const t2 = getTerminalWorldCoords(c2, w.toTermId);
    const midX = (t1.x + t2.x) / 2;
    const midY = (t1.y + t2.y) / 2;

    const sig1 = t1.def?.signal ?? 'dc_any';
    const sig2 = t2.def?.signal ?? 'dc_any';
    const compat = areSignalsCompatible(sig1, sig2);

    const isData =
      sig1 === 'bms_can' ||
      sig1 === 'bms_rs485' ||
      sig2 === 'bms_can' ||
      sig2 === 'bms_rs485';

    // Direct PV-to-Battery mistake check
    const directPvBat =
      ((c1.kind === 'pv_panel' && (c2.kind === 'lifepo4_battery' || c2.kind === 'gel_battery')) ||
        (c2.kind === 'pv_panel' && (c1.kind === 'lifepo4_battery' || c1.kind === 'gel_battery')));

    let faultAr = compat.ok ? undefined : compat.reasonAr;
    let faultEn = compat.ok ? undefined : compat.reasonEn;
    let severity: 'ok' | 'warn' | 'error' = compat.ok ? 'ok' : 'error';

    if (directPvBat && compat.ok) {
      faultAr = 'تحذير: توصيل اللوح بالبطارية مباشرة بدون منظم شحن MPPT أو إنفرتر!';
      faultEn = 'Warning: Solar panel wired directly to battery without MPPT/Inverter!';
      severity = 'error';
    }

    // Check BMS CAN vs RS485 mismatch
    if (isData && compat.ok) {
      const inv = c1.kind === 'solar_inverter' ? c1 : c2.kind === 'solar_inverter' ? c2 : null;
      const bat = c1.kind === 'lifepo4_battery' ? c1 : c2.kind === 'lifepo4_battery' ? c2 : null;
      const batTerm = c1.kind === 'lifepo4_battery' ? w.fromTermId : w.toTermId;
      if (inv && bat) {
        const expectedProto = inv.bmsProtocol || 'CAN';
        const wiredProto = batTerm === 'rs485' ? 'RS485' : 'CAN';
        if (expectedProto !== wiredProto) {
          faultAr = `عدم تطابق بروتوكول BMS: الإنفرتر مضبوط على ${expectedProto} والكابل على منفذ ${wiredProto}`;
          faultEn = `BMS Protocol mismatch: Inverter set to ${expectedProto} while cable is on ${wiredProto}`;
          severity = 'warn';
        } else {
          compsResult[inv.id].bmsConnected = true;
          compsResult[inv.id].bmsProtocolActive = wiredProto;
          compsResult[bat.id].bmsConnected = true;
          compsResult[bat.id].bmsProtocolActive = wiredProto;
        }
      }
    }

    if (severity === 'error') {
      wireFaultSet.add(w.id);
      compsResult[c1.id].fault = true;
      compsResult[c2.id].fault = true;
      alerts.push({
        id: `wire_err_${w.id}`,
        severity: 'error',
        titleAr: 'خطأ توصيل حرج',
        titleEn: 'Critical Wiring Fault',
        detailAr: faultAr || 'خطأ في توصيل السلك',
        detailEn: faultEn || 'Wiring fault detected',
      });
    } else if (severity === 'warn') {
      alerts.push({
        id: `wire_warn_${w.id}`,
        severity: 'warn',
        titleAr: 'تنبيه اتصال BMS',
        titleEn: 'BMS Communication Notice',
        detailAr: faultAr || '',
        detailEn: faultEn || '',
      });
    }

    wiresResult[w.id] = {
      wireId: w.id,
      energized: false,
      isDataLink: isData,
      currentA: 0,
      voltageV: 0,
      autoGaugeMm2: 4,
      labelTag: '',
      faultAr,
      faultEn,
      severity,
      midX,
      midY,
    };

    if (severity !== 'error') {
      const isSwitch = (k: SolarCompKind) =>
        k === 'dc_mcb' || k === 'ac_mcb' || k === 'dc_isolator_4p';
      const c1Blocked = isSwitch(c1.kind) && c1.breakerClosed === false;
      const c2Blocked = isSwitch(c2.kind) && c2.breakerClosed === false;
      if (!c1Blocked && !c2Blocked) {
        addEdge(c1.id, c2.id);
      }
    }
  }

  // BFS helper
  const getReachable = (startId: string): Set<string> => {
    const visited = new Set<string>([startId]);
    const queue = [startId];
    while (queue.length > 0) {
      const cur = queue.shift()!;
      for (const nxt of neighbors[cur] || []) {
        if (!visited.has(nxt)) {
          visited.add(nxt);
          queue.push(nxt);
        }
      }
    }
    return visited;
  };

  let totalPvWatts = 0;
  let totalLoadWatts = 0;

  // Compute PV generation from each panel
  const pvPanels = components.filter((c) => c.kind === 'pv_panel');
  const inverters = components.filter((c) => c.kind === 'solar_inverter');
  const mppts = components.filter((c) => c.kind === 'mppt_controller');
  const batteries = components.filter(
    (c) =>
      c.kind === 'lifepo4_battery' ||
      c.kind === 'gel_battery' ||
      c.kind === 'lifepo4_cell'
  );

  for (const p of pvPanels) {
    const spec: SolarPanelSpec =
      SOLAR_PANELS.find((s) => s.id === p.panelModelId) || SOLAR_PANELS[0];
    const ns = Math.max(1, p.seriesCount ?? 8);
    const np = Math.max(1, p.parallelCount ?? 1);
    const irr = p.irradianceWm2 ?? 920;
    const watts = Math.round(spec.pmaxW * ns * np * (irr / 1000));
    const volts = Math.round(spec.vmpV * ns);
    const vocCold = Math.round(spec.vocV * ns * 1.07);
    const amps = Number(((watts / Math.max(1, volts))).toFixed(1));

    compsResult[p.id].pvWatts = watts;
    compsResult[p.id].pvVolts = volts;
    compsResult[p.id].pvAmps = amps;

    if (running && !compsResult[p.id].fault) {
      compsResult[p.id].energized = watts > 20;
      compsResult[p.id].statusAr = `${watts}W · ${volts}V`;
      compsResult[p.id].statusEn = `${watts}W · ${volts}V`;
    }

    // Check against reachable inverter Max DC Voltage
    const reach = getReachable(p.id);
    for (const inv of inverters) {
      if (reach.has(inv.id)) {
        const invSpec: SolarInverterSpec =
          SOLAR_INVERTERS.find((i) => i.id === inv.inverterModelId) || SOLAR_INVERTERS[0];
        if (vocCold > invSpec.maxDcV) {
          compsResult[inv.id].fault = true;
          compsResult[p.id].fault = true;
          alerts.push({
            id: `ov_${p.id}_${inv.id}`,
            severity: 'error',
            titleAr: 'جهد ألواح زائد على الإنفرتر!',
            titleEn: 'PV Overvoltage on Inverter!',
            detailAr: `جهد الدائرة المفتوحة (${vocCold}V) يتجاوز أقصى تحمل للإنفرتر (${invSpec.maxDcV}V). قلّل عدد الألواح على التوالي.`,
            detailEn: `Cold Voc (${vocCold}V) exceeds inverter max DC (${invSpec.maxDcV}V). Reduce series count.`,
          });
        }
        compsResult[inv.id].pvWatts += watts;
        compsResult[inv.id].pvVolts = volts;
        compsResult[inv.id].pvAmps = amps;
      }
    }
    totalPvWatts += watts;
  }

  // Evaluate Batteries & Inverters & Loads
  for (const inv of inverters) {
    const invSpec: SolarInverterSpec =
      SOLAR_INVERTERS.find((i) => i.id === inv.inverterModelId) || SOLAR_INVERTERS[0];
    const reach = getReachable(inv.id);

    const hasBattery = batteries.some((b) => reach.has(b.id));
    const hasGrid = components.some((g) => g.kind === 'grid_source' && reach.has(g.id));
    const hasPv = compsResult[inv.id].pvWatts > 30;

    let totalInvLoadW = 0;
    const connectedLoads = components.filter(
      (c) =>
        (c.kind === 'ac_lamp' || c.kind === 'ac_pump' || c.kind === 'ac_home_load') &&
        reach.has(c.id)
    );
    for (const ld of connectedLoads) {
      totalInvLoadW += Math.round((ld.loadKw ?? (ld.kind === 'ac_lamp' ? 0.12 : 2.2)) * 1000);
    }

    const invHasSupply = (hasPv || hasBattery || hasGrid) && !compsResult[inv.id].fault;

    if (running && invHasSupply) {
      compsResult[inv.id].energized = true;
      compsResult[inv.id].acVolts = invSpec.phase === '3P 400V' ? 400 : 230;
      compsResult[inv.id].loadWatts = totalInvLoadW;
      compsResult[inv.id].batSocPct = batteries[0]?.socPct ?? 79;
      compsResult[inv.id].statusAr = hasPv
        ? 'طاقة شمسية + تغذية'
        : hasBattery
          ? 'وضع البطارية'
          : 'تغذية شبكة';
      compsResult[inv.id].statusEn = hasPv
        ? 'Solar + Load'
        : hasBattery
          ? 'Battery mode'
          : 'Grid bypass';

      for (const b of batteries) {
        if (reach.has(b.id)) {
          const bSpec: SolarBatterySpec =
            SOLAR_BATTERIES.find((s) => s.id === b.batteryModelId) || SOLAR_BATTERIES[1];
          compsResult[b.id].energized = true;
          compsResult[b.id].batVolts = bSpec.nominalV > 0 ? bSpec.nominalV + 1.9 : 53.1;
        }
      }
      for (const ld of connectedLoads) {
        compsResult[ld.id].energized = true;
        compsResult[ld.id].acVolts = compsResult[inv.id].acVolts;
        compsResult[ld.id].loadWatts = Math.round(
          (ld.loadKw ?? (ld.kind === 'ac_lamp' ? 0.12 : 2.2)) * 1000
        );
        totalLoadWatts += compsResult[ld.id].loadWatts;
      }
    }
  }

  // Evaluate MPPT Controllers & Standalone Prismatic Cell / BMS chains
  for (const mppt of mppts) {
    const reach = getReachable(mppt.id);
    const linkedPv = pvPanels.filter((p) => reach.has(p.id));
    const linkedBats = batteries.filter((b) => reach.has(b.id));
    const pvW = linkedPv.reduce((acc, p) => acc + (compsResult[p.id]?.pvWatts ?? 0), 0);
    if (running && (pvW > 20 || linkedBats.length > 0)) {
      compsResult[mppt.id].energized = true;
      compsResult[mppt.id].pvWatts = pvW;
      compsResult[mppt.id].batVolts = linkedBats[0]
        ? compsResult[linkedBats[0].id].batVolts
        : 51.2;
      compsResult[mppt.id].statusAr = pvW > 20 ? `شحن ${pvW}W` : 'استعداد';
      compsResult[mppt.id].statusEn = pvW > 20 ? `MPPT ${pvW}W` : 'MPPT Ready';
      for (const b of linkedBats) {
        compsResult[b.id].energized = true;
      }
      for (const dcl of components.filter((c) => c.kind === 'dc_load' && reach.has(c.id))) {
        compsResult[dcl.id].energized = true;
      }
    }
  }

  for (const c of components) {
    if (
      c.kind === 'dc_mcb' ||
      c.kind === 'ac_mcb' ||
      c.kind === 'dc_isolator_4p' ||
      c.kind === 'dc_fuse' ||
      c.kind === 'battery_fuse_classt' ||
      c.kind === 'dc_combiner' ||
      c.kind === 'dc_spd' ||
      c.kind === 'distribution_box' ||
      c.kind === 'bms_module' ||
      c.kind === 'cell_busbar'
    ) {
      const reach = getReachable(c.id);
      const activeSource = Array.from(reach).some((rid) => compsResult[rid]?.energized);
      const isOpen =
        (c.kind === 'dc_mcb' || c.kind === 'ac_mcb' || c.kind === 'dc_isolator_4p') &&
        c.breakerClosed === false;
      if (running && activeSource && !isOpen) {
        compsResult[c.id].energized = true;
      }
    }
  }

  // Evaluate wire currents, auto-gauges & live energization
  if (running) {
    for (const w of wires) {
      const wr = wiresResult[w.id];
      if (!wr || wr.severity === 'error') continue;
      const c1 = components.find((c) => c.id === w.fromCompId);
      const c2 = components.find((c) => c.id === w.toCompId);
      if (!c1 || !c2) continue;

      const e1 = compsResult[c1.id]?.energized;
      const e2 = compsResult[c2.id]?.energized;

      if (wr.isDataLink) {
        wr.energized = Boolean(e1 || e2);
        wr.autoGaugeMm2 = 0.75;
        wr.labelTag = compsResult[c1.id]?.bmsProtocolActive || 'CAN';
      } else if (e1 && e2) {
        wr.energized = true;
        const t1 = getTerminalWorldCoords(c1, w.fromTermId);
        const sig = t1.def?.signal ?? 'dc_any';
        if (sig === 'pv_pos' || sig === 'pv_neg') {
          const pvSource = compsResult[c1.id].pvAmps > 0 ? compsResult[c1.id] : compsResult[c2.id];
          wr.currentA = Math.max(8, pvSource.pvAmps || 13.5);
          wr.voltageV = pvSource.pvVolts || 350;
          wr.autoGaugeMm2 = pickRecommendedMm2(wr.currentA * 1.25);
          const chosenMm2 = w.gaugeMm2 === 'auto' ? wr.autoGaugeMm2 : w.gaugeMm2;
          wr.labelTag = `PV ${chosenMm2}mm² · ${wr.currentA}A`;
        } else if (sig === 'bat_pos' || sig === 'bat_neg') {
          wr.currentA = 45;
          wr.voltageV = 53.1;
          wr.autoGaugeMm2 = pickRecommendedMm2(wr.currentA * 1.25);
          const chosenMm2 = w.gaugeMm2 === 'auto' ? wr.autoGaugeMm2 : w.gaugeMm2;
          wr.labelTag = `BAT ${chosenMm2}mm² · ${wr.currentA}A`;
        } else {
          wr.currentA = 12;
          wr.voltageV = 230;
          wr.autoGaugeMm2 = pickRecommendedMm2(wr.currentA * 1.25);
          const chosenMm2 = w.gaugeMm2 === 'auto' ? wr.autoGaugeMm2 : w.gaugeMm2;
          wr.labelTag = `AC ${chosenMm2}mm² · ${wr.currentA}A`;
        }

        if (w.gaugeMm2 !== 'auto' && w.gaugeMm2 < wr.autoGaugeMm2) {
          wr.severity = 'warn';
          wr.faultAr = `مقطع السلك (${w.gaugeMm2}mm²) أصغر من المطلوب (${wr.autoGaugeMm2}mm²) للتيار ${wr.currentA}A`;
          wr.faultEn = `Wire (${w.gaugeMm2}mm²) undersized; recommended ${wr.autoGaugeMm2}mm² for ${wr.currentA}A`;
          alerts.push({
            id: `gauge_${w.id}`,
            severity: 'warn',
            titleAr: 'تحذير مقطع السلك',
            titleEn: 'Wire Gauge Warning',
            detailAr: wr.faultAr,
            detailEn: wr.faultEn,
          });
        }
      }
    }
  }

  return {
    comps: compsResult,
    wires: wiresResult,
    alerts,
    totalPvWatts,
    totalLoadWatts,
    hasErrors: alerts.some((a) => a.severity === 'error'),
  };
}
