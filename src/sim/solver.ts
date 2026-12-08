import { analyzeCircuitDiagnostics } from './diagnostics';
import {
  ComponentRuntimeState,
  Potential,
  SchematicComponent,
  SchematicWire,
  SimulationState,
} from './types';

export interface SolverMemory {
  // Energized state of coil tags from previous tick (enables self-latching!)
  energizedTags: Record<string, boolean>;
  // Timer states keyed by component id
  timerElapsed: Record<string, number>;
  timerDone: Record<string, boolean>;
  // Star-Delta timer states keyed by component id
  starDeltaState?: Record<
    string,
    { elapsed: number; starClosed: boolean; deltaClosed: boolean; inDeadTime: boolean }
  >;
  // Thermal overload memory keyed by tag
  thermalPercent: Record<string, number>;
  overloadTripped: Record<string, boolean>;
  overloadTestTripped: Record<string, boolean>;
  // Circuit breaker overcurrent trip memory keyed by component id
  breakerTripped?: Record<string, boolean>;
  breakerHeat?: Record<string, number>;
  // Soft Starter voltage ramp memory keyed by component id (0..100%)
  softStarterPct?: Record<string, number>;
  // ATS automatic transfer controller memory keyed by component id
  atsActiveSource?: Record<string, 'MAINS' | 'GEN' | 'OFF'>;
  atsPendingSource?: Record<string, 'MAINS' | 'GEN' | null>;
  atsTimer?: Record<string, number>;
  atsAutoGenCall?: Record<string, boolean>;
  // Digital counter & PLC latch state keyed by component id
  counterValue: Record<string, number>;
  counterPrevPulse: Record<string, boolean>;
  plcLatched: Record<string, boolean>;
}

export function createInitialMemory(): SolverMemory {
  return {
    energizedTags: {},
    timerElapsed: {},
    timerDone: {},
    starDeltaState: {},
    thermalPercent: {},
    overloadTripped: {},
    overloadTestTripped: {},
    breakerTripped: {},
    breakerHeat: {},
    softStarterPct: {},
    atsActiveSource: {},
    atsPendingSource: {},
    atsTimer: {},
    atsAutoGenCall: {},
    counterValue: {},
    counterPrevPulse: {},
    plcLatched: {},
  };
}

function isAcPhase(p: Potential): boolean {
  return p === 'L1' || p === 'L2' || p === 'L3';
}

function hasValidSupplyAcross(a: Potential[], b: Potential[]): boolean {
  if (a.length === 0 || b.length === 0) return false;
  const aHasPhase = a.some(isAcPhase);
  const bHasPhase = b.some(isAcPhase);
  const aHasN = a.includes('N');
  const bHasN = b.includes('N');
  if ((aHasPhase && bHasN) || (bHasPhase && aHasN)) return true;

  for (const pa of a) {
    if (!isAcPhase(pa)) continue;
    for (const pb of b) {
      if (isAcPhase(pb) && pa !== pb) return true;
    }
  }

  if ((a.includes('DC24') && b.includes('DC0')) || (b.includes('DC24') && a.includes('DC0'))) {
    return true;
  }
  return false;
}

function measureVoltageAcross(a: Potential[], b: Potential[]): number {
  if (a.length === 0 || b.length === 0) return 0;
  const ph1 = a.find(isAcPhase);
  const ph2 = b.find(isAcPhase);
  if (ph1 && ph2 && ph1 !== ph2) return 400;
  if ((ph1 && b.includes('N')) || (ph2 && a.includes('N'))) return 230;
  if ((a.includes('DC24') && b.includes('DC0')) || (b.includes('DC24') && a.includes('DC0'))) {
    return 24;
  }
  return 0;
}

function detectConflict(potentials: Potential[]): string | null {
  const phases = potentials.filter(isAcPhase);
  if (phases.length >= 2) {
    return `قصر كهربائي بين الفازات (${phases.join(' + ')})`;
  }
  if (phases.length >= 1 && potentials.includes('N')) {
    return `قصر كهربائي مباشر بين الفاز (${phases[0]}) والبارد (N)`;
  }
  if (phases.length >= 1 && potentials.includes('PE')) {
    return `تسريب/قصر أرضي مباشر بين الفاز (${phases[0]}) والأرضي (PE)`;
  }
  if (potentials.includes('DC24') && potentials.includes('DC0')) {
    return 'قصر كهربائي مباشر بين +24V و 0V DC';
  }
  return null;
}

function getEffectiveDelaySeconds(comp: SchematicComponent, fallback = 5): number {
  const raw = Math.max(0.05, comp.params.delaySeconds ?? fallback);
  const unit = comp.params.timeUnit ?? 's';
  if (unit === 'ms') return Math.max(0.05, raw / 1000);
  if (unit === 'min') return raw * 60;
  return raw;
}

function getBreakerMagneticMult(curve: string | undefined): number {
  if (curve === 'B') return 3;
  if (curve === 'D') return 10;
  if (curve === 'K') return 8;
  return 5; // Curve C default
}

export function isSensorContactClosed(comp: SchematicComponent): boolean {
  const { type, params } = comp;
  if (type === 'limit_no') return Boolean(params.triggered);
  if (type === 'limit_nc') return !params.triggered;
  if (type === 'float_switch' || type === 'pressure_switch' || type === 'thermostat') {
    const val = params.sensorValue ?? 0;
    const sp = params.setpoint ?? 50;
    const above = val >= sp;
    const mode = params.sensorMode ?? 'NC';
    return mode === 'NC' ? !above : above;
  }
  return false;
}

