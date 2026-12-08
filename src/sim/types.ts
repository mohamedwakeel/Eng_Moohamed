export type Potential = 'L1' | 'L2' | 'L3' | 'N' | 'PE' | 'DC24' | 'DC0';

export type DrawingStandard = 'IEC' | 'ANSI';
export type CanvasTheme = 'dark' | 'light';
export type AppLanguage = 'ar' | 'en';

export type DiagramType =
  | 'control'
  | 'power'
  | 'ladder'
  | 'wiring'
  | 'single_line'
  | 'three_line'
  | 'plc_io'
  | 'panel'
  | 'motor_control'
  | 'star_delta'
  | 'forward_reverse'
  | 'ats'
  | 'interlocking'
  | 'protection'
  | 'pneumatic'
  | 'hydraulic'
  | 'electronic'
  | 'instrumentation';

export type ComponentCategory =
  | 'power'
  | 'protection'
  | 'control'
  | 'switches'
  | 'sensors'
  | 'loads';

export type ComponentType =
  // Power Sources & Distribution
  | 'source_l1'
  | 'source_l2'
  | 'source_l3'
  | 'source_n'
  | 'source_pe'
  | 'source_24v'
  | 'source_0v'
  | 'source_3p'
  | 'source_3pn'
  | 'smps_24v'
  | 'gen_3p'
  | 'transformer_1p'
  | 'battery_24v'
  | 'junction_node'
  // Breakers & Protection
  | 'mcb_3p'
  | 'mcb_1p'
  | 'mccb_3p'
  | 'rccb_4p'
  | 'fuse_1p'
  | 'overload_3p'
  | 'overload_nc'
  | 'overload_no'
  | 'phase_relay'
  // Contactors, Relays & Timers
  | 'contactor_3p'
  | 'coil_km'
  | 'aux_no'
  | 'aux_nc'
  | 'coil_ka'
  | 'timer_ton'
  | 'timer_tof'
  | 'timer_star_delta'
  | 'timer_no'
  | 'timer_nc'
  // Pushbuttons & Manual Switches
  | 'pb_no'
  | 'pb_nc'
  | 'estop_nc'
  | 'selector_2p'
  | 'selector_3p'
  // Industrial Sensors
  | 'sensor_inductive'
  | 'sensor_capacitive'
  | 'sensor_photo'
  | 'limit_no'
  | 'limit_nc'
  | 'float_switch'
  | 'pressure_switch'
  | 'thermostat'
  // Motors, Actuators & Indicators
  | 'motor_3p'
  | 'motor_3p_6'
  | 'motor_1p'
  | 'lamp'
  | 'buzzer'
  | 'solenoid'
  // Automation, Drives, ATS, Counters, Electronics & Pneumatics
  | 'vfd_drive'
  | 'soft_starter'
  | 'ats_switch'
  | 'plc_unit'
  | 'counter_up'
  | 'panel_meter'
  | 'pneumatic_valve'
  | 'pneumatic_cylinder'
  | 'resistor_1p'
  | 'capacitor_1p'
  | 'diode_1p'
  // Universal 2D Library Symbol (all 500+ 40-domain library items & custom symbols)
  | 'generic_symbol';

export type LampColor = 'green' | 'red' | 'amber' | 'blue' | 'white';

export type GenericBehavior =
  | 'switch_no'
  | 'switch_nc'
  | 'coil'
  | 'load'
  | 'pass'
  | 'sensor'
  | 'meter';

export type PinKind = 'power' | 'control' | 'signal' | 'earth' | 'pneumatic' | 'comm';

export interface PinDef {
  id: string;
  label: string;
  dx: number; // grid offset in px relative to component x
  dy: number; // grid offset in px relative to component y
  labelSide?: 'left' | 'right' | 'top' | 'bottom';
  roleAr?: string;
  kind?: PinKind;
}

export type TimeUnit = 'ms' | 's' | 'min';
export type OverloadTripClass = 10 | 20 | 30;
export type BreakerKind = 'MCB' | 'MCCB' | 'RCCB' | 'MPCB';
export type TripCurve = 'B' | 'C' | 'D' | 'K';

export interface ComponentParams {
  // Common electrical datasheet properties (strictly electrical — decoupled from graphics)
  manufacturer?: string;
  modelNumber?: string;
  ratedVoltage?: number; // e.g., 230, 400, 24
  ratedFrequencyHz?: number; // 50 or 60
  protectionFeatures?: string;
  pinSpacing?: number; // Grouped terminal pitch in px (20 | 40 | 60, default 40)

  // Switches & breakers
  closed?: boolean;
  latched?: boolean;
  position?: number; // 0, 1, 2 for selector_3p
  breakerType?: BreakerKind;
  poles?: 1 | 2 | 3 | 4;
  tripCurve?: TripCurve;
  breakingCapacityKa?: number; // Icu kA (e.g., 6, 10, 25, 50)
  residualCurrentMa?: number; // For RCCB (30, 100, 300 mA)

