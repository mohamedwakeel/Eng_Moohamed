/**
 * ELAPPRO Automated Electrical Simulation Engine Verification Suite
 * Tests 7 canonical industrial control & power circuits + fault diagnostics directly
 * against `solveCircuitStep` and `analyzeCircuitDiagnostics`.
 *
 * Run with: npx tsx scripts/test-simulation-engine.ts
 */

import { createInitialMemory, solveCircuitStep, SolverMemory } from '../src/sim/solver';
import { SchematicComponent, SchematicWire, SimulationState } from '../src/sim/types';

let passed = 0;
let failed = 0;

function assert(cond: boolean, label: string, detail = ''): void {
  if (cond) {
    passed++;
    console.log(`  [PASS] ${label}`);
  } else {
    failed++;
    console.error(`  [FAIL] ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

function wire(
  id: string,
  fromCompId: string,
  fromPinId: string,
  toCompId: string,
  toPinId: string
): SchematicWire {
  return { id, fromCompId, fromPinId, toCompId, toPinId, waypoints: [] };
}

function stepMany(
  components: SchematicComponent[],
  wires: SchematicWire[],
  memory: SolverMemory,
  steps: number,
  dt = 0.05
): { state: SimulationState; memory: SolverMemory } {
  let mem = memory;
  let state!: SimulationState;
  for (let i = 0; i < steps; i++) {
    const res = solveCircuitStep(components, wires, mem, true, dt);
    state = res.state;
    mem = res.memory;
  }
  return { state, memory: mem };
}

// ============================================================================
// TEST 1: DOL Motor Starter + Latch + Overload Class 10 vs Class 30 + Reset
// ============================================================================
console.log('\n=== TEST 1: DOL Motor Starter, Latch & Overload IEC Trip Classes ===');
{
  const buildDol = (tripClass: 10 | 20 | 30, resetMode: 'MANUAL' | 'AUTO', tripCurrent: number) => {
    const comps: SchematicComponent[] = [
      { id: 'l1', type: 'source_l1', tag: 'L1', x: 0, y: 0, params: {} },
      { id: 'l2', type: 'source_l2', tag: 'L2', x: 40, y: 0, params: {} },
      { id: 'l3', type: 'source_l3', tag: 'L3', x: 80, y: 0, params: {} },
      { id: 'n', type: 'source_n', tag: 'N', x: 120, y: 0, params: {} },
      { id: 'qf', type: 'mcb_3p', tag: 'QF1', x: 0, y: 80, params: { closed: true, ratedCurrent: 32, tripCurve: 'C' } },
      { id: 'km_p', type: 'contactor_3p', tag: 'KM1', x: 0, y: 160, params: { ratedCurrent: 25 } },
      {
        id: 'ol',
        type: 'overload_3p',
        tag: 'FR1',
        x: 0,
        y: 240,
        params: { tripCurrent, overloadClass: tripClass, overloadResetMode: resetMode },
      },
      { id: 'm1', type: 'motor_3p', tag: 'M1', x: 0, y: 320, params: { ratedPowerKw: 5.5, ratedCurrent: 11.2, loadPercent: 100 } },
      { id: 'ol_nc', type: 'overload_nc', tag: 'FR1', x: 240, y: 80, params: {} },
      { id: 'stop', type: 'pb_nc', tag: 'SB1', x: 240, y: 160, params: { closed: false } },
      { id: 'start', type: 'pb_no', tag: 'SB2', x: 240, y: 240, params: { closed: false } },
      { id: 'latch', type: 'aux_no', tag: 'KM1', x: 320, y: 240, params: {} },
      { id: 'coil', type: 'coil_km', tag: 'KM1', x: 240, y: 320, params: { coilVoltage: 230, coilType: 'AC' } },
    ];
    const wires: SchematicWire[] = [
      wire('w1', 'l1', 'out', 'qf', '1'),
      wire('w2', 'l2', 'out', 'qf', '3'),
      wire('w3', 'l3', 'out', 'qf', '5'),
      wire('w4', 'qf', '2', 'km_p', '1'),
      wire('w5', 'qf', '4', 'km_p', '3'),
      wire('w6', 'qf', '6', 'km_p', '5'),
      wire('w7', 'km_p', '2', 'ol', '1'),
      wire('w8', 'km_p', '4', 'ol', '3'),
      wire('w9', 'km_p', '6', 'ol', '5'),
      wire('w10', 'ol', '2', 'm1', 'U'),
      wire('w11', 'ol', '4', 'm1', 'V'),
      wire('w12', 'ol', '6', 'm1', 'W'),
      wire('w13', 'l1', 'out', 'ol_nc', '95'),
      wire('w14', 'ol_nc', '96', 'stop', '11'),
      wire('w15', 'stop', '12', 'start', '13'),
      wire('w16', 'stop', '12', 'latch', '13'),
      wire('w17', 'start', '14', 'coil', 'A1'),
      wire('w18', 'latch', '14', 'coil', 'A1'),
      wire('w19', 'coil', 'A2', 'n', 'out'),
    ];
    return { comps, wires };
  };

  const { comps, wires } = buildDol(10, 'MANUAL', 14);
  let mem = createInitialMemory();

  let res = stepMany(comps, wires, mem, 4);
  mem = res.memory;
  assert(!res.state.compState['m1']?.motorRunning, 'DOL idle: Motor M1 is stopped before Start');

  comps.find((c) => c.id === 'start')!.params.closed = true;
  res = stepMany(comps, wires, mem, 4);
  mem = res.memory;
  assert(Boolean(res.state.compState['coil']?.energized), 'DOL Start pressed: KM1 coil energized');
  assert(
    res.state.compState['m1']?.motorRunning === true && res.state.compState['m1']?.motorDirection === 'CW',
    'DOL Start pressed: Motor M1 running CW'
  );

  comps.find((c) => c.id === 'start')!.params.closed = false;
  res = stepMany(comps, wires, mem, 6);
  mem = res.memory;
  assert(Boolean(res.state.compState['coil']?.energized), 'DOL Start released: KM1 remains latched via aux_no');
  assert(Boolean(res.state.compState['m1']?.motorRunning), 'DOL Start released: Motor M1 keeps running');

  const timeToTrip = (tripClass: 10 | 30): number => {
    const sim = buildDol(tripClass, 'MANUAL', 6.0);
    sim.comps.find((c) => c.id === 'start')!.params.closed = true;
    let m = createInitialMemory();
    for (let step = 1; step <= 400; step++) {
      if (step === 3) sim.comps.find((c) => c.id === 'start')!.params.closed = false;
      const r = solveCircuitStep(sim.comps, sim.wires, m, true, 0.1);
      m = r.memory;
      if (r.state.compState['ol']?.tripped) {
        return step * 0.1;
      }
    }
    return Infinity;
  };

  const tClass10 = timeToTrip(10);
  const tClass30 = timeToTrip(30);
  assert(
    Number.isFinite(tClass10) && Number.isFinite(tClass30) && tClass10 < tClass30,
    `Overload IEC Class 10 trips faster than Class 30 (${tClass10.toFixed(1)}s < ${tClass30.toFixed(1)}s)`
  );

  const autoSim = buildDol(10, 'AUTO', 6.0);
  autoSim.comps.find((c) => c.id === 'start')!.params.closed = true;
  let autoMem = createInitialMemory();
  let trippedNow = false;
  for (let i = 0; i < 200; i++) {
    if (i === 3) autoSim.comps.find((c) => c.id === 'start')!.params.closed = false;
    const r = solveCircuitStep(autoSim.comps, autoSim.wires, autoMem, true, 0.1);
    autoMem = r.memory;
    if (r.state.compState['ol']?.tripped) {
      trippedNow = true;
      break;
    }
  }
  assert(trippedNow, 'Overload AUTO mode tripped under overcurrent');
  const coolRes = stepMany(autoSim.comps, autoSim.wires, autoMem, 200, 0.1);
  assert(!coolRes.state.compState['ol']?.tripped, 'Overload AUTO reset cleared trip after cooling');
}

// ============================================================================
// TEST 2: Forward / Reverse Motor Starter with Electrical Interlock
// ============================================================================
console.log('\n=== TEST 2: Forward / Reverse Starter with Electrical Interlock ===');
{
  const comps: SchematicComponent[] = [
    { id: 'l1', type: 'source_l1', tag: 'L1', x: 0, y: 0, params: {} },
    { id: 'l2', type: 'source_l2', tag: 'L2', x: 40, y: 0, params: {} },
    { id: 'l3', type: 'source_l3', tag: 'L3', x: 80, y: 0, params: {} },
    { id: 'n', type: 'source_n', tag: 'N', x: 120, y: 0, params: {} },
    { id: 'km1_p', type: 'contactor_3p', tag: 'KM1', x: 0, y: 120, params: {} },
    { id: 'km2_p', type: 'contactor_3p', tag: 'KM2', x: 120, y: 120, params: {} },
    { id: 'm1', type: 'motor_3p', tag: 'M1', x: 60, y: 260, params: { ratedPowerKw: 4, ratedCurrent: 8.5 } },
    { id: 'pb_fwd', type: 'pb_no', tag: 'SB1', x: 260, y: 60, params: { closed: false } },
    { id: 'il_km2', type: 'aux_nc', tag: 'KM2', x: 260, y: 140, params: {} },
    { id: 'c_km1', type: 'coil_km', tag: 'KM1', x: 260, y: 220, params: { coilVoltage: 230, coilType: 'AC' } },
    { id: 'pb_rev', type: 'pb_no', tag: 'SB2', x: 360, y: 60, params: { closed: false } },
    { id: 'il_km1', type: 'aux_nc', tag: 'KM1', x: 360, y: 140, params: {} },
    { id: 'c_km2', type: 'coil_km', tag: 'KM2', x: 360, y: 220, params: { coilVoltage: 230, coilType: 'AC' } },
  ];
  const wires: SchematicWire[] = [
    wire('w1', 'l1', 'out', 'km1_p', '1'),
    wire('w2', 'l2', 'out', 'km1_p', '3'),
    wire('w3', 'l3', 'out', 'km1_p', '5'),
    wire('w4', 'km1_p', '2', 'm1', 'U'),
    wire('w5', 'km1_p', '4', 'm1', 'V'),
    wire('w6', 'km1_p', '6', 'm1', 'W'),
    wire('w7', 'l1', 'out', 'km2_p', '1'),
    wire('w8', 'l3', 'out', 'km2_p', '3'),
    wire('w9', 'l2', 'out', 'km2_p', '5'),
    wire('w10', 'km2_p', '2', 'm1', 'U'),
    wire('w11', 'km2_p', '4', 'm1', 'V'),
    wire('w12', 'km2_p', '6', 'm1', 'W'),
    wire('w13', 'l1', 'out', 'pb_fwd', '13'),
    wire('w14', 'pb_fwd', '14', 'il_km2', '21'),
    wire('w15', 'il_km2', '22', 'c_km1', 'A1'),
    wire('w16', 'c_km1', 'A2', 'n', 'out'),
    wire('w17', 'l1', 'out', 'pb_rev', '13'),
    wire('w18', 'pb_rev', '14', 'il_km1', '21'),
    wire('w19', 'il_km1', '22', 'c_km2', 'A1'),
    wire('w20', 'c_km2', 'A2', 'n', 'out'),
  ];

  let mem = createInitialMemory();
  comps.find((c) => c.id === 'pb_fwd')!.params.closed = true;
  let r = stepMany(comps, wires, mem, 4);
  mem = r.memory;
  assert(
    r.state.compState['m1']?.motorRunning === true && r.state.compState['m1']?.motorDirection === 'CW',
    'Forward command runs motor CW'
  );

  comps.find((c) => c.id === 'pb_rev')!.params.closed = true;
  r = stepMany(comps, wires, mem, 4);
  mem = r.memory;
  assert(!r.state.compState['c_km2']?.energized, 'Electrical interlock blocks KM2 while KM1 is energized');
  assert(!r.state.shortCircuitActive, 'No short circuit occurs because interlock prevents dual conduction');

  comps.find((c) => c.id === 'pb_fwd')!.params.closed = false;
  r = stepMany(comps, wires, mem, 6);
  mem = r.memory;
  assert(Boolean(r.state.compState['c_km2']?.energized), 'Releasing Forward allows KM2 to energize');
  assert(
    r.state.compState['m1']?.motorRunning === true && r.state.compState['m1']?.motorDirection === 'CCW',
    'KM2 phase swap reverses motor direction to CCW'
  );
}

// ============================================================================
// TEST 3: Star-Delta Starter with Dedicated Star-Delta Timer & Dead-Time
// ============================================================================
console.log('\n=== TEST 3: Star-Delta Starter with Dead-Time Transition ===');
{
  const comps: SchematicComponent[] = [
    { id: 'l1', type: 'source_l1', tag: 'L1', x: 0, y: 0, params: {} },
    { id: 'l2', type: 'source_l2', tag: 'L2', x: 40, y: 0, params: {} },
    { id: 'l3', type: 'source_l3', tag: 'L3', x: 80, y: 0, params: {} },
    { id: 'n', type: 'source_n', tag: 'N', x: 120, y: 0, params: {} },
    { id: 'km_main', type: 'contactor_3p', tag: 'KM1', x: 0, y: 100, params: {} },
    { id: 'km_delta', type: 'contactor_3p', tag: 'KM2', x: 100, y: 100, params: {} },
    { id: 'km_star', type: 'contactor_3p', tag: 'KM3', x: 200, y: 100, params: {} },
    { id: 'm6', type: 'motor_3p_6', tag: 'M1', x: 80, y: 240, params: { ratedPowerKw: 15, ratedCurrent: 28 } },
    { id: 'c_main', type: 'coil_km', tag: 'KM1', x: 320, y: 120, params: { coilVoltage: 230, coilType: 'AC' } },
    { id: 'kt', type: 'timer_star_delta', tag: 'KT1', x: 420, y: 120, params: { delaySeconds: 0.5, deadTimeMs: 200, coilVoltage: 230, coilType: 'AC' } },
    { id: 'c_star', type: 'coil_km', tag: 'KM3', x: 380, y: 240, params: { coilVoltage: 230, coilType: 'AC' } },
    { id: 'c_delta', type: 'coil_km', tag: 'KM2', x: 480, y: 240, params: { coilVoltage: 230, coilType: 'AC' } },
  ];
  const wires: SchematicWire[] = [
    wire('w1', 'l1', 'out', 'km_main', '1'),
    wire('w2', 'l2', 'out', 'km_main', '3'),
    wire('w3', 'l3', 'out', 'km_main', '5'),
    wire('w4', 'km_main', '2', 'm6', 'U1'),
    wire('w5', 'km_main', '4', 'm6', 'V1'),
    wire('w6', 'km_main', '6', 'm6', 'W1'),
    wire('w7', 'l1', 'out', 'km_delta', '1'),
    wire('w8', 'l2', 'out', 'km_delta', '3'),
    wire('w9', 'l3', 'out', 'km_delta', '5'),
    wire('w10', 'km_delta', '2', 'm6', 'W2'),
    wire('w11', 'km_delta', '4', 'm6', 'U2'),
    wire('w12', 'km_delta', '6', 'm6', 'V2'),
    wire('w13', 'km_star', '1', 'km_star', '3'),
    wire('w14', 'km_star', '3', 'km_star', '5'),
    wire('w15', 'km_star', '2', 'm6', 'W2'),
    wire('w16', 'km_star', '4', 'm6', 'U2'),
    wire('w17', 'km_star', '6', 'm6', 'V2'),
    wire('w18', 'l1', 'out', 'c_main', 'A1'),
    wire('w19', 'c_main', 'A2', 'n', 'out'),
    wire('w20', 'l1', 'out', 'kt', 'A1'),
    wire('w21', 'kt', 'A2', 'n', 'out'),
    wire('w22', 'l1', 'out', 'kt', '17'),
    wire('w23', 'kt', '18', 'c_star', 'A1'),
    wire('w24', 'c_star', 'A2', 'n', 'out'),
    wire('w25', 'kt', '28', 'c_delta', 'A1'),
    wire('w26', 'c_delta', 'A2', 'n', 'out'),
  ];

  let mem = createInitialMemory();
  let r = stepMany(comps, wires, mem, 4, 0.05);
  mem = r.memory;
  const starCurrent = r.state.compState['m6']?.currentAmps ?? 0;
  assert(
    r.state.compState['c_star']?.energized === true && !r.state.compState['c_delta']?.energized,
    'Star phase: KM3 (Star) ON, KM2 (Delta) OFF'
  );
  assert(
    r.state.compState['m6']?.motorMode === 'STAR',
    `Star phase: Motor M1 detected in STAR mode (I=${starCurrent.toFixed(1)}A)`
  );

  // Advance into dead-time window (0.50s..0.70s) and verify both Star and Delta coils open simultaneously
  let observedDeadTime = false;
  let observedBothOpen = false;
  for (let i = 0; i < 12; i++) {
    r = solveCircuitStep(comps, wires, mem, true, 0.05);
    mem = r.memory;
    if (r.state.compState['kt']?.inDeadTime) {
      observedDeadTime = true;
      if (!r.state.compState['c_star']?.energized && !r.state.compState['c_delta']?.energized) {
        observedBothOpen = true;
      }
    }
  }
  assert(observedDeadTime, 'Star-Delta timer entered dead-time pause before switching to Delta');
  assert(observedBothOpen, 'Dead-time transition: Both KM3 (Star) and KM2 (Delta) open simultaneously');

  // Phase 3: Delta mode
  r = stepMany(comps, wires, mem, 10, 0.05);
  mem = r.memory;
  const deltaCurrent = r.state.compState['m6']?.currentAmps ?? 0;
  assert(
    !r.state.compState['c_star']?.energized && r.state.compState['c_delta']?.energized === true,
    'Delta phase: KM3 (Star) OFF, KM2 (Delta) ON'
  );
  assert(
    r.state.compState['m6']?.motorMode === 'DELTA' && deltaCurrent > starCurrent * 2,
    `Delta phase: Motor M1 in DELTA mode with full current (${deltaCurrent.toFixed(1)}A > 2x ${starCurrent.toFixed(1)}A)`
  );
}

// ============================================================================
// TEST 4: ATS Automatic Transfer Switch + AUTO Standby Generator
// ============================================================================
console.log('\n=== TEST 4: ATS Automatic Transfer Switch & Generator Auto-Start ===');
{
  const comps: SchematicComponent[] = [
    { id: 'l1', type: 'source_l1', tag: 'L1', x: 0, y: 0, params: {} },
    { id: 'l2', type: 'source_l2', tag: 'L2', x: 40, y: 0, params: {} },
    { id: 'l3', type: 'source_l3', tag: 'L3', x: 80, y: 0, params: {} },
    { id: 'qf_m', type: 'mcb_3p', tag: 'QF1', x: 40, y: 80, params: { closed: true, ratedCurrent: 100 } },
    { id: 'gen', type: 'gen_3p', tag: 'G1', x: 240, y: 80, params: { generatorMode: 'AUTO', generatorKva: 50 } },
    {
      id: 'ats',
      type: 'ats_switch',
      tag: 'Q1',
      x: 140,
      y: 200,
      params: { atsMode: 'AUTO', atsPriority: 'MAINS', atsTransferDelay: 0.3 },
    },
    { id: 'm1', type: 'motor_3p', tag: 'M1', x: 140, y: 320, params: { ratedPowerKw: 7.5, ratedCurrent: 15 } },
  ];
  const wires: SchematicWire[] = [
    wire('w1', 'l1', 'out', 'qf_m', '1'),
    wire('w2', 'l2', 'out', 'qf_m', '3'),
    wire('w3', 'l3', 'out', 'qf_m', '5'),
    wire('w4', 'qf_m', '2', 'ats', 'M1'),
    wire('w5', 'qf_m', '4', 'ats', 'M2'),
    wire('w6', 'qf_m', '6', 'ats', 'M3'),
    wire('w7', 'gen', 'L1', 'ats', 'G1'),
    wire('w8', 'gen', 'L2', 'ats', 'G2'),
    wire('w9', 'gen', 'L3', 'ats', 'G3'),
    wire('w10', 'ats', 'O1', 'm1', 'U'),
    wire('w11', 'ats', 'O2', 'm1', 'V'),
    wire('w12', 'ats', 'O3', 'm1', 'W'),
  ];

  let mem = createInitialMemory();
  let r = stepMany(comps, wires, mem, 10, 0.05);
  mem = r.memory;
  assert(r.state.compState['ats']?.atsActiveSource === 'MAINS', 'ATS starts on MAINS priority');
  assert(Boolean(r.state.compState['m1']?.motorRunning), 'Load motor runs on MAINS');

  // Cut Mains breaker -> break-before-make delay -> AUTO generator auto-starts -> ATS transfers to GEN
  comps.find((c) => c.id === 'qf_m')!.params.closed = false;
  r = solveCircuitStep(comps, wires, mem, true, 0.05);
  mem = r.memory;
  assert(r.state.compState['ats']?.atsActiveSource === 'OFF', 'ATS enters break-before-make OFF state during transfer');

  r = stepMany(comps, wires, mem, 16, 0.05);
  mem = r.memory;
  assert(Boolean(r.state.compState['gen']?.generatorRunning), 'AUTO Standby Generator started automatically on Mains outage');
  assert(r.state.compState['ats']?.atsActiveSource === 'GEN', 'ATS transferred cleanly to GEN after transfer delay');
  assert(Boolean(r.state.compState['m1']?.motorRunning), 'Load motor running from standby Generator');

  // Restore Mains -> ATS returns to MAINS & AUTO generator stops
  comps.find((c) => c.id === 'qf_m')!.params.closed = true;
  r = stepMany(comps, wires, mem, 16, 0.05);
  mem = r.memory;
  assert(r.state.compState['ats']?.atsActiveSource === 'MAINS', 'ATS transfers back to MAINS once restored');
  assert(!r.state.compState['gen']?.generatorRunning, 'AUTO Standby Generator stops once Mains is restored');
}

// ============================================================================
// TEST 5: Soft Starter Voltage Ramp & VFD Frequency Control
// ============================================================================
console.log('\n=== TEST 5: Soft Starter Ramp & VFD Speed Control ===');
{
  const comps: SchematicComponent[] = [
    { id: 'l1', type: 'source_l1', tag: 'L1', x: 0, y: 0, params: {} },
    { id: 'l2', type: 'source_l2', tag: 'L2', x: 40, y: 0, params: {} },
    { id: 'l3', type: 'source_l3', tag: 'L3', x: 80, y: 0, params: {} },
    { id: 'p24', type: 'source_24v', tag: '+24V', x: 160, y: 0, params: {} },
    { id: 'p0', type: 'source_0v', tag: '0V', x: 200, y: 0, params: {} },
    {
      id: 'ss',
      type: 'soft_starter',
      tag: 'U1',
      x: 40,
      y: 120,
      params: { rampUpSeconds: 1.0, initialVoltagePct: 40, ratedCurrent: 32 },
    },
    { id: 'm_ss', type: 'motor_3p', tag: 'M1', x: 40, y: 260, params: { ratedPowerKw: 7.5, ratedCurrent: 15 } },
    { id: 'vfd', type: 'vfd_drive', tag: 'U2', x: 300, y: 120, params: { vfdFrequencyHz: 25 } },
    { id: 'm_vfd', type: 'motor_3p', tag: 'M2', x: 300, y: 260, params: { ratedPowerKw: 4, ratedCurrent: 8.5 } },
  ];
  const wires: SchematicWire[] = [
    wire('w1', 'l1', 'out', 'ss', 'L1'),
    wire('w2', 'l2', 'out', 'ss', 'L2'),
    wire('w3', 'l3', 'out', 'ss', 'L3'),
    wire('w4', 'p24', 'out', 'ss', 'RUN'),
    wire('w5', 'p0', 'out', 'ss', 'COM'),
    wire('w6', 'ss', 'T1', 'm_ss', 'U'),
    wire('w7', 'ss', 'T2', 'm_ss', 'V'),
    wire('w8', 'ss', 'T3', 'm_ss', 'W'),
    wire('w9', 'l1', 'out', 'vfd', 'L1'),
    wire('w10', 'l2', 'out', 'vfd', 'L2'),
    wire('w11', 'l3', 'out', 'vfd', 'L3'),
    wire('w12', 'p24', 'out', 'vfd', 'FWD'),
    wire('w13', 'p0', 'out', 'vfd', 'COM'),
    wire('w14', 'vfd', 'U', 'm_vfd', 'U'),
    wire('w15', 'vfd', 'V', 'm_vfd', 'V'),
    wire('w16', 'vfd', 'W', 'm_vfd', 'W'),
  ];

  let mem = createInitialMemory();
  let r = stepMany(comps, wires, mem, 6, 0.05);
  mem = r.memory;
  const pctMid = r.state.compState['ss']?.softStarterPercent ?? 0;
  const rpmMid = r.state.compState['m_ss']?.motorRpm ?? 0;
  const rpmVfd25 = r.state.compState['m_vfd']?.motorRpm ?? 0;
  assert(pctMid > 40 && pctMid < 95, `Soft starter smoothly ramping voltage (${pctMid}%)`);
  assert(rpmVfd25 >= 700 && rpmVfd25 <= 750, `VFD at 25Hz drives motor at ~725 RPM (${rpmVfd25} RPM)`);

  comps.find((c) => c.id === 'vfd')!.params.vfdFrequencyHz = 50;
  r = stepMany(comps, wires, mem, 22, 0.05);
  mem = r.memory;
  const pctEnd = r.state.compState['ss']?.softStarterPercent ?? 0;
  const rpmEnd = r.state.compState['m_ss']?.motorRpm ?? 0;
  const rpmVfd50 = r.state.compState['m_vfd']?.motorRpm ?? 0;
  assert(pctEnd >= 99 && rpmEnd > rpmMid, `Soft starter reached 100% bypass (${pctEnd}%, ${rpmEnd} RPM > ${rpmMid} RPM)`);
  assert(rpmVfd50 >= 1400 && rpmVfd50 <= 1500, `VFD at 50Hz drives motor at ~1450 RPM (${rpmVfd50} RPM)`);
}

// ============================================================================
// TEST 6: PLC Latch + Sensor + Diode Polarity + Resistor Ohm's Law + Transformer + Battery
// ============================================================================
console.log('\n=== TEST 6: PLC Latch, Sensor, Diode Polarity, Resistor, Transformer & Battery ===');
{
  const comps: SchematicComponent[] = [
    { id: 'l1', type: 'source_l1', tag: 'L1', x: 0, y: 0, params: {} },
    { id: 'n', type: 'source_n', tag: 'N', x: 40, y: 0, params: {} },
    { id: 'tx', type: 'transformer_1p', tag: 'T1', x: 0, y: 80, params: { transformerPrimaryV: 230, transformerSecondaryV: 230 } },
    { id: 'smps', type: 'smps_24v', tag: 'PS1', x: 0, y: 180, params: {} },
    { id: 'sens', type: 'sensor_inductive', tag: 'SQ1', x: 120, y: 180, params: { triggered: false } },
    { id: 'pb_rst', type: 'pb_no', tag: 'SB1', x: 200, y: 180, params: { closed: false } },
    { id: 'plc', type: 'plc_unit', tag: 'PLC1', x: 160, y: 280, params: { plcProgram: 'LATCH' } },
    { id: 'lamp_q0', type: 'lamp', tag: 'HL1', x: 160, y: 380, params: { lampColor: 'green' } },
    { id: 'bat', type: 'battery_24v', tag: 'GB1', x: 360, y: 80, params: { closed: true, ratedVoltage: 24 } },
    { id: 'vd_fwd', type: 'diode_1p', tag: 'VD1', x: 360, y: 180, params: {} },
    { id: 'r1', type: 'resistor_1p', tag: 'R1', x: 360, y: 280, params: { resistanceOhm: 1000 } },
    { id: 'vd_rev', type: 'diode_1p', tag: 'VD2', x: 460, y: 180, params: {} },
    { id: 'lamp_rev', type: 'lamp', tag: 'HL2', x: 460, y: 280, params: { lampColor: 'red' } },
  ];
  const wires: SchematicWire[] = [
    wire('w1', 'l1', 'out', 'tx', 'P1'),
    wire('w2', 'n', 'out', 'tx', 'P2'),
    wire('w3', 'tx', 'S1', 'smps', 'L'),
    wire('w4', 'tx', 'S2', 'smps', 'N'),
    wire('w5', 'smps', 'p24', 'sens', 'bn'),
    wire('w6', 'smps', 'p0', 'sens', 'bu'),
    wire('w7', 'smps', 'p24', 'plc', 'V24'),
    wire('w8', 'smps', 'p0', 'plc', 'V0'),
    wire('w9', 'sens', 'bk', 'plc', 'I0'),
    wire('w10', 'smps', 'p24', 'pb_rst', '13'),
    wire('w11', 'pb_rst', '14', 'plc', 'I1'),
    wire('w12', 'plc', 'Q0', 'lamp_q0', 'X1'),
    wire('w13', 'lamp_q0', 'X2', 'smps', 'p0'),
    wire('w14', 'bat', 'p24', 'vd_fwd', 'A'),
    wire('w15', 'vd_fwd', 'K', 'r1', '1'),
    wire('w16', 'r1', '2', 'bat', 'p0'),
    wire('w17', 'bat', 'p24', 'vd_rev', 'K'),
    wire('w18', 'vd_rev', 'A', 'lamp_rev', 'X1'),
    wire('w19', 'lamp_rev', 'X2', 'bat', 'p0'),
  ];

  let mem = createInitialMemory();
  let r = stepMany(comps, wires, mem, 4);
  mem = r.memory;
  assert(Boolean(r.state.compState['tx']?.energized), 'Isolation Transformer secondary energized');
  assert(Boolean(r.state.compState['smps']?.energized), '24V SMPS powered through Transformer');
  assert(!r.state.compState['lamp_q0']?.energized, 'PLC LATCH Q0 initially OFF');

  assert(Boolean(r.state.compState['vd_fwd']?.energized), 'Forward-biased Diode VD1 conducts +24V (A -> K)');
  assert(!r.state.compState['lamp_rev']?.energized, 'Reverse-biased Diode VD2 blocks +24V (K -> A)');
  const rCurrent = r.state.compState['r1']?.currentAmps ?? 0;
  assert(Math.abs(rCurrent - 0.024) < 0.002, `Resistor Ohm's Law verified: 24V / 1000Ω = ${(rCurrent * 1000).toFixed(1)} mA`);

  comps.find((c) => c.id === 'sens')!.params.triggered = true;
  r = stepMany(comps, wires, mem, 4);
  mem = r.memory;
  assert(Boolean(r.state.compState['lamp_q0']?.energized), 'Sensor trigger sets PLC LATCH Q0 ON');

  comps.find((c) => c.id === 'sens')!.params.triggered = false;
  r = stepMany(comps, wires, mem, 4);
  mem = r.memory;
  assert(Boolean(r.state.compState['lamp_q0']?.energized), 'PLC Q0 remains latched after sensor releases');

  comps.find((c) => c.id === 'pb_rst')!.params.closed = true;
  r = stepMany(comps, wires, mem, 4);
  mem = r.memory;
  assert(!r.state.compState['lamp_q0']?.energized, 'PLC I1 resets LATCH Q0 OFF');
}

// ============================================================================
// TEST 7: Faults & Electrical Diagnostics
// ============================================================================
console.log('\n=== TEST 7: Faults & Electrical Diagnostics Engine ===');
{
  const scComps: SchematicComponent[] = [
    { id: 'l1', type: 'source_l1', tag: 'L1', x: 0, y: 0, params: {} },
    { id: 'l2', type: 'source_l2', tag: 'L2', x: 80, y: 0, params: {} },
  ];
  const scWires = [wire('w_sc', 'l1', 'out', 'l2', 'out')];
  const scRes = solveCircuitStep(scComps, scWires, createInitialMemory(), true, 0.05);
  assert(scRes.state.shortCircuitActive, 'Direct L1-L2 short circuit detected');
  assert(
    Boolean(scRes.state.diagnostics?.some((d) => d.code === 'SHORT_CIRCUIT')),
    'Diagnostics report SHORT_CIRCUIT error'
  );

  const faultComps: SchematicComponent[] = [
    { id: 'l1', type: 'source_l1', tag: 'L1', x: 0, y: 0, params: {} },
    { id: 'l2', type: 'source_l2', tag: 'L2', x: 40, y: 0, params: {} },
    { id: 'l3', type: 'source_l3', tag: 'L3', x: 80, y: 0, params: {} },
    { id: 'n', type: 'source_n', tag: 'N', x: 120, y: 0, params: {} },
    { id: 'm1', type: 'motor_3p', tag: 'M1', x: 0, y: 120, params: { ratedPowerKw: 5.5, ratedCurrent: 11.2 } },
    { id: 'pr', type: 'phase_relay', tag: 'KV1', x: 160, y: 120, params: {} },
    { id: 'km_bad', type: 'coil_km', tag: 'KM9', x: 300, y: 120, params: { coilVoltage: 24, coilType: 'DC' } },
  ];
  const faultWires: SchematicWire[] = [
    wire('w1', 'l1', 'out', 'm1', 'U'),
    wire('w2', 'l2', 'out', 'm1', 'V'),
    wire('w3', 'l1', 'out', 'pr', 'L1'),
    wire('w4', 'l3', 'out', 'pr', 'L2'),
    wire('w5', 'l2', 'out', 'pr', 'L3'),
    wire('w6', 'l1', 'out', 'km_bad', 'A1'),
    wire('w7', 'km_bad', 'A2', 'n', 'out'),
  ];
  const fRes = stepMany(faultComps, faultWires, createInitialMemory(), 4);
  assert(Boolean(fRes.state.compState['m1']?.fault), 'Motor single-phasing fault detected');
  assert(
    Boolean(fRes.state.diagnostics?.some((d) => d.code === 'PHASE_LOSS')),
    'Diagnostics report PHASE_LOSS on single-phased motor'
  );
  assert(
    Boolean(fRes.state.compState['pr']?.fault) &&
      Boolean(fRes.state.diagnostics?.some((d) => d.code === 'PHASE_REVERSAL')),
    'Phase relay & diagnostics detect L1-L3-L2 phase sequence reversal'
  );
  assert(
    Boolean(fRes.state.diagnostics?.some((d) => d.code === 'VOLTAGE_MISMATCH' && d.compId === 'km_bad')),
    'Diagnostics detect 24V DC coil wired to 230V AC supply'
  );
  assert(
    Boolean(fRes.state.diagnostics?.some((d) => d.code === 'UNUSED_TERMINALS')),
    'Diagnostics identify unconnected terminals (e.g. M1:W)'
  );

  // Breaker Curve B (6A -> magnetic trip at 4x = 24A; motor draws 35A)
  const brkComps: SchematicComponent[] = [
    { id: 'l1', type: 'source_l1', tag: 'L1', x: 0, y: 0, params: {} },
    { id: 'l2', type: 'source_l2', tag: 'L2', x: 40, y: 0, params: {} },
    { id: 'l3', type: 'source_l3', tag: 'L3', x: 80, y: 0, params: {} },
    { id: 'qf_b', type: 'mcb_3p', tag: 'QF_B', x: 40, y: 100, params: { closed: true, ratedCurrent: 6, tripCurve: 'B' } },
    { id: 'm_big', type: 'motor_3p', tag: 'M_BIG', x: 40, y: 220, params: { ratedPowerKw: 18.5, ratedCurrent: 35, loadPercent: 100 } },
  ];
  const brkWires: SchematicWire[] = [
    wire('b1', 'l1', 'out', 'qf_b', '1'),
    wire('b2', 'l2', 'out', 'qf_b', '3'),
    wire('b3', 'l3', 'out', 'qf_b', '5'),
    wire('b4', 'qf_b', '2', 'm_big', 'U'),
    wire('b5', 'qf_b', '4', 'm_big', 'V'),
    wire('b6', 'qf_b', '6', 'm_big', 'W'),
  ];
  const bRes = stepMany(brkComps, brkWires, createInitialMemory(), 4);
  assert(
    Boolean(bRes.state.compState['qf_b']?.tripped) &&
      Boolean(bRes.state.diagnostics?.some((d) => d.code === 'OVERCURRENT_TRIP')),
    'Breaker Curve B (6A) trips magnetically on 35A overcurrent and reports OVERCURRENT_TRIP'
  );
}

console.log(`\n========================================`);
console.log(`TOTAL: ${passed} passed, ${failed} failed`);
console.log(`========================================`);
if (failed > 0) {
  process.exit(1);
}