export function solveCircuitStep(
  components: SchematicComponent[],
  wires: SchematicWire[],
  memory: SolverMemory,
  running: boolean,
  dt: number
): { state: SimulationState; memory: SolverMemory } {
  const nextMem: SolverMemory = {
    energizedTags: { ...memory.energizedTags },
    timerElapsed: { ...memory.timerElapsed },
    timerDone: { ...memory.timerDone },
    starDeltaState: { ...(memory.starDeltaState ?? {}) },
    thermalPercent: { ...memory.thermalPercent },
    overloadTripped: { ...memory.overloadTripped },
    overloadTestTripped: { ...memory.overloadTestTripped },
    breakerTripped: { ...(memory.breakerTripped ?? {}) },
    breakerHeat: { ...(memory.breakerHeat ?? {}) },
    softStarterPct: { ...(memory.softStarterPct ?? {}) },
    atsActiveSource: { ...(memory.atsActiveSource ?? {}) },
    atsPendingSource: { ...(memory.atsPendingSource ?? {}) },
    atsTimer: { ...(memory.atsTimer ?? {}) },
    atsAutoGenCall: { ...(memory.atsAutoGenCall ?? {}) },
    counterValue: { ...memory.counterValue },
    counterPrevPulse: { ...memory.counterPrevPulse },
    plcLatched: { ...memory.plcLatched },
  };

  if (!running) {
    const compState: Record<string, ComponentRuntimeState> = {};
    for (const c of components) {
      compState[c.id] = {
        energized: false,
        isClosed: computeStaticClosed(c, {}, {}, {}, nextMem.breakerTripped ?? {}),
        thermalPercent: nextMem.thermalPercent[c.tag] ?? 0,
        tripped: Boolean(nextMem.overloadTripped[c.tag]),
        testTripped: Boolean(nextMem.overloadTestTripped[c.tag]),
        breakerTripped: Boolean(nextMem.breakerTripped?.[c.id]),
        timerElapsed: 0,
        timerDone: false,
        motorRunning: false,
        motorDirection: 'STOPPED',
        motorMode: 'OFF',
        currentAmps: 0,
      };
    }
    const diagnostics = analyzeCircuitDiagnostics(components, wires, {}, compState, false, null, false);
    return {
      state: {
        running: false,
        pinPotentials: {},
        wirePotentials: {},
        compState,
        shortCircuitActive: false,
        shortCircuitMessage: null,
        totalPowerKw: 0,
        activeCurrentA: 0,
        diagnostics,
      },
      memory: nextMem,
    };
  }

  // Helper to get timer done by tag (supports TON, TOF & Star-Delta)
  const getTimerDoneByTag = (): Record<string, boolean> => {
    const map: Record<string, boolean> = {};
    for (const c of components) {
      if (c.type === 'timer_ton' || c.type === 'timer_tof') {
        if (nextMem.timerDone[c.id]) {
          map[c.tag] = true;
        }
      } else if (c.type === 'timer_star_delta') {
        if (nextMem.starDeltaState?.[c.id]?.deltaClosed) {
          map[c.tag] = true;
        }
      }
    }
    return map;
  };

  // Detect if any ATS Auto-Mains-Failure (AMF) controller is calling for standby AUTO generator start
  const anyAtsNeedsAutoGen = components.some(
    (c) =>
      c.type === 'ats_switch' &&
      (Boolean(nextMem.atsAutoGenCall?.[c.id]) ||
        nextMem.atsActiveSource?.[c.id] === 'GEN' ||
        nextMem.atsPendingSource?.[c.id] === 'GEN')
  );

  let activeTags: Record<string, boolean> = { ...nextMem.energizedTags };
  let phaseHealthyByComp: Record<string, boolean> = {};
  let phaseReversedByComp: Record<string, boolean> = {};
  let pinPotentials: Record<string, Potential[]> = {};
  let shortCircuitActive = false;
  let shortCircuitMessage: string | null = null;
  let nodeGroupId: Record<string, number> = {};
  const diodeConductingByComp: Record<string, boolean> = {};

  // Iterative fixed-point solver (handles latching coils, SMPS, Transformers, ATS, Soft Starters, Diodes, VFD, PLC)
  for (let pass = 0; pass < 8; pass++) {
    const timerDoneByTag = getTimerDoneByTag();
    const adj = new Map<string, Set<string>>();

    const addEdge = (u: string, v: string) => {
      if (!adj.has(u)) adj.set(u, new Set());
      if (!adj.has(v)) adj.set(v, new Set());
      adj.get(u)!.add(v);
      adj.get(v)!.add(u);
    };

    // 1. Add all wire edges
    for (const w of wires) {
      addEdge(`${w.fromCompId}:${w.fromPinId}`, `${w.toCompId}:${w.toPinId}`);
    }

    // 2. Add internal closed contact bridges
    for (const c of components) {
      const k = (pin: string) => `${c.id}:${pin}`;
      const isBrkTripped = Boolean(nextMem.breakerTripped?.[c.id]);

      switch (c.type) {
        case 'junction_node':
          addEdge(k('T'), k('B'));
          addEdge(k('T'), k('L'));
          addEdge(k('T'), k('R'));
          break;
        case 'mcb_3p':
        case 'mccb_3p':
          if (c.params.closed !== false && !isBrkTripped) {
            addEdge(k('1'), k('2'));
            addEdge(k('3'), k('4'));
            addEdge(k('5'), k('6'));
          }
          break;
        case 'rccb_4p':
          if (c.params.closed !== false && !isBrkTripped) {
            addEdge(k('1'), k('2'));
            addEdge(k('3'), k('4'));
            addEdge(k('5'), k('6'));
            addEdge(k('N1'), k('N2'));
          }
          break;
        case 'mcb_1p':
        case 'fuse_1p':
          if (c.params.closed !== false && !isBrkTripped) {
            addEdge(k('1'), k('2'));
          }
          break;
        case 'overload_3p':
          addEdge(k('1'), k('2'));
          addEdge(k('3'), k('4'));
          addEdge(k('5'), k('6'));
          break;
        case 'overload_nc':
          if (!nextMem.overloadTripped[c.tag]) {
            addEdge(k('95'), k('96'));
          }
          break;
        case 'overload_no':
          if (nextMem.overloadTripped[c.tag]) {
            addEdge(k('97'), k('98'));
          }
          break;
        case 'phase_relay':
          if (phaseHealthyByComp[c.id]) {
            addEdge(k('11'), k('14'));
          }
          break;
        case 'contactor_3p':
          if (activeTags[c.tag]) {
            addEdge(k('1'), k('2'));
            addEdge(k('3'), k('4'));
            addEdge(k('5'), k('6'));
          }
          break;
        case 'aux_no':
          if (activeTags[c.tag]) {
            addEdge(k('13'), k('14'));
          }
          break;
        case 'aux_nc':
          if (!activeTags[c.tag]) {
            addEdge(k('21'), k('22'));
          }
          break;
        case 'timer_star_delta': {
          const sd = nextMem.starDeltaState?.[c.id];
          if (sd?.starClosed) {
            addEdge(k('17'), k('18'));
          } else if (sd?.deltaClosed) {
            addEdge(k('17'), k('28'));
          }
          break;
        }
        case 'timer_no':
          if (timerDoneByTag[c.tag]) {
            addEdge(k('57'), k('58'));
          }
          break;
        case 'timer_nc':
          if (!timerDoneByTag[c.tag]) {
            addEdge(k('55'), k('56'));
          }
          break;
        case 'pb_no':
        case 'selector_2p':
          if (c.params.closed) {
            addEdge(k('13'), k('14'));
          }
          break;
        case 'pb_nc':
          if (!c.params.closed) {
            addEdge(k('11'), k('12'));
          }
          break;
        case 'estop_nc':
          if (!c.params.latched) {
            addEdge(k('11'), k('12'));
          }
          break;
        case 'selector_3p':
          if (c.params.position === 1) {
            addEdge(k('11'), k('14'));
          } else if (c.params.position === 2) {
            addEdge(k('11'), k('24'));
          }
          break;
        case 'limit_no':
          if (c.params.triggered) {
            addEdge(k('13'), k('14'));
          }
          break;
        case 'limit_nc':
          if (!c.params.triggered) {
            addEdge(k('11'), k('12'));
          }
          break;
        case 'float_switch':
        case 'pressure_switch':
        case 'thermostat':
          if (isSensorContactClosed(c)) {
            addEdge(k('11'), k('14'));
          }
          break;
        case 'ats_switch': {
          // Break-before-make: only bridge active source to O1/O2/O3
          const activeSrc = nextMem.atsActiveSource?.[c.id] ?? 'OFF';
          if (activeSrc === 'MAINS') {
            addEdge(k('M1'), k('O1'));
            addEdge(k('M2'), k('O2'));
            addEdge(k('M3'), k('O3'));
          } else if (activeSrc === 'GEN') {
            addEdge(k('G1'), k('O1'));
            addEdge(k('G2'), k('O2'));
            addEdge(k('G3'), k('O3'));
          }
          break;
        }
        case 'generic_symbol': {
          const pins = c.params.customPins ?? [
            { id: '1', label: '1', dx: 0, dy: -40 },
            { id: '2', label: '2', dx: 0, dy: 40 },
          ];
          const beh = c.params.genericBehavior ?? 'pass';
          if (beh === 'pass' && pins.length >= 2) {
            const half = Math.floor(pins.length / 2);
            if (c.params.closed !== false) {
              for (let i = 0; i < half; i++) {
                addEdge(k(pins[i].id), k(pins[half + i].id));
              }
            }
          } else if (beh === 'switch_no' && pins.length >= 2) {
            if (c.params.closed || activeTags[c.tag]) {
              addEdge(k(pins[0].id), k(pins[1].id));
            }
          } else if (beh === 'switch_nc' && pins.length >= 2) {
            if (!c.params.closed && !activeTags[c.tag]) {
              addEdge(k(pins[0].id), k(pins[1].id));
            }
          } else if (beh === 'sensor' && pins.length === 2) {
            if (c.params.triggered) {
              addEdge(k(pins[0].id), k(pins[1].id));
            }
          }
          break;
        }
        default:
          break;
      }
    }

    // 3. Collect initial voltage seeds
    const seeds: Array<{ node: string; pot: Potential }> = [];
    for (const c of components) {
      if (c.type === 'source_l1') seeds.push({ node: `${c.id}:out`, pot: 'L1' });
      else if (c.type === 'source_l2') seeds.push({ node: `${c.id}:out`, pot: 'L2' });
      else if (c.type === 'source_l3') seeds.push({ node: `${c.id}:out`, pot: 'L3' });
      else if (c.type === 'source_n') seeds.push({ node: `${c.id}:out`, pot: 'N' });
      else if (c.type === 'source_pe') seeds.push({ node: `${c.id}:out`, pot: 'PE' });
      else if (c.type === 'source_24v') seeds.push({ node: `${c.id}:out`, pot: 'DC24' });
      else if (c.type === 'source_0v') seeds.push({ node: `${c.id}:out`, pot: 'DC0' });
      else if (c.type === 'source_3p') {
        seeds.push({ node: `${c.id}:L1`, pot: 'L1' });
        seeds.push({ node: `${c.id}:L2`, pot: 'L2' });
        seeds.push({ node: `${c.id}:L3`, pot: 'L3' });
      } else if (c.type === 'source_3pn') {
        seeds.push({ node: `${c.id}:L1`, pot: 'L1' });
        seeds.push({ node: `${c.id}:L2`, pot: 'L2' });
        seeds.push({ node: `${c.id}:L3`, pot: 'L3' });
        seeds.push({ node: `${c.id}:N`, pot: 'N' });
      }
      else if (c.type === 'battery_24v' && c.params.closed !== false) {
        seeds.push({ node: `${c.id}:p24`, pot: 'DC24' });
        seeds.push({ node: `${c.id}:p0`, pot: 'DC0' });
      } else if (c.type === 'gen_3p') {
        const gm = c.params.generatorMode ?? 'RUN';
        const genOn = gm === 'RUN' || (gm === 'AUTO' && anyAtsNeedsAutoGen);
        if (genOn) {
          seeds.push({ node: `${c.id}:L1`, pot: 'L1' });
          seeds.push({ node: `${c.id}:L2`, pot: 'L2' });
          seeds.push({ node: `${c.id}:L3`, pot: 'L3' });
          seeds.push({ node: `${c.id}:N`, pot: 'N' });
        }
      }
    }

    // Helper: flood-fill potentials from seeds
    const propagate = (currentSeeds: Array<{ node: string; pot: Potential }>) => {
      const potMap: Record<string, Set<Potential>> = {};
      const queue: Array<{ node: string; pot: Potential }> = [];

      for (const s of currentSeeds) {
        if (!potMap[s.node]) potMap[s.node] = new Set();
        if (!potMap[s.node].has(s.pot)) {
          potMap[s.node].add(s.pot);
          queue.push(s);
        }
      }

      while (queue.length > 0) {
        const { node, pot } = queue.shift()!;
        const neighbors = adj.get(node);
        if (!neighbors) continue;
        for (const next of neighbors) {
          if (!potMap[next]) potMap[next] = new Set();
          if (!potMap[next].has(pot)) {
            potMap[next].add(pot);
            queue.push({ node: next, pot });
          }
        }
      }

      const res: Record<string, Potential[]> = {};
      for (const [k, set] of Object.entries(potMap)) {
        res[k] = Array.from(set);
      }
      return res;
    };

    // Sub-pass for active derived sources (SMPS, Transformer, Diode, Sensors, VFD, Soft Starter, PLC)
    let derivedSeeds = [...seeds];
    let currentPots = propagate(derivedSeeds);

    for (let sub = 0; sub < 5; sub++) {
      let added = false;
      for (const c of components) {
        if (c.type === 'smps_24v') {
          const pL = currentPots[`${c.id}:L`] ?? [];
          const pN = currentPots[`${c.id}:N`] ?? [];
          if (hasValidSupplyAcross(pL, pN)) {
            derivedSeeds.push({ node: `${c.id}:p24`, pot: 'DC24' });
            derivedSeeds.push({ node: `${c.id}:p0`, pot: 'DC0' });
            added = true;
          }
        } else if (c.type === 'transformer_1p') {
          const p1 = currentPots[`${c.id}:P1`] ?? [];
          const p2 = currentPots[`${c.id}:P2`] ?? [];
          if (hasValidSupplyAcross(p1, p2)) {
            derivedSeeds.push({ node: `${c.id}:S1`, pot: 'L1' });
            derivedSeeds.push({ node: `${c.id}:S2`, pot: 'N' });
            added = true;
          }
        } else if (c.type === 'diode_1p') {
          const pA = currentPots[`${c.id}:A`] ?? [];
          const pK = currentPots[`${c.id}:K`] ?? [];
          // Unidirectional forward conduction: DC24 on Anode -> propagates DC24 to Cathode unless Cathode is already DC24
          const forwardDc = pA.includes('DC24') && !pK.includes('DC24');
          const reverseBlocked = pK.includes('DC24') && !pA.includes('DC24');
          const acPhaseA = pA.find(isAcPhase);
          if (forwardDc) {
            derivedSeeds.push({ node: `${c.id}:K`, pot: 'DC24' });
            diodeConductingByComp[c.id] = true;
            added = true;
          } else if (pA.includes('DC24') && pK.includes('DC24')) {
            diodeConductingByComp[c.id] = true;
          } else if (acPhaseA && !pK.includes(acPhaseA) && !reverseBlocked) {
            derivedSeeds.push({ node: `${c.id}:K`, pot: acPhaseA });
            diodeConductingByComp[c.id] = true;
            added = true;
          } else {
            diodeConductingByComp[c.id] = false;
          }
        } else if (
          c.type === 'sensor_inductive' ||
          c.type === 'sensor_capacitive' ||
          c.type === 'sensor_photo'
        ) {
          const pPos = currentPots[`${c.id}:bn`] ?? [];
          const pNeg = currentPots[`${c.id}:bu`] ?? [];
          if (hasValidSupplyAcross(pPos, pNeg)) {
            const mode = c.params.sensorMode ?? 'NO';
            const active = mode === 'NO' ? Boolean(c.params.triggered) : !c.params.triggered;
            if (active) {
              const supplyPot = pPos.find((p) => p === 'DC24' || isAcPhase(p));
              if (supplyPot) {
                derivedSeeds.push({ node: `${c.id}:bk`, pot: supplyPot });
                added = true;
              }
            }
          }
        } else if (c.type === 'vfd_drive') {
          const p1 = (currentPots[`${c.id}:L1`] ?? []).find(isAcPhase);
          const p2 = (currentPots[`${c.id}:L2`] ?? []).find(isAcPhase);
          const p3 = (currentPots[`${c.id}:L3`] ?? []).find(isAcPhase);
          const has3Ph = new Set([p1, p2, p3].filter(Boolean)).size === 3;
          const pFwd = currentPots[`${c.id}:FWD`] ?? [];
          const pCom = currentPots[`${c.id}:COM`] ?? [];
          const runCmd = hasValidSupplyAcross(pFwd, pCom);
          if (has3Ph && runCmd) {
            derivedSeeds.push({ node: `${c.id}:U`, pot: 'L1' });
            derivedSeeds.push({ node: `${c.id}:V`, pot: 'L2' });
            derivedSeeds.push({ node: `${c.id}:W`, pot: 'L3' });
            added = true;
          }
        } else if (c.type === 'soft_starter') {
          const p1 = (currentPots[`${c.id}:L1`] ?? []).find(isAcPhase);
          const p2 = (currentPots[`${c.id}:L2`] ?? []).find(isAcPhase);
          const p3 = (currentPots[`${c.id}:L3`] ?? []).find(isAcPhase);
          const has3Ph = new Set([p1, p2, p3].filter(Boolean)).size === 3;
          const pRun = currentPots[`${c.id}:RUN`] ?? [];
          const pCom = currentPots[`${c.id}:COM`] ?? [];
          const runCmd = hasValidSupplyAcross(pRun, pCom);
          const pct = nextMem.softStarterPct?.[c.id] ?? 0;
          if (has3Ph && (runCmd || pct > 0)) {
            derivedSeeds.push({ node: `${c.id}:T1`, pot: p1! });
            derivedSeeds.push({ node: `${c.id}:T2`, pot: p2! });
            derivedSeeds.push({ node: `${c.id}:T3`, pot: p3! });
            added = true;
          }
        } else if (c.type === 'plc_unit') {
          const pV24 = currentPots[`${c.id}:V24`] ?? [];
          const pV0 = currentPots[`${c.id}:V0`] ?? [];
          if (hasValidSupplyAcross(pV24, pV0)) {
            const i0 = (currentPots[`${c.id}:I0`] ?? []).some((p) => p === 'DC24' || isAcPhase(p));
            const i1 = (currentPots[`${c.id}:I1`] ?? []).some((p) => p === 'DC24' || isAcPhase(p));
            const prog = c.params.plcProgram ?? 'DIRECT';
            let q0 = false;
            let q1 = false;
            if (prog === 'DIRECT') {
              q0 = i0;
              q1 = i1;
            } else if (prog === 'AND') {
              q0 = i0 && i1;
              q1 = !q0;
            } else if (prog === 'OR') {
              q0 = i0 || i1;
              q1 = !q0;
            } else if (prog === 'LATCH') {
              let lat = Boolean(nextMem.plcLatched[c.id]);
              if (i1) lat = false;
              else if (i0) lat = true;
              q0 = lat;
              q1 = !lat;
            }
            if (q0) {
              derivedSeeds.push({ node: `${c.id}:Q0`, pot: 'DC24' });
              added = true;
            }
            if (q1) {
              derivedSeeds.push({ node: `${c.id}:Q1`, pot: 'DC24' });
              added = true;
            }
          }
        }
      }
      if (!added) break;
      currentPots = propagate(derivedSeeds);
    }

    pinPotentials = currentPots;

    // Assign connected-component group IDs (used to detect Star bridge & current propagation)
    nodeGroupId = {};
    let gid = 1;
    const allNodes = new Set<string>([...adj.keys(), ...Object.keys(pinPotentials)]);
    for (const start of allNodes) {
      if (nodeGroupId[start]) continue;
      const q = [start];
      nodeGroupId[start] = gid;
      while (q.length > 0) {
        const cur = q.shift()!;
        const nbrs = adj.get(cur);
        if (!nbrs) continue;
        for (const n of nbrs) {
          if (!nodeGroupId[n]) {
            nodeGroupId[n] = gid;
            q.push(n);
          }
        }
      }
      gid++;
    }

    // 4. Evaluate coils & phase relays
    const nextActiveTags: Record<string, boolean> = {};
    const nextPhaseHealthy: Record<string, boolean> = {};
    const nextPhaseReversed: Record<string, boolean> = {};

    for (const c of components) {
      if (c.type === 'coil_km' || c.type === 'coil_ka' || c.type === 'pneumatic_valve' || c.type === 'solenoid') {
        const p1 = pinPotentials[`${c.id}:A1`] ?? [];
        const p2 = pinPotentials[`${c.id}:A2`] ?? [];
        if (hasValidSupplyAcross(p1, p2)) {
          nextActiveTags[c.tag] = true;
        }
      } else if (c.type === 'counter_up') {
        const target = Math.max(1, c.params.countTarget ?? 3);
        if ((nextMem.counterValue[c.id] ?? 0) >= target) {
          nextActiveTags[c.tag] = true;
        }
      } else if (c.type === 'phase_relay') {
        const p1 = (pinPotentials[`${c.id}:L1`] ?? []).find(isAcPhase);
        const p2 = (pinPotentials[`${c.id}:L2`] ?? []).find(isAcPhase);
        const p3 = (pinPotentials[`${c.id}:L3`] ?? []).find(isAcPhase);
        const unique = new Set([p1, p2, p3].filter(Boolean));
        const hasAll3 = unique.size === 3;
        const seq = `${p1}${p2}${p3}`;
        const isPositiveSeq = seq === 'L1L2L3' || seq === 'L2L3L1' || seq === 'L3L1L2';
        const checkSeq = c.params.checkPhaseSequence !== false;
        nextPhaseReversed[c.id] = hasAll3 && !isPositiveSeq;
        nextPhaseHealthy[c.id] = hasAll3 && (!checkSeq || isPositiveSeq);
      } else if (c.type === 'generic_symbol' && c.params.genericBehavior === 'coil') {
        const pins = c.params.customPins ?? [];
        if (pins.length >= 2) {
          const p1 = pinPotentials[`${c.id}:${pins[0].id}`] ?? [];
          const p2 = pinPotentials[`${c.id}:${pins[1].id}`] ?? [];
          if (hasValidSupplyAcross(p1, p2)) {
            nextActiveTags[c.tag] = true;
          }
        }
      }
    }

    // Check convergence
    let changed = false;
    const tagKeys = new Set([...Object.keys(activeTags), ...Object.keys(nextActiveTags)]);
    for (const tk of tagKeys) {
      if (Boolean(activeTags[tk]) !== Boolean(nextActiveTags[tk])) {
        changed = true;
        break;
      }
    }
    if (!changed) {
      const prKeys = new Set([...Object.keys(phaseHealthyByComp), ...Object.keys(nextPhaseHealthy)]);
      for (const pk of prKeys) {
        if (Boolean(phaseHealthyByComp[pk]) !== Boolean(nextPhaseHealthy[pk])) {
          changed = true;
          break;
        }
      }
    }

    activeTags = nextActiveTags;
    phaseHealthyByComp = nextPhaseHealthy;
    phaseReversedByComp = nextPhaseReversed;
    if (!changed) break;
  }

  nextMem.energizedTags = { ...activeTags };

  // Check short circuits across all pin nodes
  for (const pots of Object.values(pinPotentials)) {
    const conflict = detectConflict(pots);
    if (conflict) {
      shortCircuitActive = true;
      shortCircuitMessage = conflict;
      break;
    }
  }

  // Update Timers (TON, TOF & Star-Delta with Dead-Time)
  const compState: Record<string, ComponentRuntimeState> = {};
  for (const c of components) {
    if (c.type === 'timer_ton' || c.type === 'timer_tof') {
      const p1 = pinPotentials[`${c.id}:A1`] ?? [];
      const p2 = pinPotentials[`${c.id}:A2`] ?? [];
      const coilOn = hasValidSupplyAcross(p1, p2) && !shortCircuitActive;
      const delay = getEffectiveDelaySeconds(c, 5);
      let elapsed = nextMem.timerElapsed[c.id] ?? 0;
      let done = nextMem.timerDone[c.id] ?? false;

      if (c.type === 'timer_ton') {
        if (coilOn) {
          elapsed = Math.min(delay, elapsed + dt);
          done = elapsed >= delay;
        } else if ((c.params.timerResetMode ?? 'AUTO') === 'AUTO') {
          elapsed = 0;
          done = false;
        }
      } else {
        // TOF: Off-delay timer
        if (coilOn) {
          elapsed = 0;
          done = true;
        } else if (done) {
          elapsed = Math.min(delay, elapsed + dt);
          if (elapsed >= delay) {
            done = false;
            elapsed = 0;
          }
        }
      }

      nextMem.timerElapsed[c.id] = elapsed;
      nextMem.timerDone[c.id] = done;
      compState[c.id] = {
        energized: coilOn,
        timerElapsed: elapsed,
        timerDone: done,
      };
    } else if (c.type === 'timer_star_delta') {
      const p1 = pinPotentials[`${c.id}:A1`] ?? [];
      const p2 = pinPotentials[`${c.id}:A2`] ?? [];
      const coilOn = hasValidSupplyAcross(p1, p2) && !shortCircuitActive;
      const delay = getEffectiveDelaySeconds(c, 6);
      const deadTimeSec = Math.max(0.05, (c.params.deadTimeMs ?? 100) / 1000);
      const prev = nextMem.starDeltaState?.[c.id] ?? {
        elapsed: 0,
        starClosed: false,
        deltaClosed: false,
        inDeadTime: false,
      };

      let elapsed = prev.elapsed;
      let starClosed = false;
      let deltaClosed = false;
      let inDeadTime = false;

      if (coilOn) {
        elapsed = Math.min(delay + deadTimeSec + 0.1, elapsed + dt);
        if (elapsed < delay) {
          starClosed = true;
        } else if (elapsed < delay + deadTimeSec) {
          inDeadTime = true;
        } else {
          deltaClosed = true;
        }
      } else {
        elapsed = 0;
      }

      if (!nextMem.starDeltaState) nextMem.starDeltaState = {};
      nextMem.starDeltaState[c.id] = { elapsed, starClosed, deltaClosed, inDeadTime };
      compState[c.id] = {
        energized: coilOn,
        timerElapsed: Math.min(elapsed, delay),
        timerDone: deltaClosed,
        starClosed,
        deltaClosed,
        inDeadTime,
      };
    }
  }

  const timerDoneByTag = getTimerDoneByTag();

  // Update ATS Switch state machine (Break-Before-Make with Transfer Delay)
  for (const c of components) {
    if (c.type === 'ats_switch') {
      const m1 = (pinPotentials[`${c.id}:M1`] ?? []).find(isAcPhase);
      const m2 = (pinPotentials[`${c.id}:M2`] ?? []).find(isAcPhase);
      const m3 = (pinPotentials[`${c.id}:M3`] ?? []).find(isAcPhase);
      const mainsOk = new Set([m1, m2, m3].filter(Boolean)).size === 3 && !shortCircuitActive;

      const g1 = (pinPotentials[`${c.id}:G1`] ?? []).find(isAcPhase);
      const g2 = (pinPotentials[`${c.id}:G2`] ?? []).find(isAcPhase);
      const g3 = (pinPotentials[`${c.id}:G3`] ?? []).find(isAcPhase);
      const genOk = new Set([g1, g2, g3].filter(Boolean)).size === 3 && !shortCircuitActive;

      const atsMode = c.params.atsMode ?? 'AUTO';
      const priority = c.params.atsPriority ?? 'MAINS';
      const transferDelay = Math.max(0.2, c.params.atsTransferDelay ?? 3);

      let desired: 'MAINS' | 'GEN' | 'OFF' = 'OFF';
      if (atsMode === 'MAINS_ONLY') {
        desired = mainsOk ? 'MAINS' : 'OFF';
      } else if (atsMode === 'GEN_ONLY') {
        desired = genOk ? 'GEN' : 'OFF';
      } else {
        if (priority === 'MAINS') {
          desired = mainsOk ? 'MAINS' : genOk ? 'GEN' : 'OFF';
        } else {
          desired = genOk ? 'GEN' : mainsOk ? 'MAINS' : 'OFF';
        }
      }

      let active = nextMem.atsActiveSource?.[c.id] ?? 'OFF';
      let pending = nextMem.atsPendingSource?.[c.id] ?? null;
      let t = nextMem.atsTimer?.[c.id] ?? 0;

      // Immediately drop active if its supply failed
      if (active === 'MAINS' && !mainsOk) active = 'OFF';
      if (active === 'GEN' && !genOk) active = 'OFF';

      if (desired === 'OFF') {
        active = 'OFF';
        pending = null;
        t = 0;
      } else if (active === desired) {
        pending = null;
        t = 0;
      } else {
        // Break-before-make transition: open active first, count down transfer delay
        active = 'OFF';
        if (pending !== desired) {
          pending = desired;
          t = transferDelay;
        } else {
          t = Math.max(0, t - dt);
          if (t <= 0) {
            active = desired;
            pending = null;
          }
        }
      }

      // Auto-Mains-Failure (AMF) generator start command:
      // Call AUTO standby generator whenever GEN_ONLY is selected, or AUTO mode has lost Mains (or GEN has priority)
      const needsAutoGen =
        atsMode === 'GEN_ONLY' ||
        (atsMode === 'AUTO' && (priority === 'GEN' || !mainsOk));
      nextMem.atsAutoGenCall![c.id] = needsAutoGen;

      nextMem.atsActiveSource![c.id] = active;
      nextMem.atsPendingSource![c.id] = pending;
      nextMem.atsTimer![c.id] = t;

      compState[c.id] = {
        energized: active !== 'OFF',
        atsActiveSource: active,
        atsPendingSource: pending,
        atsCountdown: pending ? Number(t.toFixed(1)) : 0,
      };
    }
  }

  // Update Counters, VFD frequency map, Soft Starter voltage ramp map, PLC latches & Panel Meter
  const vfdFreqByNodeGroup: Record<number, number> = {};
  const softStarterRatioByNodeGroup: Record<number, number> = {};

  for (const c of components) {
    if (c.type === 'counter_up') {
      const pCnt = pinPotentials[`${c.id}:A1`] ?? [];
      const pRst = pinPotentials[`${c.id}:R`] ?? [];
      const pA2 = pinPotentials[`${c.id}:A2`] ?? [];
      const pulseOn = hasValidSupplyAcross(pCnt, pA2) && !shortCircuitActive;
      const resetOn = hasValidSupplyAcross(pRst, pA2) && !shortCircuitActive;
      const prevPulse = Boolean(nextMem.counterPrevPulse[c.id]);
      let val = nextMem.counterValue[c.id] ?? 0;
      const target = Math.max(1, c.params.countTarget ?? 3);

      if (resetOn) {
        val = 0;
      } else if (pulseOn && !prevPulse) {
        val += 1;
      }
      nextMem.counterPrevPulse[c.id] = pulseOn;
      nextMem.counterValue[c.id] = val;
      const done = val >= target;
      if (done) nextMem.energizedTags[c.tag] = true;

      compState[c.id] = {
        energized: pulseOn || done,
        counterValue: val,
        counterDone: done,
      };
    } else if (c.type === 'vfd_drive') {
      const p1 = (pinPotentials[`${c.id}:L1`] ?? []).find(isAcPhase);
      const p2 = (pinPotentials[`${c.id}:L2`] ?? []).find(isAcPhase);
      const p3 = (pinPotentials[`${c.id}:L3`] ?? []).find(isAcPhase);
      const powered = new Set([p1, p2, p3].filter(Boolean)).size === 3 && !shortCircuitActive;
      const pFwd = pinPotentials[`${c.id}:FWD`] ?? [];
      const pCom = pinPotentials[`${c.id}:COM`] ?? [];
      const vfdRun = powered && hasValidSupplyAcross(pFwd, pCom);
      const freq = Math.max(5, Math.min(60, c.params.vfdFrequencyHz ?? 50));

      if (vfdRun) {
        for (const pin of ['U', 'V', 'W']) {
          const g = nodeGroupId[`${c.id}:${pin}`];
          if (g) vfdFreqByNodeGroup[g] = freq;
        }
      }
      compState[c.id] = {
        energized: powered,
        vfdRunning: vfdRun,
        vfdOutputHz: vfdRun ? freq : 0,
      };
    } else if (c.type === 'soft_starter') {
      const p1 = (pinPotentials[`${c.id}:L1`] ?? []).find(isAcPhase);
      const p2 = (pinPotentials[`${c.id}:L2`] ?? []).find(isAcPhase);
      const p3 = (pinPotentials[`${c.id}:L3`] ?? []).find(isAcPhase);
      const powered = new Set([p1, p2, p3].filter(Boolean)).size === 3 && !shortCircuitActive;
      const pRun = pinPotentials[`${c.id}:RUN`] ?? [];
      const pCom = pinPotentials[`${c.id}:COM`] ?? [];
      const runCmd = powered && hasValidSupplyAcross(pRun, pCom);

      const initPct = Math.max(20, Math.min(85, c.params.initialVoltagePct ?? 40));
      const rampUp = Math.max(0.5, c.params.rampUpSeconds ?? 4);
      const rampDown = Math.max(0, c.params.rampDownSeconds ?? 3);
      let pct = nextMem.softStarterPct?.[c.id] ?? 0;

      if (runCmd) {
        if (pct < initPct) pct = initPct;
        else pct = Math.min(100, pct + ((100 - initPct) / rampUp) * dt);
      } else if (powered && pct > 0 && rampDown > 0) {
        pct = Math.max(0, pct - (100 / rampDown) * dt);
      } else {
        pct = 0;
      }

      nextMem.softStarterPct![c.id] = pct;
      if (pct > 0) {
        for (const pin of ['T1', 'T2', 'T3']) {
          const g = nodeGroupId[`${c.id}:${pin}`];
          if (g) softStarterRatioByNodeGroup[g] = pct / 100;
        }
      }
      compState[c.id] = {
        energized: powered,
        softStarterRunning: pct > 0,
        softStarterPercent: Math.round(pct),
      };
    } else if (c.type === 'plc_unit') {
      const pV24 = pinPotentials[`${c.id}:V24`] ?? [];
      const pV0 = pinPotentials[`${c.id}:V0`] ?? [];
      const powered = hasValidSupplyAcross(pV24, pV0) && !shortCircuitActive;
      const i0 = powered && (pinPotentials[`${c.id}:I0`] ?? []).some((p) => p === 'DC24' || isAcPhase(p));
      const i1 = powered && (pinPotentials[`${c.id}:I1`] ?? []).some((p) => p === 'DC24' || isAcPhase(p));
      const prog = c.params.plcProgram ?? 'DIRECT';
      let q0 = false;
      let q1 = false;
      if (powered) {
        if (prog === 'DIRECT') {
          q0 = i0;
          q1 = i1;
        } else if (prog === 'AND') {
          q0 = i0 && i1;
          q1 = !q0;
        } else if (prog === 'OR') {
          q0 = i0 || i1;
          q1 = !q0;
        } else if (prog === 'LATCH') {
          let lat = Boolean(nextMem.plcLatched[c.id]);
          if (i1) lat = false;
          else if (i0) lat = true;
          nextMem.plcLatched[c.id] = lat;
          q0 = lat;
          q1 = !lat;
        }
      } else {
        nextMem.plcLatched[c.id] = false;
      }
      compState[c.id] = {
        energized: powered,
        plcInputs: { i0, i1 },
        plcOutputs: { q0, q1 },
      };
    } else if (c.type === 'panel_meter') {
      const p1 = pinPotentials[`${c.id}:V1`] ?? [];
      const p2 = pinPotentials[`${c.id}:V2`] ?? [];
      const volts = shortCircuitActive ? 0 : measureVoltageAcross(p1, p2);
      compState[c.id] = {
        energized: volts > 0,
        measuredVoltage: volts,
      };
    }
  }

  // Compute Motor & Resistive/Electronic Load states & currents
  let totalPowerKw = 0;
  let activeCurrentA = 0;
  const motorCurrentByNodeGroup: Record<number, number> = {};

  for (const c of components) {
    const loadRatio = (c.params.loadPercent ?? 100) / 100;
    const ratedI = c.params.ratedCurrent ?? 4.14;
    const ratedKw = c.params.ratedPowerKw ?? 2.2;

    if (c.type === 'motor_3p') {
      const pU = (pinPotentials[`${c.id}:U`] ?? []).find(isAcPhase);
      const pV = (pinPotentials[`${c.id}:V`] ?? []).find(isAcPhase);
      const pW = (pinPotentials[`${c.id}:W`] ?? []).find(isAcPhase);
      const present = [pU, pV, pW].filter(Boolean) as Potential[];
      const unique = new Set(present);

      if (unique.size === 3 && !shortCircuitActive) {
        const seq = `${pU}${pV}${pW}`;
        const isCW = seq === 'L1L2L3' || seq === 'L2L3L1' || seq === 'L3L1L2';
        const vfdFreq =
          vfdFreqByNodeGroup[nodeGroupId[`${c.id}:U`]] ??
          vfdFreqByNodeGroup[nodeGroupId[`${c.id}:V`]] ??
          vfdFreqByNodeGroup[nodeGroupId[`${c.id}:W`]];
        const softRatio =
          softStarterRatioByNodeGroup[nodeGroupId[`${c.id}:U`]] ??
          softStarterRatioByNodeGroup[nodeGroupId[`${c.id}:V`]] ??
          softStarterRatioByNodeGroup[nodeGroupId[`${c.id}:W`]];

        const effFreq = vfdFreq ?? 50;
        const speedRatio = (effFreq / 50) * (softRatio ?? 1);
        const amps = Number(
          (ratedI * Math.max(0.35, loadRatio) * (softRatio ? 0.35 + 0.65 * softRatio : 0.4 + 0.6 * (effFreq / 50))).toFixed(2)
        );
        totalPowerKw += ratedKw * loadRatio * speedRatio;
        activeCurrentA += amps;
        compState[c.id] = {
          energized: true,
          motorRunning: true,
          motorDirection: isCW ? 'CW' : 'CCW',
          motorMode: vfdFreq ? 'VFD' : softRatio && softRatio < 1 ? 'SOFT_START' : 'DOL',
          currentAmps: amps,
          motorFrequencyHz: effFreq,
          motorRpm: Math.round(effFreq * 29 * (softRatio ?? 1)),
        };
        for (const pin of ['U', 'V', 'W']) {
          const g = nodeGroupId[`${c.id}:${pin}`];
          if (g) motorCurrentByNodeGroup[g] = Math.max(motorCurrentByNodeGroup[g] ?? 0, amps);
        }
      } else if (unique.size === 2 && !shortCircuitActive) {
        const amps = Number((ratedI * 1.75 * Math.max(0.6, loadRatio)).toFixed(2));
        activeCurrentA += amps;
        compState[c.id] = {
          energized: true,
          motorRunning: false,
          motorDirection: 'FAULT',
          motorMode: 'OFF',
          currentAmps: amps,
          fault: true,
          faultMessage: 'فقدان أحد الفازات (Single Phasing)',
        };
        for (const pin of ['U', 'V', 'W']) {
          const g = nodeGroupId[`${c.id}:${pin}`];
          if (g) motorCurrentByNodeGroup[g] = Math.max(motorCurrentByNodeGroup[g] ?? 0, amps);
        }
      } else {
        compState[c.id] = {
          energized: false,
          motorRunning: false,
          motorDirection: 'STOPPED',
          motorMode: 'OFF',
          currentAmps: 0,
        };
      }
    } else if (c.type === 'motor_3p_6') {
      const pU1 = (pinPotentials[`${c.id}:U1`] ?? []).find(isAcPhase);
      const pV1 = (pinPotentials[`${c.id}:V1`] ?? []).find(isAcPhase);
      const pW1 = (pinPotentials[`${c.id}:W1`] ?? []).find(isAcPhase);
      const unique1 = new Set([pU1, pV1, pW1].filter(Boolean));

      const gU2 = nodeGroupId[`${c.id}:U2`];
      const gV2 = nodeGroupId[`${c.id}:V2`];
      const gW2 = nodeGroupId[`${c.id}:W2`];
      const starShorted = Boolean(gU2 && gU2 === gV2 && gV2 === gW2);

      const pU2 = (pinPotentials[`${c.id}:U2`] ?? []).find(isAcPhase);
      const pV2 = (pinPotentials[`${c.id}:V2`] ?? []).find(isAcPhase);
      const pW2 = (pinPotentials[`${c.id}:W2`] ?? []).find(isAcPhase);
      const deltaConnected =
        !starShorted &&
        Boolean(pU2 && pV2 && pW2) &&
        new Set([pU2, pV2, pW2]).size === 3 &&
        pU1 !== pU2 &&
        pV1 !== pV2 &&
        pW1 !== pW2;

      if (unique1.size === 3 && (starShorted || deltaConnected) && !shortCircuitActive) {
        const seq = `${pU1}${pV1}${pW1}`;
        const isCW = seq === 'L1L2L3' || seq === 'L2L3L1' || seq === 'L3L1L2';
        const mode = deltaConnected ? 'DELTA' : 'STAR';
        const amps = Number(
          (ratedI * (mode === 'STAR' ? 0.36 : 1.0) * Math.max(0.35, loadRatio)).toFixed(2)
        );
        totalPowerKw += ratedKw * (mode === 'STAR' ? 0.36 : 1.0) * loadRatio;
        activeCurrentA += amps;
        compState[c.id] = {
          energized: true,
          motorRunning: true,
          motorDirection: isCW ? 'CW' : 'CCW',
          motorMode: mode,
          currentAmps: amps,
        };
        for (const pin of ['U1', 'V1', 'W1']) {
          const g = nodeGroupId[`${c.id}:${pin}`];
          if (g) motorCurrentByNodeGroup[g] = Math.max(motorCurrentByNodeGroup[g] ?? 0, amps);
        }
      } else {
        compState[c.id] = {
          energized: false,
          motorRunning: false,
          motorDirection: 'STOPPED',
          motorMode: 'OFF',
          currentAmps: 0,
        };
      }
    } else if (c.type === 'motor_1p') {
      const pL = pinPotentials[`${c.id}:L`] ?? [];
      const pN = pinPotentials[`${c.id}:N`] ?? [];
      if (hasValidSupplyAcross(pL, pN) && !shortCircuitActive) {
        const amps = Number((ratedI * Math.max(0.35, loadRatio)).toFixed(2));
        totalPowerKw += ratedKw * loadRatio;
        activeCurrentA += amps;
        compState[c.id] = {
          energized: true,
          motorRunning: true,
          motorDirection: 'CW',
          motorMode: 'SINGLE_PHASE',
          currentAmps: amps,
        };
        const g = nodeGroupId[`${c.id}:L`];
        if (g) motorCurrentByNodeGroup[g] = Math.max(motorCurrentByNodeGroup[g] ?? 0, amps);
      } else {
        compState[c.id] = {
          energized: false,
          motorRunning: false,
          motorDirection: 'STOPPED',
          motorMode: 'OFF',
          currentAmps: 0,
        };
      }
    } else if (c.type === 'resistor_1p') {
      const p1 = pinPotentials[`${c.id}:1`] ?? [];
      const p2 = pinPotentials[`${c.id}:2`] ?? [];
      const volts = shortCircuitActive ? 0 : measureVoltageAcross(p1, p2);
      const ohm = Math.max(1, c.params.resistanceOhm ?? 1000);
      const amps = volts > 0 ? volts / ohm : 0;
      const ma = amps * 1000;
      if (amps > 0) {
        activeCurrentA += amps;
        totalPowerKw += (volts * amps) / 1000;
        const g1 = nodeGroupId[`${c.id}:1`];
        if (g1) motorCurrentByNodeGroup[g1] = Math.max(motorCurrentByNodeGroup[g1] ?? 0, amps);
      }
      compState[c.id] = {
        energized: volts > 0,
        currentAmps: Number(amps.toFixed(3)),
        resistorCurrentMa: Number(ma.toFixed(1)),
      };
    } else if (c.type === 'capacitor_1p') {
      const p1 = pinPotentials[`${c.id}:1`] ?? [];
      const p2 = pinPotentials[`${c.id}:2`] ?? [];
      const volts = shortCircuitActive ? 0 : measureVoltageAcross(p1, p2);
      compState[c.id] = { energized: volts > 0 };
    } else if (c.type === 'diode_1p') {
      compState[c.id] = {
        energized: Boolean(diodeConductingByComp[c.id]) && !shortCircuitActive,
        diodeConducting: Boolean(diodeConductingByComp[c.id]) && !shortCircuitActive,
      };
    }
  }

  // Update Circuit Breaker Overcurrent / Short-Circuit Trip Protection
  for (const c of components) {
    if (['mcb_3p', 'mcb_1p', 'mccb_3p', 'rccb_4p', 'fuse_1p'].includes(c.type)) {
      const outPins =
        c.type === 'mcb_3p' || c.type === 'mccb_3p'
          ? ['2', '4', '6']
          : c.type === 'rccb_4p'
            ? ['2', '4', '6', 'N2']
            : ['2'];
      const amps = outPins.reduce(
        (maxA, p) => Math.max(maxA, motorCurrentByNodeGroup[nodeGroupId[`${c.id}:${p}`]] ?? 0),
        0
      );
      const defaultIn =
        c.type === 'mccb_3p' ? 100 : c.type === 'mcb_3p' ? 32 : c.type === 'rccb_4p' ? 40 : 10;
      const ratedIn = Math.max(1, c.params.ratedCurrent ?? defaultIn);
      const magMult = getBreakerMagneticMult(c.params.tripCurve);
      let tripped = Boolean(nextMem.breakerTripped?.[c.id]);
      let heat = nextMem.breakerHeat?.[c.id] ?? 0;

      if (!tripped && c.params.closed !== false) {
        if (amps >= ratedIn * magMult) {
          tripped = true;
          heat = 100;
        } else if (amps > ratedIn * 1.15) {
          const ratio = amps / ratedIn;
          heat = Math.min(100, heat + 18 * (ratio * ratio - 1) * dt);
          if (heat >= 100) tripped = true;
        } else {
          heat = Math.max(0, heat - 15 * dt);
        }
      } else if (c.params.closed === false) {
        // Turning breaker handle OFF clears trip latch so closing it again resets cleanly
        tripped = false;
        heat = 0;
      }

      nextMem.breakerTripped![c.id] = tripped;
      nextMem.breakerHeat![c.id] = heat;
      compState[c.id] = {
        energized: c.params.closed !== false && !tripped,
        isClosed: c.params.closed !== false && !tripped,
        breakerTripped: tripped,
        tripped,
        currentAmps: amps,
        fault: tripped,
        faultMessage: tripped
          ? `فصل ${c.tag} (${amps.toFixed(1)}A > In=${ratedIn}A)`
          : undefined,
      };
    }
  }

  // Update Thermal Overload relays (IEC Class 10 / 20 / 30 + AUTO/MANUAL Reset)
  for (const c of components) {
    if (c.type === 'overload_3p') {
      const amps = Math.max(
        motorCurrentByNodeGroup[nodeGroupId[`${c.id}:2`]] ?? 0,
        motorCurrentByNodeGroup[nodeGroupId[`${c.id}:4`]] ?? 0,
        motorCurrentByNodeGroup[nodeGroupId[`${c.id}:6`]] ?? 0
      );
      const tripI = Math.max(0.5, c.params.tripCurrent ?? 5.0);
      const tripClass = c.params.overloadClass ?? 10;
      // IEC Class factor: Class 10 = 1.0x speed, Class 20 = 0.5x speed, Class 30 = 0.33x speed
      const classFactor = 10 / Math.max(10, tripClass);
      const resetMode = c.params.overloadResetMode ?? 'MANUAL';

      let heat = nextMem.thermalPercent[c.tag] ?? 0;
      let tripped = Boolean(nextMem.overloadTripped[c.tag]);
      const testTripped = Boolean(nextMem.overloadTestTripped[c.tag]);

      if (testTripped) {
        heat = 100;
        tripped = true;
      } else if (!tripped) {
        if (amps > tripI) {
          const ratio = amps / tripI;
          const heatRate = 12 * classFactor * (ratio * ratio - 0.85);
          heat = Math.min(100, heat + heatRate * dt);
          if (heat >= 100) {
            tripped = true;
          }
        } else {
          heat = Math.max(0, heat - 8 * dt);
        }
      } else if (resetMode === 'AUTO') {
        // Auto-reset cools down and automatically re-closes 95-96 once cooled below 20%
        heat = Math.max(0, heat - 12 * dt);
        if (heat <= 20) {
          tripped = false;
        }
      }

      nextMem.thermalPercent[c.tag] = heat;
      nextMem.overloadTripped[c.tag] = tripped;

      const timeToTrip =
        amps > tripI && !tripped
          ? Math.max(1, Math.round((100 - heat) / (12 * classFactor * ((amps / tripI) ** 2 - 0.85)) / 60))
          : amps > 0
            ? 18
            : 0;

      compState[c.id] = {
        energized: amps > 0,
        currentAmps: amps,
        thermalPercent: Math.round(heat),
        tripped,
        testTripped,
        timeToTripMinutes: timeToTrip,
      };
    }
  }

  // Populate remaining component runtime states
  for (const c of components) {
    if (compState[c.id]) continue;

    if (c.type === 'coil_km' || c.type === 'coil_ka' || c.type === 'solenoid' || c.type === 'pneumatic_valve') {
      const p1 = pinPotentials[`${c.id}:A1`] ?? [];
      const p2 = pinPotentials[`${c.id}:A2`] ?? [];
      compState[c.id] = { energized: hasValidSupplyAcross(p1, p2) && !shortCircuitActive };
    } else if (c.type === 'gen_3p') {
      const gm = c.params.generatorMode ?? 'RUN';
      const genOn = gm === 'RUN' || (gm === 'AUTO' && anyAtsNeedsAutoGen);
      compState[c.id] = { energized: genOn, generatorRunning: genOn };
    } else if (c.type === 'transformer_1p') {
      const p1 = pinPotentials[`${c.id}:P1`] ?? [];
      const p2 = pinPotentials[`${c.id}:P2`] ?? [];
      compState[c.id] = { energized: hasValidSupplyAcross(p1, p2) && !shortCircuitActive };
    } else if (c.type === 'battery_24v') {
      compState[c.id] = { energized: c.params.closed !== false, isClosed: c.params.closed !== false };
    } else if (c.type === 'junction_node') {
      const hasAny = (pinPotentials[`${c.id}:T`] ?? []).length > 0;
      compState[c.id] = { energized: hasAny, isClosed: true };
    } else if (c.type === 'pneumatic_cylinder') {
      const ext = Boolean(activeTags[c.tag]) && !shortCircuitActive;
      compState[c.id] = { energized: ext, cylinderExtended: ext };
    } else if (c.type === 'lamp' || c.type === 'buzzer') {
      const p1 = pinPotentials[`${c.id}:X1`] ?? [];
      const p2 = pinPotentials[`${c.id}:X2`] ?? [];
      compState[c.id] = { energized: hasValidSupplyAcross(p1, p2) && !shortCircuitActive };
    } else if (c.type === 'smps_24v') {
      const pL = pinPotentials[`${c.id}:L`] ?? [];
      const pN = pinPotentials[`${c.id}:N`] ?? [];
      compState[c.id] = { energized: hasValidSupplyAcross(pL, pN) && !shortCircuitActive };
    } else if (
      c.type === 'sensor_inductive' ||
      c.type === 'sensor_capacitive' ||
      c.type === 'sensor_photo'
    ) {
      const pPos = pinPotentials[`${c.id}:bn`] ?? [];
      const pNeg = pinPotentials[`${c.id}:bu`] ?? [];
      const powered = hasValidSupplyAcross(pPos, pNeg);
      const mode = c.params.sensorMode ?? 'NO';
      const outputActive = powered && (mode === 'NO' ? Boolean(c.params.triggered) : !c.params.triggered);
      compState[c.id] = { energized: outputActive, isClosed: outputActive };
    } else if (c.type === 'overload_nc' || c.type === 'overload_no') {
      const tripped = Boolean(nextMem.overloadTripped[c.tag]);
      const testTripped = Boolean(nextMem.overloadTestTripped[c.tag]);
      const thermalPercent = Math.round(nextMem.thermalPercent[c.tag] ?? 0);
      const isClosed = c.type === 'overload_nc' ? !tripped : tripped;
      compState[c.id] = {
        energized: false,
        isClosed,
        tripped,
        testTripped,
        thermalPercent,
        currentAmps: 0,
      };
    } else if (c.type === 'phase_relay') {
      const healthy = Boolean(phaseHealthyByComp[c.id]);
      const reversed = Boolean(phaseReversedByComp[c.id]);
      compState[c.id] = {
        energized: healthy,
        phaseHealthy: healthy,
        phaseReversed: reversed,
        isClosed: healthy,
        fault: reversed,
      };
    } else if (c.type === 'generic_symbol') {
      const pins = c.params.customPins ?? [];
      const beh = c.params.genericBehavior ?? 'pass';
      let energized = false;
      let isClosed = false;
      let measuredVoltage = 0;
      if (pins.length >= 2) {
        const p1 = pinPotentials[`${c.id}:${pins[0].id}`] ?? [];
        const p2 = pinPotentials[`${c.id}:${pins[1].id}`] ?? [];
        if (beh === 'coil' || beh === 'load') {
          energized = hasValidSupplyAcross(p1, p2) && !shortCircuitActive;
        } else if (beh === 'meter') {
          measuredVoltage = measureVoltageAcross(p1, p2);
          energized = measuredVoltage > 0;
        } else if (beh === 'switch_no') {
          isClosed = Boolean(c.params.closed || activeTags[c.tag]);
          energized = isClosed && p1.length > 0;
        } else if (beh === 'switch_nc') {
          isClosed = !c.params.closed && !activeTags[c.tag];
          energized = isClosed && p1.length > 0;
        } else if (beh === 'sensor') {
          isClosed = Boolean(c.params.triggered);
          energized = isClosed && p1.length > 0;
        } else {
          isClosed = c.params.closed !== false;
          energized = isClosed && (p1.length > 0 || p2.length > 0);
        }
      }
      compState[c.id] = {
        energized,
        isClosed,
        measuredVoltage: beh === 'meter' ? measuredVoltage : undefined,
      };
    } else {
      const isClosed = computeStaticClosed(
        c,
        activeTags,
        timerDoneByTag,
        nextMem.overloadTripped,
        nextMem.breakerTripped ?? {}
      );
      compState[c.id] = {
        energized: isClosed,
        isClosed,
      };
    }
  }

  // Determine wire display potential (color)
  const wirePotentials: Record<string, Potential | 'SHORT' | null> = {};
  for (const w of wires) {
    const pFrom = pinPotentials[`${w.fromCompId}:${w.fromPinId}`] ?? [];
    const pTo = pinPotentials[`${w.toCompId}:${w.toPinId}`] ?? [];
    const merged = Array.from(new Set([...pFrom, ...pTo]));
    if (merged.length === 0) {
      wirePotentials[w.id] = null;
    } else if (detectConflict(merged)) {
      wirePotentials[w.id] = 'SHORT';
    } else {
      const priority: Potential[] = ['L1', 'L2', 'L3', 'DC24', 'N', 'DC0', 'PE'];
      const chosen = priority.find((p) => merged.includes(p)) ?? merged[0];
      wirePotentials[w.id] = chosen;
    }
  }

  const diagnostics = analyzeCircuitDiagnostics(
    components,
    wires,
    pinPotentials,
    compState,
    shortCircuitActive,
    shortCircuitMessage,
    true
  );

  return {
    state: {
      running: true,
      pinPotentials,
      wirePotentials,
      compState,
      shortCircuitActive,
      shortCircuitMessage,
      totalPowerKw: Number(totalPowerKw.toFixed(2)),
      activeCurrentA: Number(activeCurrentA.toFixed(2)),
      diagnostics,
    },
    memory: nextMem,
  };
}