  // Contactors & Relays
  coilVoltage?: number; // 24, 110, 230, 400
  coilType?: 'AC' | 'DC';
  noCount?: number;
  ncCount?: number;
  operatingTimeMs?: number; // Pick-up time in ms

  // Lamps
  lampColor?: LampColor;

  // Motors
  ratedCurrent?: number; // Amps (also used as In for breakers/contactors)
  ratedPowerKw?: number; // kW
  loadPercent?: number; // 0 - 200%

  // Thermal Overload
  tripCurrent?: number; // Ir Amps
  currentRangeMin?: number;
  currentRangeMax?: number;
  overloadClass?: OverloadTripClass; // IEC Class 10 / 20 / 30
  overloadResetMode?: 'MANUAL' | 'AUTO';

  // Timers & Counters
  delaySeconds?: number;
  timerMode?: 'ON_DELAY' | 'OFF_DELAY' | 'STAR_DELTA';
  timeUnit?: TimeUnit;
  timerResetMode?: 'AUTO' | 'MANUAL';
  deadTimeMs?: number; // Star-to-Delta transition dead-time (ms)
  countTarget?: number;

  // VFD Drive & Soft Starter
  vfdFrequencyHz?: number; // 5 - 60 Hz
  rampUpSeconds?: number;
  rampDownSeconds?: number;
  initialVoltagePct?: number; // 30 - 80%

  // ATS & Generator & Transformer
  atsTransferDelay?: number; // seconds
  atsPriority?: 'MAINS' | 'GEN';
  atsMode?: 'AUTO' | 'MAINS_ONLY' | 'GEN_ONLY';
  generatorMode?: 'AUTO' | 'RUN' | 'STOP';
  generatorKva?: number;
  transformerPrimaryV?: number;
  transformerSecondaryV?: number;
  transformerVa?: number;
  batteryAh?: number;

  // Electronics
  resistanceOhm?: number;
  capacitanceUf?: number;

  // PLC Unit
  plcProgram?: 'DIRECT' | 'AND' | 'OR' | 'LATCH';

  // Sensors
  triggered?: boolean;
  sensorMode?: 'NO' | 'NC';
  sensorValue?: number; // Bar, °C, or %
  setpoint?: number; // Threshold
  unit?: string;

  // Phase Relay
  checkPhaseSequence?: boolean;

  // Library metadata & Universal 2D Symbol fields
  libraryId?: string;
  customLabelAr?: string;
  customLabelEn?: string;
  customIecCode?: string;
  customModel?: string;
  customVoltage?: string;
  customPins?: PinDef[];
  customSvgMarkup?: string; // Safe SVG vector shapes for custom components
  referencePhotoUrl?: string; // Educational photo ONLY in datasheet/details
  symbolArchetype?: string;
  symbolCategory?: string;
  genericBehavior?: GenericBehavior;
}

export interface SchematicComponent {
  id: string;
  type: ComponentType;
  tag: string;
  x: number;
  y: number;
  rotation?: 0 | 90 | 180 | 270;
  flipX?: boolean;
  flipY?: boolean;
  // Strictly graphical overrides (never affect electrical simulation logic)
  scale?: number; // 0.6 .. 1.6 (default 1)
  customColor?: string; // Optional stroke tint override
  customSubtitle?: string; // Optional extra label on schematic
  customPinOffsets?: Record<string, { dx: number; dy: number }>;
  customPinLabels?: Record<string, string>;
  params: ComponentParams;
}

export interface WirePoint {
  x: number;
  y: number;
}

export type WireKind = 'power' | 'control' | 'signal' | 'earth' | 'comm';

export interface SchematicWire {
  id: string;
  fromCompId: string;
  fromPinId: string;
  toCompId: string;
  toPinId: string;
  waypoints: WirePoint[]; // intermediate bend points on grid
  label?: string; // Wire number / designation (e.g. 101, L1-1)
  customColor?: string; // User wire color override
  wireType?: WireKind;
  gaugeMm2?: string; // e.g., '1.5', '2.5', '4', '6', '10'
}

export interface SchematicNote {
  id: string;
  x: number;
  y: number;
  text: string;
  fontSize?: number;
  color?: string;
}

export interface ProjectTitleBlock {
  projectName: string;
  drawingTitle: string;
  company: string;
  preparedBy: string;
  checkedBy: string;
  approvedBy: string;
  engineerName: string;
  drawingNumber: string;
  date: string;
  revision: string;
  scale: string;
  notes: string;
}

export interface SchematicSheet {
  id: string;
  name: string;
  diagramType: DiagramType;
  components: SchematicComponent[];
  wires: SchematicWire[];
  notes: SchematicNote[];
  drawingTitle?: string;
  drawingNumber?: string;
  pageNumber?: string;
  notesOverride?: string;
}

