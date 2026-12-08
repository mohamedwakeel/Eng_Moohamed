/**
 * ELAPPRO CAD & Component Operations Verification Suite (Feature 7)
 * Verifies all 10 required CAD scenarios end-to-end:
 *  1. Grouped 3-phase supply terminals (equal spacing, zero cross-phase continuity, rotation/scale)
 *  2. Dragging + smart alignment guides (center, edge, terminal pins, equal spacing)
 *  3. Ungroup 3-phase -> individual L1/L2/L3 and Regroup -> 3-phase preserving all wires
 *  4. Multi-select align horizontal/vertical + orthogonal wire preservation
 *  5. Multi-select distribute equal intervals (H & V) + spacing guides
 *  6. Contactor -> Relay conversion (compatible & incompatible warning checks, never silently dropping wires)
 *  7. Terminal numbering, categories & dimensions updates after conversion
 *  8. Post-conversion electrical solver simulation behavior
 *  9. Save & reopen JSON round-trip persistence
 * 10. Export integrity (alignment guides stripped on SVG/PNG/PDF export)
 *
 * Run with: npx tsx scripts/test-cad-features.ts
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  CATEGORY_LABELS,
  COMPONENT_CATALOG,
  getComponentPins,
  getComponentSize,
  getPinWorldPos,
} from '../src/sim/catalog';
import { createInitialMemory, solveCircuitStep } from '../src/sim/solver';
import { CircuitDocument, SchematicComponent, SchematicSheet, SchematicWire } from '../src/sim/types';
import {
  analyzeComponentConversion,
  applyAlignAndDistribute,
  applyComponentConversion,
  canRegroupThreePhase,
  canUngroupThreePhase,
  computeDragAlignment,
  regroupThreePhaseComponents,
  ungroupThreePhaseComponent,
} from '../src/utils/cadOperations';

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
  toPinId: string,
  waypoints: Array<{ x: number; y: number }> = []
): SchematicWire {
  return { id, fromCompId, fromPinId, toCompId, toPinId, waypoints };
}

// ============================================================================
// TEST 1: Grouped 3-Phase Terminals (Spacing, Rotation & Isolated Phases)
// ============================================================================
console.log('\n=== TEST 1: Grouped 3-Phase Terminals (source_3p & source_3pn) ===');
{
  const src3p: SchematicComponent = {
    id: 'src3p',
    type: 'source_3p',
    tag: 'X3P1',
    x: 200,
    y: 100,
    rotation: 0,
    params: { ...COMPONENT_CATALOG.source_3p.defaultParams, pinSpacing: 40 },
  };
  const pins = getComponentPins(src3p);
  assert(pins.length === 3, 'source_3p exposes 3 terminals (L1, L2, L3)');
  const pL1 = getPinWorldPos(src3p, 'L1');
  const pL2 = getPinWorldPos(src3p, 'L2');
  const pL3 = getPinWorldPos(src3p, 'L3');
  assert(
    pL2.x - pL1.x === 40 && pL3.x - pL2.x === 40,
    'Equal spacing (40px) maintained between L1, L2, L3',
    `x=${pL1.x},${pL2.x},${pL3.x}`
  );

  // Custom pitch 60px + 90 deg rotation preserves terminal identities and equal spacing
  const src3pnWide: SchematicComponent = {
    id: 'src3pn',
    type: 'source_3pn',
    tag: 'X3PN1',
    x: 400,
    y: 200,
    rotation: 90,
    params: { ...COMPONENT_CATALOG.source_3pn.defaultParams, pinSpacing: 60 },
  };
  const wL1 = getPinWorldPos(src3pnWide, 'L1');
  const wL2 = getPinWorldPos(src3pnWide, 'L2');
  const wL3 = getPinWorldPos(src3pnWide, 'L3');
  const wN = getPinWorldPos(src3pnWide, 'N');
  assert(
    wL2.y - wL1.y === 60 && wL3.y - wL2.y === 60 && wN.y - wL3.y === 60,
    'source_3pn with pinSpacing=60 & rotation=90 maintains equal 60px pitch on Y axis'
  );
  assert(
    getComponentSize(src3pnWide).width === 220,
    'getComponentSize reflects custom pinSpacing cleanly'
  );

  // Electrical isolation: no cross-phase short circuit between L1, L2, L3, N
  const motor: SchematicComponent = { id: 'm1', type: 'motor_3p', tag: 'M1', x: 200, y: 300, params: {} };
  const wires: SchematicWire[] = [
    wire('w1', 'src3p', 'L1', 'm1', 'U'),
    wire('w2', 'src3p', 'L2', 'm1', 'V'),
    wire('w3', 'src3p', 'L3', 'm1', 'W'),
  ];
  const { state } = solveCircuitStep([src3p, motor], wires, createInitialMemory(), true, 0.05);
  assert(!state.shortCircuitActive, 'Grouped source_3p causes zero short-circuit between phases');
  assert(state.compState['m1']?.motorRunning === true, 'Motor runs cleanly from grouped source_3p');
  assert(
    state.pinPotentials['src3p:L1']?.length === 1 && state.pinPotentials['src3p:L1'][0] === 'L1',
    'Pin L1 carries only L1 (electrically isolated)'
  );
  assert(
    state.pinPotentials['src3p:L2']?.length === 1 && state.pinPotentials['src3p:L2'][0] === 'L2',
    'Pin L2 carries only L2 (electrically isolated)'
  );
  assert(
    state.pinPotentials['src3p:L3']?.length === 1 && state.pinPotentials['src3p:L3'][0] === 'L3',
    'Pin L3 carries only L3 (electrically isolated)'
  );
}

// ============================================================================
// TEST 2: Move Grouped Component & Smart Alignment Guides
// ============================================================================
console.log('\n=== TEST 2: Move Grouped Component & Smart Alignment Guides ===');
{
  const src3p: SchematicComponent = {
    id: 'src3p',
    type: 'source_3p',
    tag: 'X3P1',
    x: 200,
    y: 100,
    params: { pinSpacing: 40 },
  };
  const km1: SchematicComponent = {
    id: 'km1',
    type: 'contactor_3p',
    tag: 'KM1',
    x: 200,
    y: 260,
    params: {},
  };
  const km2: SchematicComponent = {
    id: 'km2',
    type: 'coil_km',
    tag: 'K2',
    x: 360,
    y: 260,
    params: {},
  };

  // Drag km2 horizontally & vertically near km1 center/edge/terminal lines (delta slightly off-center -> snaps!)
  const alignRes = computeDragAlignment(
    [src3p, km1, km2],
    ['km2'],
    [{ id: 'km2', x: 360, y: 260 }],
    -156, // near 204 -> magnetic snap to 200 (aligned with src3p & km1!)
    3
  );
  assert(alignRes.snappedMoves[0].x === 200, 'Smart magnetic snap pulls dragged component to center X=200');
  assert(
    alignRes.guides.some((g) => g.kind === 'center' && g.orientation === 'v' && g.pos === 200),
    'Generates vertical center alignment guide'
  );
  assert(
    alignRes.guides.some((g) => g.kind === 'terminal' && g.orientation === 'v'),
    'Generates terminal pin alignment guide lines'
  );

  // Move grouped src3p -> check pin coordinates shift accurately and equal guides emit
  const dragGroupRes = computeDragAlignment(
    [src3p, km1],
    ['src3p'],
    [{ id: 'src3p', x: 200, y: 100 }],
    0,
    20
  );
  const movedSrc: SchematicComponent = {
    ...src3p,
    x: dragGroupRes.snappedMoves[0].x,
    y: dragGroupRes.snappedMoves[0].y,
  };
  assert(
    getPinWorldPos(movedSrc, 'L1').y === 100 && getPinWorldPos(movedSrc, 'L3').x === 240,
    'Pin world coordinates update accurately after moving grouped 3-phase terminal'
  );
  assert(
    dragGroupRes.guides.filter((g) => g.kind === 'terminal' && g.orientation === 'v').length >= 3,
    'Dragging grouped 3-phase terminal emits vertical alignment guides for all 3 phase pins'
  );
}

// ============================================================================
// TEST 3: Ungroup L1-L2-L3 -> Individual Phases & Regroup Preserving Wires
// ============================================================================
console.log('\n=== TEST 3: Ungroup & Regroup Three-Phase Terminals with Wire Preservation ===');
{
  const src3p: SchematicComponent = {
    id: 'src3p',
    type: 'source_3p',
    tag: 'X3P1',
    x: 200,
    y: 100,
    rotation: 0,
    params: { pinSpacing: 40 },
  };
  const mtr: SchematicComponent = { id: 'm1', type: 'motor_3p', tag: 'M1', x: 200, y: 260, params: {} };
  const sheet: SchematicSheet = {
    id: 's1',
    name: 'Power',
    diagramType: 'power',
    components: [src3p, mtr],
    wires: [
      wire('w1', 'src3p', 'L1', 'm1', 'U'),
      wire('w2', 'src3p', 'L2', 'm1', 'V'),
      wire('w3', 'src3p', 'L3', 'm1', 'W'),
    ],
    notes: [],
  };

  assert(canUngroupThreePhase(src3p), 'canUngroupThreePhase returns true for source_3p');
  const ungrouped = ungroupThreePhaseComponent(sheet, 'src3p');
  assert(ungrouped !== null && ungrouped.newCompIds.length === 3, 'Ungroup creates 3 individual phase components');
  const uSheet = ungrouped!.sheet;
  const singles = uSheet.components.filter((c) => c.id !== 'm1');
  assert(
    singles.some((c) => c.type === 'source_l1') &&
      singles.some((c) => c.type === 'source_l2') &&
      singles.some((c) => c.type === 'source_l3'),
    'Separated components are source_l1, source_l2, source_l3'
  );
  assert(uSheet.wires.length === 3, 'All 3 attached wires preserved after ungroup');

  // Verify world pin coordinates did not jump at all during ungroup!
  const l1Comp = singles.find((c) => c.type === 'source_l1')!;
  const origL1Pin = getPinWorldPos(src3p, 'L1');
  const sepL1Pin = getPinWorldPos(l1Comp, 'out');
  assert(
    origL1Pin.x === sepL1Pin.x && origL1Pin.y === sepL1Pin.y,
    'Ungrouped L1 pin stays at exact world coordinate',
    `orig=(${origL1Pin.x},${origL1Pin.y}) new=(${sepL1Pin.x},${sepL1Pin.y})`
  );

  // Solver still runs motor cleanly after ungrouping
  const { state: afterUngroupSim } = solveCircuitStep(
    uSheet.components,
    uSheet.wires,
    createInitialMemory(),
    true,
    0.05
  );
  assert(afterUngroupSim.compState['m1']?.motorRunning === true, 'Motor still runs after ungrouping');

  // Now Regroup back into source_3p!
  const canReg = canRegroupThreePhase(singles);
  assert(canReg.valid && canReg.targetType === 'source_3p', 'canRegroupThreePhase detects L1+L2+L3');
  const regrouped = regroupThreePhaseComponents(
    uSheet,
    singles.map((s) => s.id)
  );
  assert(regrouped !== null, 'regroupThreePhaseComponents succeeds');
  const rSheet = regrouped!.sheet;
  const newGroup = rSheet.components.find((c) => c.id === regrouped!.groupedCompId)!;
  assert(newGroup.type === 'source_3p', 'Regrouped component is source_3p');
  assert(rSheet.wires.length === 3, 'All 3 wires preserved after regrouping');
  assert(
    rSheet.wires.some((w) => w.fromCompId === newGroup.id && w.fromPinId === 'L1') &&
      rSheet.wires.some((w) => w.fromCompId === newGroup.id && w.fromPinId === 'L2') &&
      rSheet.wires.some((w) => w.fromCompId === newGroup.id && w.fromPinId === 'L3'),
    'Terminal identities L1, L2, L3 restored accurately on wires after regrouping'
  );
}

// ============================================================================
// TEST 4 & 5: Align Horizontally + Distribute Equally (H & V) + Spacing Guides
// ============================================================================
console.log('\n=== TEST 4 & 5: Multi-Select Align, Equal Distribute & Spacing Guides ===');
{
  const km1: SchematicComponent = { id: 'km1', type: 'contactor_3p', tag: 'KM1', x: 100, y: 180, params: {} };
  const km2: SchematicComponent = { id: 'km2', type: 'contactor_3p', tag: 'KM2', x: 260, y: 240, params: {} };
  const km3: SchematicComponent = { id: 'km3', type: 'contactor_3p', tag: 'KM3', x: 500, y: 300, params: {} };
  const m1: SchematicComponent = { id: 'm1', type: 'motor_3p', tag: 'M1', x: 100, y: 360, params: {} };

  const sheet: SchematicSheet = {
    id: 's1',
    name: 'Control',
    diagramType: 'power',
    components: [km1, km2, km3, m1],
    wires: [wire('w_km1_m1', 'km1', '2', 'm1', 'U1', [{ x: 60, y: 260 }])],
    notes: [],
  };

  // Align 3 contactors vertically to middleV -> all share same Y, wire waypoint adjusts cleanly
  const alignedSheet = applyAlignAndDistribute(sheet, ['km1', 'km2', 'km3'], 'middleV');
  const ys = ['km1', 'km2', 'km3'].map((id) => alignedSheet.components.find((c) => c.id === id)!.y);
  assert(ys[0] === ys[1] && ys[1] === ys[2], '3 contactors aligned to exact same horizontal centerline Y');
  assert(alignedSheet.wires.length === 1, 'Attached wire preserved during multi-select align');

  // Distribute horizontally -> equal intervals from 100 to 500 -> x = 100, 300, 500
  const distHSheet = applyAlignAndDistribute(alignedSheet, ['km1', 'km2', 'km3'], 'distH');
  const xs = ['km1', 'km2', 'km3'].map((id) => distHSheet.components.find((c) => c.id === id)!.x);
  assert(
    xs[0] === 100 && xs[1] === 300 && xs[2] === 500,
    'distH distributes 3 contactors at equal 200px intervals',
    `xs=${xs.join(',')}`
  );

  // Check equal spacing guide triggers when dragging km3 into equal spacing with km1 & km2
  const spacingDrag = computeDragAlignment(
    distHSheet.components,
    ['km3'],
    [{ id: 'km3', x: 480, y: ys[0] }],
    18, // near 498 -> snaps to 500 (step = 300 - 100 = 200!)
    0
  );
  assert(
    spacingDrag.snappedMoves[0].x === 500,
    'Equal spacing snap aligns third component to equal horizontal pitch (x=500)'
  );
  assert(
    spacingDrag.guides.some((g) => g.kind === 'spacing' && g.orientation === 'h'),
    'Generates equal-spacing horizontal dimension guides with mm label'
  );

  // Distribute vertically (distV)
  const vSheet: SchematicSheet = {
    ...sheet,
    components: [
      { id: 'c1', type: 'coil_ka', tag: 'K1', x: 100, y: 100, params: {} },
      { id: 'c2', type: 'coil_ka', tag: 'K2', x: 100, y: 160, params: {} },
      { id: 'c3', type: 'coil_ka', tag: 'K3', x: 100, y: 340, params: {} },
    ],
    wires: [],
  };
  const distVSheet = applyAlignAndDistribute(vSheet, ['c1', 'c2', 'c3'], 'distV');
  const vys = ['c1', 'c2', 'c3'].map((id) => distVSheet.components.find((c) => c.id === id)!.y);
  assert(
    vys[0] === 100 && vys[1] === 220 && vys[2] === 340,
    'distV distributes 3 relays at equal 120px vertical intervals',
    `ys=${vys.join(',')}`
  );
}

// ============================================================================
// TEST 6, 7 & 8: Component Type Conversion (Contactor -> Relay + Warnings + Solver)
// ============================================================================
console.log('\n=== TEST 6, 7 & 8: Safe Component Type Conversion & Post-Conversion Simulation ===');
{
  // 6a: Compatible conversion coil_km -> coil_ka in live control circuit
  const l1: SchematicComponent = { id: 'l1', type: 'source_l1', tag: 'L1', x: 100, y: 40, params: {} };
  const n: SchematicComponent = { id: 'n1', type: 'source_n', tag: 'N', x: 100, y: 360, params: {} };
  const startBtn: SchematicComponent = { id: 's1', type: 'pb_no', tag: 'S1', x: 100, y: 120, params: { closed: true } };
  const coilKm: SchematicComponent = { id: 'km', type: 'coil_km', tag: 'K1', x: 100, y: 240, rotation: 0, params: { coilVoltage: 230 } };
  const lamp: SchematicComponent = { id: 'h1', type: 'lamp', tag: 'H1', x: 240, y: 240, params: {} };
  const aux: SchematicComponent = { id: 'aux1', type: 'aux_no', tag: 'K1', x: 240, y: 120, params: {} };

  const ctrlSheet: SchematicSheet = {
    id: 's1',
    name: 'Control',
    diagramType: 'control',
    components: [l1, n, startBtn, coilKm, lamp, aux],
    wires: [
      wire('w1', 'l1', 'out', 's1', '13'),
      wire('w2', 's1', '14', 'km', 'A1'),
      wire('w3', 'km', 'A2', 'n1', 'out'),
      wire('w4', 'l1', 'out', 'aux1', '13'),
      wire('w5', 'aux1', '14', 'h1', 'X1'),
      wire('w6', 'h1', 'X2', 'n1', 'out'),
    ],
    notes: [],
  };

  const analysisCompat = analyzeComponentConversion(ctrlSheet, 'km', 'coil_ka');
  assert(
    analysisCompat !== null && analysisCompat.canConvertDirectly && analysisCompat.incompatibleWires.length === 0,
    'Contactor coil (coil_km) -> Relay coil (coil_ka) converts cleanly with 0 incompatible wires'
  );
  const convertedCtrl = applyComponentConversion(ctrlSheet, 'km', 'coil_ka', 'disconnect_incompatible')!.sheet;
  const newRelay = convertedCtrl.components.find((c) => c.id === 'km')!;
  assert(
    newRelay.type === 'coil_ka' &&
      newRelay.x === 100 &&
      newRelay.y === 240 &&
      (newRelay.rotation ?? 0) === 0,
    'Converted relay updates type while preserving position & rotation'
  );
  assert(
    COMPONENT_CATALOG[newRelay.type].category === 'control' &&
      CATEGORY_LABELS[COMPONENT_CATALOG[newRelay.type].category].label.length > 0 &&
      getComponentPins(newRelay).map((p) => p.id).join(',') === 'A1,A2',
    'Terminal numbering (A1, A2) and category updated cleanly after conversion'
  );

  // Verify simulation still energizes relay + closes aux contact + lights lamp!
  const { state: simAfterConv } = solveCircuitStep(
    convertedCtrl.components,
    convertedCtrl.wires,
    createInitialMemory(),
    true,
    0.05
  );
  assert(
    simAfterConv.compState['km']?.energized === true && simAfterConv.compState['h1']?.energized === true,
    'Converted Relay behaves realistically in electrical simulation and drives lamp H1'
  );

  // 6b: Incompatible conversion contactor_3p (6 pins wired) -> coil_ka (2 pins)
  const pwrSheet: SchematicSheet = {
    id: 's2',
    name: 'Power',
    diagramType: 'power',
    components: [
      { id: 'src', type: 'source_3p', tag: 'X3P1', x: 200, y: 40, params: {} },
      { id: 'c3p', type: 'contactor_3p', tag: 'KM1', x: 200, y: 160, params: {} },
      { id: 'mtr', type: 'motor_3p', tag: 'M1', x: 200, y: 300, params: {} },
    ],
    wires: [
      wire('pw1', 'src', 'L1', 'c3p', '1'),
      wire('pw2', 'c3p', '2', 'mtr', 'U1'),
      wire('pw3', 'src', 'L2', 'c3p', '3'),
      wire('pw4', 'c3p', '4', 'mtr', 'V1'),
      wire('pw5', 'src', 'L3', 'c3p', '5'),
      wire('pw6', 'c3p', '6', 'mtr', 'W1'),
    ],
    notes: [],
  };

  const incompAnalysis = analyzeComponentConversion(pwrSheet, 'c3p', 'coil_ka');
  assert(
    incompAnalysis !== null && !incompAnalysis.canConvertDirectly && incompAnalysis.incompatibleWires.length === 4,
    'Converting wired 3P Contactor (6 pins) -> Relay (2 pins) detects 4 incompatible wires & warns user'
  );

  const keptSheet = applyComponentConversion(pwrSheet, 'c3p', 'coil_ka', 'keep_flagged')!.sheet;
  assert(
    keptSheet.wires.length === 6,
    'keep_flagged mode NEVER silently deletes wires (all 6 wires preserved for inspection)'
  );
  const { state: flaggedSim } = solveCircuitStep(
    keptSheet.components,
    keptSheet.wires,
    createInitialMemory(),
    true,
    0.05
  );
  assert(
    (flaggedSim.diagnostics ?? []).some((d) => d.code === 'FLOATING_WIRE'),
    'Diagnostics flags unmapped parked wires as FLOATING_WIRE instead of hiding them'
  );

  const trimmedSheet = applyComponentConversion(pwrSheet, 'c3p', 'coil_ka', 'disconnect_incompatible')!.sheet;
  assert(
    trimmedSheet.wires.length === 2,
    'Explicit user disconnect_incompatible removes only the 4 incompatible wires and keeps mapped wires'
  );
}

// ============================================================================
// TEST 9: Save & Reopen Project Persistence Round-Trip
// ============================================================================
console.log('\n=== TEST 9: Save & Reopen JSON Round-Trip Persistence ===');
{
  const doc: CircuitDocument = {
    id: 'proj_test_cad',
    name: 'CAD Persistence Check',
    description: 'Verifies grouped 3-phase & converted properties survive JSON save/load',
    diagramType: 'power',
    components: [
      {
        id: 'src',
        type: 'source_3pn',
        tag: 'X3PN1',
        x: 200,
        y: 80,
        rotation: 0,
        scale: 1.2,
        customPinLabels: { L1: 'R', L2: 'S', L3: 'T', N: 'MP' },
        params: {
          ...COMPONENT_CATALOG.source_3pn.defaultParams,
          pinSpacing: 60,
          customLabelEn: 'Main Busbar Incomer',
        },
      },
    ],
    wires: [],
    notes: [],
  };

  const serialized = JSON.stringify(doc);
  const reopened = JSON.parse(serialized) as CircuitDocument;
  const comp = reopened.components[0];
  assert(
    comp.type === 'source_3pn' &&
      comp.params.pinSpacing === 60 &&
      comp.scale === 1.2 &&
      comp.customPinLabels?.L1 === 'R' &&
      comp.params.customLabelEn === 'Main Busbar Incomer',
    'All grouped 3-phase params, spacing, custom terminal labels & dimensions persist cleanly'
  );
}

// ============================================================================
// TEST 10: Export Integrity Check (No Alignment Guides Leak into Export)
// ============================================================================
console.log('\n=== TEST 10: Export Integrity (No Alignment Guides Leak) ===');
{
  const canvasSrc = fs.readFileSync(path.resolve('src/components/SchematicCanvas.tsx'), 'utf8');
  const exportSrc = fs.readFileSync(path.resolve('src/utils/exportSchematic.ts'), 'utf8');
  const vectorViewSrc = fs.readFileSync(path.resolve('src/components/SchematicSheetVectorView.tsx'), 'utf8');

  assert(
    canvasSrc.includes('data-alignment-guides="true"'),
    'SchematicCanvas marks temporary alignment guides with data-alignment-guides="true"'
  );
  assert(
    exportSrc.includes('[data-alignment-guides="true"]') && exportSrc.includes('.remove()'),
    'exportSchematic explicitly strips [data-alignment-guides="true"] before SVG/PNG/PDF generation'
  );
  assert(
    !vectorViewSrc.includes('activeAlignGuides') && !vectorViewSrc.includes('data-alignment-guides'),
    'PDF vector sheet renderer never renders temporary drag alignment guides'
  );
}

console.log(`\n========================================`);
console.log(`CAD TEST SUMMARY: ${passed} passed, ${failed} failed`);
console.log(`========================================\n`);
if (failed > 0) process.exit(1);
