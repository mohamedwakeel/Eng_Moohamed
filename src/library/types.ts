import { ComponentType } from '../sim/types';

export type LibraryCategoryId =
  | 'switches'
  | 'contactors'
  | 'relays'
  | 'timers_counters'
  | 'protection'
  | 'sensors'
  | 'plc_automation'
  | 'motor_control'
  | 'power_supply'
  | 'signaling'
  | 'measurement'
  | 'wiring_accessories'
  | 'electronics'
  | 'safety'
  | 'electromechanical'
  | 'pneumatic_hydraulic'
  | 'passive_control'
  | 'control_panel'
  | 'industrial_comm'
  | 'electrical_loads';

export type SimulationSupportLevel =
  | 'full_interactive'
  | 'behavioral_model'
  | 'catalog_reference';

export type VoltageFilterGroup =
  | '24VDC'
  | '230VAC'
  | '400VAC'
  | 'MV_HV'
  | 'LOW_ELECTRONIC'
  | 'PNEUMATIC_MECH';

export type CurrentFilterGroup =
  | 'SIGNAL'     // <= 2A or mA
  | 'CONTROL'    // 2A - 16A
  | 'POWER'      // 16A - 100A
  | 'HEAVY'      // > 100A
  | 'NA';        // Non-current / mechanical

export type Model3DArchetype =
  | 'din_breaker'
  | 'contactor'
  | 'relay_socket'
  | 'timer_digital'
  | 'pushbutton'
  | 'estop'
  | 'selector'
  | 'limit_switch'
  | 'sensor_cylinder'
  | 'sensor_block'
  | 'plc_module'
  | 'hmi_screen'
  | 'vfd_drive'
  | 'power_supply'
  | 'transformer'
  | 'motor_3ph'
  | 'pilot_lamp'
  | 'tower_light'
  | 'panel_meter'
  | 'terminal_block'
  | 'din_rail_duct'
  | 'electronic_ic'
  | 'electronic_passive'
  | 'solenoid_valve'
  | 'pneumatic_cylinder'
  | 'enclosure_panel'
  | 'comm_switch'
  | 'industrial_load';

export interface TerminalSpec {
  id: string;
  label: string;
  roleAr: string;
  kind: 'power' | 'control' | 'signal' | 'earth' | 'pneumatic' | 'comm';
}

export interface ManufacturerModel {
  brand: string;
  series: string;
  model: string;
  voltageOptions: string[];
  currentOptions: string[];
}

export interface LibraryCategoryMeta {
  id: LibraryCategoryId;
  order: number;
  nameEn: string;
  nameAr: string;
  shortAr: string;
  accentHex: string;
  descriptionAr: string;
}

export interface LibraryComponentRecord {
  id: string;
  nameAr: string;
  nameEn: string;
  iecCode: string;
  category: LibraryCategoryId;
  secondaryCategories?: LibraryCategoryId[];
  subCategoryAr: string;
  iecSymbolKind: string;
  model3d: {
    archetype: Model3DArchetype;
    accentColor: string;
    bodyColor: string;
    poles?: number;
    dinMountable: boolean;
    hasCutaway: boolean;
    cutawayNoteAr: string;
  };
  terminals: TerminalSpec[];
  ratedVoltage: string;
  voltageGroup: VoltageFilterGroup;
  ratedCurrent: string;
  currentGroup: CurrentFilterGroup;
  ratedFrequency: string;
  functionAr: string;
  operatingPrincipleAr: string;
  wiringDiagramAr: string;
  practicalExamplesAr: string[];
  commonFaultsAr: string[];
  inspectionMethodAr: string;
  simulatorTestGuideAr: string;
  manufacturers: ManufacturerModel[];
  technicalSpecs: Array<{ labelAr: string; value: string }>;
  operatingLimitsAr: string;
  simulationStatus: SimulationSupportLevel;
  simType?: ComponentType;
  simDefaultParams?: Record<string, unknown>;
  /** Educational real-world reference photo URL/dataURL (shown ONLY in details card, never on 2D schematic) */
  referencePhotoUrl?: string;
  /** Optional custom 2D SVG vector markup for user-created library symbols */
  customSvgMarkup?: string;
  /** True for user-created or customized components stored locally */
  isCustom?: boolean;
  /** Additional engineering domain keywords for search across all 40 domains */
  domainTags?: string[];
}