function computeStaticClosed(
  c: SchematicComponent,
  activeTags: Record<string, boolean>,
  timerDoneByTag: Record<string, boolean>,
  overloadTripped: Record<string, boolean>,
  breakerTripped: Record<string, boolean>
): boolean {
  switch (c.type) {
    case 'mcb_3p':
    case 'mcb_1p':
    case 'mccb_3p':
    case 'rccb_4p':
    case 'fuse_1p':
      return c.params.closed !== false && !breakerTripped[c.id];
    case 'contactor_3p':
    case 'aux_no':
      return Boolean(activeTags[c.tag]);
    case 'aux_nc':
      return !activeTags[c.tag];
    case 'timer_no':
      return Boolean(timerDoneByTag[c.tag]);
    case 'timer_nc':
      return !timerDoneByTag[c.tag];
    case 'overload_nc':
      return !overloadTripped[c.tag];
    case 'overload_no':
      return Boolean(overloadTripped[c.tag]);
    case 'pb_no':
    case 'selector_2p':
      return Boolean(c.params.closed);
    case 'pb_nc':
      return !c.params.closed;
    case 'estop_nc':
      return !c.params.latched;
    case 'limit_no':
      return Boolean(c.params.triggered);
    case 'limit_nc':
      return !c.params.triggered;
    case 'float_switch':
    case 'pressure_switch':
    case 'thermostat':
      return isSensorContactClosed(c);
    default:
      return false;
  }
}