export interface CircuitDocument {
  id: string;
  name: string;
  description: string;
  diagramType?: DiagramType;
  components: SchematicComponent[];
  wires: SchematicWire[];
  notes?: SchematicNote[];
  sheets?: SchematicSheet[];
  activeSheetId?: string;
  createdAt?: string;
  updatedAt?: string;
  titleBlock?: Partial<ProjectTitleBlock>;
  showTitleBlock?: boolean;
  viewport?: {
    zoom: number;
    pan: { x: number; y: number };
  };
  thumbnailSvg?: string;
}

export type PaperSize = 'A4' | 'A3' | 'A2' | 'A1' | 'A0';
export type PaperOrientation = 'landscape' | 'portrait';
export type AutoSaveStatus = 'idle' | 'saving' | 'saved' | 'error';

export interface PdfExportSettings {
  paperSize: PaperSize;
  orientation: PaperOrientation;
  marginMm: number;
  fitToPage: boolean;
  scope: 'all' | 'current';
  showTitleBlock: boolean;
  showFrame: boolean;
  showGrid: boolean;
  paperTheme: 'light' | 'current';
}

export interface LogEntry {
  id: string;
  timestamp: string;
  severity: 'info' | 'success' | 'warning' | 'error';
  title: string;
  detail: string;
}

export interface CircuitDiagnostic {
  id: string;
  severity: 'error' | 'warning' | 'info';
  code:
    | 'SHORT_CIRCUIT'
    | 'OVERCURRENT_TRIP'
    | 'OVERLOAD_TRIP'
    | 'PHASE_LOSS'
    | 'PHASE_REVERSAL'
    | 'VOLTAGE_MISMATCH'
    | 'INCOMPATIBLE_CONNECTION'
    | 'FLOATING_WIRE'
    | 'UNUSED_TERMINALS'
    | 'UNPOWERED_COIL';
  titleAr: string;
  titleEn: string;
  detailAr: string;
  detailEn: string;
  compId?: string;
  wireId?: string;
}

export interface ComponentRuntimeState {
  energized: boolean;
  // For motors
  motorRunning?: boolean;
  motorDirection?: 'CW' | 'CCW' | 'FAULT' | 'STOPPED';
  motorMode?: 'DOL' | 'STAR' | 'DELTA' | 'SINGLE_PHASE' | 'VFD' | 'SOFT_START' | 'OFF';
  currentAmps?: number;
  motorRpm?: number;
  motorFrequencyHz?: number;
  // For thermal overload & breakers
  thermalPercent?: number; // 0..100
  tripped?: boolean;
  testTripped?: boolean;
  breakerTripped?: boolean;
  timeToTripMinutes?: number;
  // For timers & counters
  timerElapsed?: number;
  timerDone?: boolean;
  starClosed?: boolean;
  deltaClosed?: boolean;
  inDeadTime?: boolean;
  counterValue?: number;
  counterDone?: boolean;
  // For PLC
  plcInputs?: { i0: boolean; i1: boolean };
  plcOutputs?: { q0: boolean; q1: boolean };
  // For VFD & Soft Starter
  vfdOutputHz?: number;
  vfdRunning?: boolean;
  softStarterPercent?: number; // 0..100% output voltage
  softStarterRunning?: boolean;
  // For ATS & Generator
  atsActiveSource?: 'MAINS' | 'GEN' | 'OFF';
  atsPendingSource?: 'MAINS' | 'GEN' | null;
  atsCountdown?: number;
  generatorRunning?: boolean;
  // For Electronics
  diodeConducting?: boolean;
  resistorCurrentMa?: number;
  // For Panel Meter
  measuredVoltage?: number;
  // For Pneumatics
  cylinderExtended?: boolean;
  // For contacts / switches
  isClosed?: boolean;
  // For phase relay
  phaseHealthy?: boolean;
  phaseReversed?: boolean;
  // For short circuit / fault highlight
  fault?: boolean;
  faultMessage?: string;
}

export interface SimulationState {
  running: boolean;
  pinPotentials: Record<string, Potential[]>; // key: `${compId}:${pinId}`
  wirePotentials: Record<string, Potential | 'SHORT' | null>; // key: wireId
  compState: Record<string, ComponentRuntimeState>;
  shortCircuitActive: boolean;
  shortCircuitMessage: string | null;
  totalPowerKw: number;
  activeCurrentA: number;
  diagnostics?: CircuitDiagnostic[];
}

export interface CatalogItem {
  type: ComponentType;
  category: ComponentCategory;
  nameAr: string;
  nameEn?: string;
  shortAr: string;
  iecCode: string;
  defaultTagPrefix: string;
  width: number;
  height: number;
  pins: PinDef[];
  defaultParams: ComponentParams;
  descriptionAr: string;
  linkableTag?: boolean; // Can share a tag with a coil/overload/timer
}