export function getPotentialColor(pot: Potential | 'SHORT' | null | undefined): string {
  switch (pot) {
    case 'L1':
      return '#ef4444';
    case 'L2':
      return '#eab308';
    case 'L3':
      return '#3b82f6';
    case 'N':
      return '#38bdf8';
    case 'PE':
      return '#22c55e';
    case 'DC24':
      return '#f97316';
    case 'DC0':
      return '#94a3b8';
    case 'SHORT':
      return '#ff2a5f';
    default:
      return '#475569';
  }
}

export function getPotentialLabel(pot: Potential | 'SHORT' | null | undefined, lang: 'ar' | 'en' = 'ar'): string {
  switch (pot) {
    case 'L1':
      return 'L1 (230/400V AC)';
    case 'L2':
      return 'L2 (230/400V AC)';
    case 'L3':
      return 'L3 (230/400V AC)';
    case 'N':
      return lang === 'en' ? 'N (Neutral 0V)' : 'N (0V البارد)';
    case 'PE':
      return lang === 'en' ? 'PE (Earth)' : 'PE (أرضي)';
    case 'DC24':
      return '+24V DC';
    case 'DC0':
      return '0V DC';
    case 'SHORT':
      return lang === 'en' ? 'SHORT CIRCUIT!' : 'قصر كهربائي!';
    default:
      return lang === 'en' ? 'De-energized (0V)' : 'غير مغذّى (0V)';
  }
}

export function formatPinVoltage(pots: Potential[] | undefined, lang: 'ar' | 'en' = 'ar'): string {
  if (!pots || pots.length === 0) return lang === 'en' ? '0V (Floating)' : '0V (غير متصل)';
  if (detectConflict(pots)) return lang === 'en' ? 'SHORT FAULT!' : 'قصر كهربائي!';
  const priority: Potential[] = ['L1', 'L2', 'L3', 'DC24', 'N', 'DC0', 'PE'];
  const p = priority.find((k) => pots.includes(k)) ?? pots[0];
  return getPotentialLabel(p, lang);
}
