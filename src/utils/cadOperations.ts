import {
  COMPONENT_CATALOG,
  getComponentPins,
  getComponentSize,
  getNextTag,
  getPinWorldPos,
  GRID_SIZE,
  transformLocalOffset,
} from '../sim/catalog';
import {
  CatalogItem,
  ComponentType,
  PinDef,
  SchematicComponent,
  SchematicSheet,
  SchematicWire,
  WirePoint,
} from '../sim/types';

export type AlignAction =
  | 'left'
  | 'centerH'
  | 'right'
  | 'top'
  | 'middleV'
  | 'bottom'
  | 'distH'
  | 'distV';

export interface AlignmentGuide {
  id: string;
  orientation: 'v' | 'h';
  pos: number;
  kind: 'center' | 'edge' | 'terminal' | 'spacing';
  from?: number;
  to?: number;
  label?: string;
}

export interface DragAlignmentResult {
  deltaX: number;
  deltaY: number;
  snappedMoves: Array<{ id: string; x: number; y: number }>;
  guides: AlignmentGuide[];
}

export interface IncompatibleWireWarning {
  wireId: string;
  wireLabel?: string;
  oldPinId: string;
  oldPinLabel: string;
  otherCompTag: string;
  otherPinId: string;
  reason: 'no_equivalent_terminal';
}

export interface ConversionAnalysis {
  oldComp: SchematicComponent;
  targetDef: CatalogItem;
  mappedPinPairs: Array<{ fromPinId: string; toPinId: string }>;
  pinMapping: Record<string, string | null>;
  incompatibleWires: IncompatibleWireWarning[];
  canConvertDirectly: boolean;
}

function snapGrid(v: number): number {
  return Math.round(v / GRID_SIZE) * GRID_SIZE;
}

function getCompWorldBox(comp: SchematicComponent) {
  const { width, height } = getComponentSize(comp);
  const rot = comp.rotation ?? 0;
  const w = rot === 90 || rot === 270 ? height : width;
  const h = rot === 90 || rot === 270 ? width : height;
  return {
    cx: comp.x,
    cy: comp.y,
    left: Math.round(comp.x - w / 2),
    right: Math.round(comp.x + w / 2),
    top: Math.round(comp.y - h / 2),
    bottom: Math.round(comp.y + h / 2),
    width: w,
    height: h,
  };
}

/**
 * Re-routes endpoints of wires attached to moved components while keeping orthogonal bends intact.
 */
export function moveComponentsAndUpdateWires(
  sheet: SchematicSheet,
  moves: Array<{ id: string; x: number; y: number }>
): SchematicSheet {
  const moveMap = new Map(moves.map((m) => [m.id, m]));
  const oldCompMap = new Map(sheet.components.map((c) => [c.id, c]));

  const nextComponents = sheet.components.map((c) => {
    const m = moveMap.get(c.id);
    return m ? { ...c, x: m.x, y: m.y } : c;
  });
  const newCompMap = new Map(nextComponents.map((c) => [c.id, c]));

  const nextWires = sheet.wires.map((w) => {
    const fromMoved = moveMap.has(w.fromCompId);
    const toMoved = moveMap.has(w.toCompId);
    if (!fromMoved && !toMoved) return w;

    const oldFrom = oldCompMap.get(w.fromCompId);
    const newFrom = newCompMap.get(w.fromCompId);
    const oldTo = oldCompMap.get(w.toCompId);
    const newTo = newCompMap.get(w.toCompId);
    if (!oldFrom || !newFrom || !oldTo || !newTo) return w;

    const oldP1 = getPinWorldPos(oldFrom, w.fromPinId);
    const newP1 = getPinWorldPos(newFrom, w.fromPinId);
    const oldP2 = getPinWorldPos(oldTo, w.toPinId);
    const newP2 = getPinWorldPos(newTo, w.toPinId);

    const dxMove = newP1.x - oldP1.x;
    const dyMove = newP1.y - oldP1.y;

    if (fromMoved && toMoved) {
      return {
        ...w,
        waypoints: w.waypoints.map((pt) => ({ x: pt.x + dxMove, y: pt.y + dyMove })),
      };
    }

    const nextPts: WirePoint[] = w.waypoints.map((pt) => ({ ...pt }));

    if (fromMoved) {
      if (nextPts.length > 0) {
        const first = nextPts[0];
        if (Math.abs(oldP1.x - first.x) <= 2) {
          nextPts[0] = { x: newP1.x, y: first.y };
        } else if (Math.abs(oldP1.y - first.y) <= 2) {
          nextPts[0] = { x: first.x, y: newP1.y };
        } else {
          nextPts[0] = { x: newP1.x, y: first.y };
        }
      } else if (Math.abs(newP1.x - newP2.x) > 1 && Math.abs(newP1.y - newP2.y) > 1) {
        nextPts.push({ x: newP1.x, y: newP2.y });
      }
    }

    if (toMoved) {
      if (nextPts.length > 0) {
        const idx = nextPts.length - 1;
        const last = nextPts[idx];
        if (Math.abs(oldP2.x - last.x) <= 2) {
          nextPts[idx] = { x: newP2.x, y: last.y };
        } else if (Math.abs(oldP2.y - last.y) <= 2) {
          nextPts[idx] = { x: last.x, y: newP2.y };
        } else {
          nextPts[idx] = { x: newP2.x, y: last.y };
        }
      } else if (Math.abs(newP1.x - newP2.x) > 1 && Math.abs(newP1.y - newP2.y) > 1) {
        nextPts.push({ x: newP1.x, y: newP2.y });
      }
    }

    const cleaned: WirePoint[] = [];
    for (const pt of nextPts) {
      const prevPt = cleaned[cleaned.length - 1];
      if (!prevPt || Math.abs(prevPt.x - pt.x) > 1 || Math.abs(prevPt.y - pt.y) > 1) {
        cleaned.push(pt);
      }
    }
    return { ...w, waypoints: cleaned };
  });

  return {
    ...sheet,
    components: nextComponents,
    wires: nextWires,
  };
}

// ============================================================================
// FEATURE 1: GROUPED THREE-PHASE TERMINALS (UNGROUP / REGROUP WITH WIRE PRESERVATION)
// ============================================================================

export function canUngroupThreePhase(comp: SchematicComponent | null | undefined): boolean {
  return Boolean(comp && (comp.type === 'source_3p' || comp.type === 'source_3pn'));
}

const SINGLE_PHASE_TYPE_MAP: Record<string, ComponentType> = {
  L1: 'source_l1',
  L2: 'source_l2',
  L3: 'source_l3',
  N: 'source_n',
};

const GROUPED_PIN_BY_TYPE: Partial<Record<ComponentType, 'L1' | 'L2' | 'L3' | 'N'>> = {
  source_l1: 'L1',
  source_l2: 'L2',
  source_l3: 'L3',
  source_n: 'N',
};

export function ungroupThreePhaseComponent(
  sheet: SchematicSheet,
  compId: string
): { sheet: SchematicSheet; newCompIds: string[] } | null {
  const grouped = sheet.components.find((c) => c.id === compId);
  if (!grouped || (grouped.type !== 'source_3p' && grouped.type !== 'source_3pn')) {
    return null;
  }

  const pins = getComponentPins(grouped);
  // Single source rails have pin `out` at local (0, +20), whereas grouped sources at rot=0 have pins at dy=-20.
  // Rotating single rails by (grouped.rotation + 180) keeps pin pointing UP when grouped pins point UP!
  const singleRot = (((grouped.rotation ?? 0) + 180) % 360) as 0 | 90 | 180 | 270;
  const existingTags = sheet.components.filter((c) => c.id !== compId).map((c) => c.tag);

  const newComps: SchematicComponent[] = [];
  const pinToNewCompId = new Map<string, string>();
  const baseStamp = Date.now();

  pins.forEach((pin, idx) => {
    const targetType = SINGLE_PHASE_TYPE_MAP[pin.id];
    if (!targetType) return;

    const worldPin = getPinWorldPos(grouped, pin.id);
    const singleDef = COMPONENT_CATALOG[targetType];
    const singleLocalPin = singleDef.pins[0];
    const rotatedOffset = transformLocalOffset(
      singleLocalPin.dx,
      singleLocalPin.dy,
      singleRot,
      Boolean(grouped.flipX),
      Boolean(grouped.flipY)
    );

    const cx = Math.round(worldPin.x - rotatedOffset.dx);
    const cy = Math.round(worldPin.y - rotatedOffset.dy);
    const newId = `c_${baseStamp}_${idx}_${Math.random().toString(36).slice(2, 5)}`;
    const tag = getNextTag(singleDef.defaultTagPrefix, existingTags);
    existingTags.push(tag);

    pinToNewCompId.set(pin.id, newId);
    newComps.push({
      id: newId,
      type: targetType,
      tag,
      x: cx,
      y: cy,
      rotation: singleRot,
      flipX: grouped.flipX,
      flipY: grouped.flipY,
      scale: grouped.scale,
      customColor: grouped.customColor,
      params: {},
    });
  });

  if (newComps.length === 0) return null;

  // Remap all wires attached to grouped component pins to the matching single terminal's 'out' pin
  const nextWires = sheet.wires.map((w) => {
    let fromCompId = w.fromCompId;
    let fromPinId = w.fromPinId;
    let toCompId = w.toCompId;
    let toPinId = w.toPinId;

    if (fromCompId === compId) {
      const mappedComp = pinToNewCompId.get(fromPinId);
      if (mappedComp) {
        fromCompId = mappedComp;
        fromPinId = 'out';
      }
    }
    if (toCompId === compId) {
      const mappedComp = pinToNewCompId.get(toPinId);
      if (mappedComp) {
        toCompId = mappedComp;
        toPinId = 'out';
      }
    }
    return { ...w, fromCompId, fromPinId, toCompId, toPinId };
  });

  const idx = sheet.components.findIndex((c) => c.id === compId);
  const nextComponents = [...sheet.components];
  nextComponents.splice(idx, 1, ...newComps);

  return {
    sheet: {
      ...sheet,
      components: nextComponents,
      wires: nextWires,
    },
    newCompIds: newComps.map((c) => c.id),
  };
}

export function canRegroupThreePhase(comps: SchematicComponent[]): {
  valid: boolean;
  targetType: 'source_3p' | 'source_3pn' | null;
  matchedIds: string[];
} {
  const byRole = new Map<'L1' | 'L2' | 'L3' | 'N', SchematicComponent>();
  for (const c of comps) {
    const role = GROUPED_PIN_BY_TYPE[c.type];
    if (role && !byRole.has(role)) {
      byRole.set(role, c);
    }
  }
  if (!byRole.has('L1') || !byRole.has('L2') || !byRole.has('L3')) {
    return { valid: false, targetType: null, matchedIds: [] };
  }
  const hasN = byRole.has('N');
  const matched: SchematicComponent[] = [byRole.get('L1')!, byRole.get('L2')!, byRole.get('L3')!];
  if (hasN) matched.push(byRole.get('N')!);
  return {
    valid: true,
    targetType: hasN ? 'source_3pn' : 'source_3p',
    matchedIds: matched.map((c) => c.id),
  };
}

export function regroupThreePhaseComponents(
  sheet: SchematicSheet,
  selectedIds: string[]
): { sheet: SchematicSheet; groupedCompId: string } | null {
  const selSet = new Set(selectedIds);
  const selectedComps = sheet.components.filter((c) => selSet.has(c.id));
  const check = canRegroupThreePhase(selectedComps);
  if (!check.valid || !check.targetType) return null;

  const matchedComps = check.matchedIds
    .map((id) => sheet.components.find((c) => c.id === id)!)
    .filter(Boolean);

  const targetType = check.targetType;
  const def = COMPONENT_CATALOG[targetType];
  const matchedSet = new Set(matchedComps.map((c) => c.id));

  // Estimate spacing & orientation from the separated pins
  const pinXs = matchedComps.map((c) => getPinWorldPos(c, 'out').x).sort((a, b) => a - b);
  const diffs: number[] = [];
  for (let i = 1; i < pinXs.length; i++) {
    const d = Math.abs(pinXs[i] - pinXs[i - 1]);
    if (d >= 15) diffs.push(d);
  }
  const rawPitch = diffs.length > 0 ? Math.round(diffs.reduce((a, b) => a + b, 0) / diffs.length / 20) * 20 : 40;
  const pinSpacing = Math.max(20, Math.min(80, rawPitch || 40));

  const avgX = snapGrid(matchedComps.reduce((s, c) => s + c.x, 0) / matchedComps.length);
  const avgY = snapGrid(matchedComps.reduce((s, c) => s + c.y, 0) / matchedComps.length);

  // If separated single terminals had rotation 180 (pin pointing UP), grouped rotation is 0.
  const firstRot = matchedComps[0].rotation ?? 0;
  const groupedRot = (((firstRot + 180) % 360) as 0 | 90 | 180 | 270);

  const groupedId = `c_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
  const remainingTags = sheet.components.filter((c) => !matchedSet.has(c.id)).map((c) => c.tag);
  const tag = getNextTag(def.defaultTagPrefix, remainingTags);

  const oldPosSnapshot = new Map<string, SchematicComponent>();
  matchedComps.forEach((c) => oldPosSnapshot.set(c.id, c));

  const groupedComp: SchematicComponent = {
    id: groupedId,
    type: targetType,
    tag,
    x: avgX,
    y: avgY,
    rotation: groupedRot,
    flipX: matchedComps[0].flipX,
    flipY: matchedComps[0].flipY,
    scale: matchedComps[0].scale,
    params: {
      ...def.defaultParams,
      pinSpacing,
    },
  };

  // Remap wire endpoints AND adjust adjacent orthogonal waypoint so connected wires remain clean
  const nextWires = sheet.wires.map((w) => {
    let fromCompId = w.fromCompId;
    let fromPinId = w.fromPinId;
    let toCompId = w.toCompId;
    let toPinId = w.toPinId;
    let waypoints = w.waypoints.map((pt) => ({ ...pt }));

    const oldFrom = oldPosSnapshot.get(w.fromCompId);
    if (oldFrom) {
      const role = GROUPED_PIN_BY_TYPE[oldFrom.type];
      if (role) {
        const oldP = getPinWorldPos(oldFrom, w.fromPinId);
        const newP = getPinWorldPos(groupedComp, role);
        fromCompId = groupedId;
        fromPinId = role;
        if (waypoints.length > 0) {
          if (Math.abs(oldP.x - waypoints[0].x) <= 2) {
            waypoints[0] = { x: newP.x, y: waypoints[0].y };
          } else if (Math.abs(oldP.y - waypoints[0].y) <= 2) {
            waypoints[0] = { x: waypoints[0].x, y: newP.y };
          }
        }
      }
    }

    const oldTo = oldPosSnapshot.get(w.toCompId);
    if (oldTo) {
      const role = GROUPED_PIN_BY_TYPE[oldTo.type];
      if (role) {
        const oldP = getPinWorldPos(oldTo, w.toPinId);
        const newP = getPinWorldPos(groupedComp, role);
        toCompId = groupedId;
        toPinId = role;
        if (waypoints.length > 0) {
          const lastIdx = waypoints.length - 1;
          if (Math.abs(oldP.x - waypoints[lastIdx].x) <= 2) {
            waypoints[lastIdx] = { x: newP.x, y: waypoints[lastIdx].y };
          } else if (Math.abs(oldP.y - waypoints[lastIdx].y) <= 2) {
            waypoints[lastIdx] = { x: waypoints[lastIdx].x, y: newP.y };
          }
        }
      }
    }

    return { ...w, fromCompId, fromPinId, toCompId, toPinId, waypoints };
  });

  const nextComponents = sheet.components.filter((c) => !matchedSet.has(c.id));
  nextComponents.push(groupedComp);

  return {
    sheet: {
      ...sheet,
      components: nextComponents,
      wires: nextWires,
    },
    groupedCompId: groupedId,
  };
}

// ============================================================================
// FEATURE 2: SMART CAD ALIGNMENT GUIDES, SNAPPING & DISTRIBUTE
// ============================================================================

export function computeDragAlignment(
  allComps: SchematicComponent[],
  draggingIds: string[],
  startPositions: Array<{ id: string; x: number; y: number }>,
  rawDeltaX: number,
  rawDeltaY: number,
  snapThreshold = 9
): DragAlignmentResult {
  const dragSet = new Set(draggingIds);
  const stationary = allComps.filter((c) => !dragSet.has(c.id));
  const startMap = new Map(startPositions.map((p) => [p.id, p]));
  const draggedComps = allComps.filter((c) => dragSet.has(c.id));

  if (draggedComps.length === 0) {
    return {
      deltaX: snapGrid(rawDeltaX),
      deltaY: snapGrid(rawDeltaY),
      snappedMoves: [],
      guides: [],
    };
  }

  const primary = draggedComps[0];
  const pStart = startMap.get(primary.id) ?? { id: primary.id, x: primary.x, y: primary.y };
  const candX = pStart.x + rawDeltaX;
  const candY = pStart.y + rawDeltaY;

  const pCandidate: SchematicComponent = { ...primary, x: candX, y: candY };
  const pBox = getCompWorldBox(pCandidate);
  const pPins = getComponentPins(pCandidate).map((pin) => ({
    id: pin.id,
    ...getPinWorldPos(pCandidate, pin.id),
  }));

  // Collect stationary targets
  const statBoxes = stationary.map((c) => ({
    comp: c,
    box: getCompWorldBox(c),
    pins: getComponentPins(c).map((pin) => ({
      id: pin.id,
      ...getPinWorldPos(c, pin.id),
    })),
  }));

  let bestSnapDx: number | null = null;
  let bestScoreX = snapThreshold + 1;
  let bestSnapDy: number | null = null;
  let bestScoreY = snapThreshold + 1;

  // Test center, edge, and pin X alignments
  for (const st of statBoxes) {
    // Center X
    const dCenterX = st.box.cx - pBox.cx;
    if (Math.abs(dCenterX) <= snapThreshold && Math.abs(dCenterX) < bestScoreX) {
      bestScoreX = Math.abs(dCenterX);
      bestSnapDx = dCenterX;
    }
    // Left / Right edges
    for (const diff of [
      st.box.left - pBox.left,
      st.box.right - pBox.right,
      st.box.left - pBox.right,
      st.box.right - pBox.left,
    ]) {
      if (Math.abs(diff) <= snapThreshold && Math.abs(diff) < bestScoreX) {
        bestScoreX = Math.abs(diff);
        bestSnapDx = diff;
      }
    }
    // Pin X alignments
    for (const dp of pPins) {
      for (const sp of st.pins) {
        const diff = sp.x - dp.x;
        if (Math.abs(diff) <= snapThreshold && Math.abs(diff) <= bestScoreX) {
          bestScoreX = Math.abs(diff);
          bestSnapDx = diff;
        }
      }
    }

    // Center Y
    const dCenterY = st.box.cy - pBox.cy;
    if (Math.abs(dCenterY) <= snapThreshold && Math.abs(dCenterY) < bestScoreY) {
      bestScoreY = Math.abs(dCenterY);
      bestSnapDy = dCenterY;
    }
    // Top / Bottom edges
    for (const diff of [
      st.box.top - pBox.top,
      st.box.bottom - pBox.bottom,
      st.box.top - pBox.bottom,
      st.box.bottom - pBox.top,
    ]) {
      if (Math.abs(diff) <= snapThreshold && Math.abs(diff) < bestScoreY) {
        bestScoreY = Math.abs(diff);
        bestSnapDy = diff;
      }
    }
    // Pin Y alignments
    for (const dp of pPins) {
      for (const sp of st.pins) {
        const diff = sp.y - dp.y;
        if (Math.abs(diff) <= snapThreshold && Math.abs(diff) <= bestScoreY) {
          bestScoreY = Math.abs(diff);
          bestSnapDy = diff;
        }
      }
    }
  }

  // Equal spacing midpoint & interval snap (horizontal & vertical)
  if (stationary.length >= 2) {
    const sortedH = [...statBoxes].sort((a, b) => a.box.cx - b.box.cx);
    for (let i = 0; i < sortedH.length - 1; i++) {
      const a = sortedH[i].box;
      const b = sortedH[i + 1].box;
      const rowClose = Math.abs(a.cy - pBox.cy) < 140 || Math.abs(b.cy - pBox.cy) < 140;
      if (!rowClose) continue;
      // Midpoint snap between a & b
      const midX = (a.cx + b.cx) / 2;
      const dMid = midX - pBox.cx;
      if (bestSnapDx === null && Math.abs(dMid) <= snapThreshold) {
        bestSnapDx = dMid;
      }
      // Continuing equal center pitch right or left
      const step = b.cx - a.cx;
      if (step >= 40) {
        const nextRight = b.cx + step;
        const nextLeft = a.cx - step;
        if (bestSnapDx === null && Math.abs(nextRight - pBox.cx) <= snapThreshold) {
          bestSnapDx = nextRight - pBox.cx;
        } else if (bestSnapDx === null && Math.abs(nextLeft - pBox.cx) <= snapThreshold) {
          bestSnapDx = nextLeft - pBox.cx;
        }
      }
    }

    const sortedV = [...statBoxes].sort((a, b) => a.box.cy - b.box.cy);
    for (let i = 0; i < sortedV.length - 1; i++) {
      const a = sortedV[i].box;
      const b = sortedV[i + 1].box;
      const colClose = Math.abs(a.cx - pBox.cx) < 140 || Math.abs(b.cx - pBox.cx) < 140;
      if (!colClose) continue;
      const midY = (a.cy + b.cy) / 2;
      const dMid = midY - pBox.cy;
      if (bestSnapDy === null && Math.abs(dMid) <= snapThreshold) {
        bestSnapDy = dMid;
      }
      const step = b.cy - a.cy;
      if (step >= 40) {
        const nextDown = b.cy + step;
        const nextUp = a.cy - step;
        if (bestSnapDy === null && Math.abs(nextDown - pBox.cy) <= snapThreshold) {
          bestSnapDy = nextDown - pBox.cy;
        } else if (bestSnapDy === null && Math.abs(nextUp - pBox.cy) <= snapThreshold) {
          bestSnapDy = nextUp - pBox.cy;
        }
      }
    }
  }

  // Fall back to crisp 20px CAD grid snap when not magnetically pulled to a sub-grid pin/edge
  const finalPrimaryX =
    bestSnapDx !== null ? Math.round(candX + bestSnapDx) : snapGrid(candX);
  const finalPrimaryY =
    bestSnapDy !== null ? Math.round(candY + bestSnapDy) : snapGrid(candY);

  const finalDeltaX = finalPrimaryX - pStart.x;
  const finalDeltaY = finalPrimaryY - pStart.y;

  const snappedMoves = startPositions.map((p) => ({
    id: p.id,
    x: Math.round(p.x + finalDeltaX),
    y: Math.round(p.y + finalDeltaY),
  }));

  // Now generate ALL crisp guides at the final snapped position
  const finalComp: SchematicComponent = { ...primary, x: finalPrimaryX, y: finalPrimaryY };
  const fBox = getCompWorldBox(finalComp);
  const fPins = getComponentPins(finalComp).map((pin) => ({
    id: pin.id,
    ...getPinWorldPos(finalComp, pin.id),
  }));

  const guides: AlignmentGuide[] = [];
  const seenV = new Set<string>();
  const seenH = new Set<string>();

  const pushV = (pos: number, kind: AlignmentGuide['kind'], from?: number, to?: number, label?: string) => {
    const key = `${kind}:${pos}:${from ?? ''}:${to ?? ''}`;
    if (seenV.has(key)) return;
    seenV.add(key);
    guides.push({ id: `gv_${key}`, orientation: 'v', pos, kind, from, to, label });
  };
  const pushH = (pos: number, kind: AlignmentGuide['kind'], from?: number, to?: number, label?: string) => {
    const key = `${kind}:${pos}:${from ?? ''}:${to ?? ''}`;
    if (seenH.has(key)) return;
    seenH.add(key);
    guides.push({ id: `gh_${key}`, orientation: 'h', pos, kind, from, to, label });
  };

  for (const st of statBoxes) {
    // Centers
    if (Math.abs(st.box.cx - fBox.cx) <= 1) pushV(fBox.cx, 'center');
    if (Math.abs(st.box.cy - fBox.cy) <= 1) pushH(fBox.cy, 'center');

    // Bounding edges
    if (Math.abs(st.box.left - fBox.left) <= 1) pushV(fBox.left, 'edge');
    if (Math.abs(st.box.right - fBox.right) <= 1) pushV(fBox.right, 'edge');
    if (Math.abs(st.box.top - fBox.top) <= 1) pushH(fBox.top, 'edge');
    if (Math.abs(st.box.bottom - fBox.bottom) <= 1) pushH(fBox.bottom, 'edge');

    // Individual Terminal Pins (produces exact Simurelay-style multi-pin vertical & horizontal guides!)
    for (const fp of fPins) {
      for (const sp of st.pins) {
        if (Math.abs(sp.x - fp.x) <= 1) pushV(fp.x, 'terminal');
        if (Math.abs(sp.y - fp.y) <= 1) pushH(fp.y, 'terminal');
      }
    }
  }

  // Also project terminal pin hairlines for multi-pin grouped terminals during active move (like screenshot 2!)
  if (fPins.length >= 2) {
    for (const fp of fPins) {
      pushV(fp.x, 'terminal');
    }
    const rowY = fPins[0].y;
    if (fPins.every((fp) => Math.abs(fp.y - rowY) <= 1)) {
      pushH(rowY, 'terminal');
    }
  }

  // Equal Spacing indicators (Δx / Δy)
  if (stationary.length >= 2) {
    const sameRow = statBoxes.filter((st) => Math.abs(st.box.cy - fBox.cy) <= 24);
    if (sameRow.length >= 2) {
      const allRow = [...sameRow.map((s) => s.box), fBox].sort((a, b) => a.cx - b.cx);
      for (let i = 0; i < allRow.length - 2; i++) {
        const gap1 = Math.round(allRow[i + 1].left - allRow[i].right);
        const gap2 = Math.round(allRow[i + 2].left - allRow[i + 1].right);
        if (gap1 > 4 && Math.abs(gap1 - gap2) <= 2) {
          const yLine = Math.round((allRow[i].cy + allRow[i + 1].cy + allRow[i + 2].cy) / 3);
          const lbl = `${Math.round(gap1 / 2)}mm`;
          pushH(yLine, 'spacing', allRow[i].right, allRow[i + 1].left, lbl);
          pushH(yLine, 'spacing', allRow[i + 1].right, allRow[i + 2].left, lbl);
        }
      }
    }

    const sameCol = statBoxes.filter((st) => Math.abs(st.box.cx - fBox.cx) <= 24);
    if (sameCol.length >= 2) {
      const allCol = [...sameCol.map((s) => s.box), fBox].sort((a, b) => a.cy - b.cy);
      for (let i = 0; i < allCol.length - 2; i++) {
        const gap1 = Math.round(allCol[i + 1].top - allCol[i].bottom);
        const gap2 = Math.round(allCol[i + 2].top - allCol[i + 1].bottom);
        if (gap1 > 4 && Math.abs(gap1 - gap2) <= 2) {
          const xLine = Math.round((allCol[i].cx + allCol[i + 1].cx + allCol[i + 2].cx) / 3);
          const lbl = `${Math.round(gap1 / 2)}mm`;
          pushV(xLine, 'spacing', allCol[i].bottom, allCol[i + 1].top, lbl);
          pushV(xLine, 'spacing', allCol[i + 1].bottom, allCol[i + 2].top, lbl);
        }
      }
    }
  }

  return {
    deltaX: finalDeltaX,
    deltaY: finalDeltaY,
    snappedMoves,
    guides,
  };
}

export function applyAlignAndDistribute(
  sheet: SchematicSheet,
  selectedIds: string[],
  action: AlignAction
): SchematicSheet {
  if (selectedIds.length < 2) return sheet;
  const selSet = new Set(selectedIds);
  const targets = sheet.components.filter((c) => selSet.has(c.id));
  if (targets.length < 2) return sheet;

  const boxes = targets.map((c) => ({ comp: c, box: getCompWorldBox(c) }));
  const minLeft = Math.min(...boxes.map((b) => b.box.left));
  const maxRight = Math.max(...boxes.map((b) => b.box.right));
  const minTop = Math.min(...boxes.map((b) => b.box.top));
  const maxBottom = Math.max(...boxes.map((b) => b.box.bottom));
  const minCx = Math.min(...boxes.map((b) => b.box.cx));
  const maxCx = Math.max(...boxes.map((b) => b.box.cx));
  const minCy = Math.min(...boxes.map((b) => b.box.cy));
  const maxCy = Math.max(...boxes.map((b) => b.box.cy));
  const midCx = snapGrid((minCx + maxCx) / 2);
  const midCy = snapGrid((minCy + maxCy) / 2);

  const moves: Array<{ id: string; x: number; y: number }> = [];

  if (action === 'distH') {
    const sorted = [...targets].sort((a, b) => a.x - b.x);
    const step = (maxCx - minCx) / Math.max(1, sorted.length - 1);
    sorted.forEach((c, idx) => {
      moves.push({
        id: c.id,
        x: idx === 0 || idx === sorted.length - 1 ? c.x : snapGrid(minCx + step * idx),
        y: c.y,
      });
    });
  } else if (action === 'distV') {
    const sorted = [...targets].sort((a, b) => a.y - b.y);
    const step = (maxCy - minCy) / Math.max(1, sorted.length - 1);
    sorted.forEach((c, idx) => {
      moves.push({
        id: c.id,
        x: c.x,
        y: idx === 0 || idx === sorted.length - 1 ? c.y : snapGrid(minCy + step * idx),
      });
    });
  } else {
    for (const { comp, box } of boxes) {
      let x = comp.x;
      let y = comp.y;
      if (action === 'left') x = snapGrid(minLeft + box.width / 2);
      else if (action === 'right') x = snapGrid(maxRight - box.width / 2);
      else if (action === 'centerH') x = midCx;
      else if (action === 'top') y = snapGrid(minTop + box.height / 2);
      else if (action === 'bottom') y = snapGrid(maxBottom - box.height / 2);
      else if (action === 'middleV') y = midCy;
      moves.push({ id: comp.id, x, y });
    }
  }

  return moveComponentsAndUpdateWires(sheet, moves);
}

// ============================================================================
// FEATURE 4: SAFE COMPONENT TYPE CONVERSION WITH WIRE COMPATIBILITY ANALYSIS
// ============================================================================

const EQUIVALENT_PIN_ALIASES: Record<string, string[]> = {
  A1: ['1', 'A1', 'L', '+24', 'X1', 'P1'],
  A2: ['2', 'A2', 'N', '0V', 'X2', 'P2'],
  '1': ['A1', '1', '11', '13', '21', '55', '57', '95', '97', 'L1'],
  '2': ['A2', '2', '12', '14', '22', '56', '58', '96', '98', 'T1'],
  '11': ['13', '21', '55', '95', '1'],
  '12': ['14', '22', '56', '96', '2'],
  '13': ['11', '57', '97', '1'],
  '14': ['12', '58', '98', '2'],
  '21': ['11', '13', '55', '95'],
  '22': ['12', '14', '56', '96'],
  '55': ['11', '21', '95'],
  '56': ['12', '22', '96'],
  '57': ['13', '55'],
  '58': ['14', '56'],
  '95': ['11', '21', '55'],
  '96': ['12', '22', '56'],
  '97': ['13', '57'],
  '98': ['14', '58'],
  L1: ['1', 'M1', 'U1'],
  L2: ['3', 'M2', 'V1'],
  L3: ['5', 'M3', 'W1'],
  U1: ['L1', '1'],
  V1: ['L2', '3'],
  W1: ['L3', '5'],
};

function resolvePinMapping(oldPins: PinDef[], newPins: PinDef[]): Record<string, string | null> {
  const mapping: Record<string, string | null> = {};
  const newPinIds = new Set(newPins.map((p) => p.id));
  const claimedTargetIds = new Set<string>();

  // Pass 1: exact same pin ID
  for (const op of oldPins) {
    if (newPinIds.has(op.id) && !claimedTargetIds.has(op.id)) {
      mapping[op.id] = op.id;
      claimedTargetIds.add(op.id);
    }
  }

  // Pass 2: standard engineering pin aliases (e.g. A1<->1, 13<->11, 21<->13, etc.)
  for (const op of oldPins) {
    if (mapping[op.id] !== undefined) continue;
    const aliases = EQUIVALENT_PIN_ALIASES[op.id] ?? [];
    const hit = aliases.find((cand) => newPinIds.has(cand) && !claimedTargetIds.has(cand));
    if (hit) {
      mapping[op.id] = hit;
      claimedTargetIds.add(hit);
    }
  }

  // Pass 3: ordinal fallback ONLY when target still has matching role count (never overload 2-pin coils with 6-pin 3-phase power wires)
  for (let i = 0; i < oldPins.length; i++) {
    const op = oldPins[i];
    if (mapping[op.id] !== undefined) continue;
    if (i < newPins.length && !claimedTargetIds.has(newPins[i].id)) {
      mapping[op.id] = newPins[i].id;
      claimedTargetIds.add(newPins[i].id);
    } else {
      mapping[op.id] = null;
    }
  }

  return mapping;
}

export function analyzeComponentConversion(
  sheet: SchematicSheet,
  compId: string,
  newType: ComponentType
): ConversionAnalysis | null {
  const oldComp = sheet.components.find((c) => c.id === compId);
  const targetDef = COMPONENT_CATALOG[newType];
  if (!oldComp || !targetDef) return null;

  const oldPins = getComponentPins(oldComp);
  const newCompPreview: SchematicComponent = {
    ...oldComp,
    type: newType,
    params: { ...targetDef.defaultParams },
  };
  const newPins = getComponentPins(newCompPreview);
  const pinMapping = resolvePinMapping(oldPins, newPins);

  const mappedPinPairs: Array<{ fromPinId: string; toPinId: string }> = [];
  for (const op of oldPins) {
    const target = pinMapping[op.id];
    if (target) mappedPinPairs.push({ fromPinId: op.id, toPinId: target });
  }

  const compById = new Map(sheet.components.map((c) => [c.id, c]));
  const incompatibleWires: IncompatibleWireWarning[] = [];

  for (const w of sheet.wires) {
    if (w.fromCompId === compId) {
      if (!pinMapping[w.fromPinId]) {
        const oldPin = oldPins.find((p) => p.id === w.fromPinId);
        const other = compById.get(w.toCompId);
        incompatibleWires.push({
          wireId: w.id,
          wireLabel: w.label,
          oldPinId: w.fromPinId,
          oldPinLabel: oldPin?.label || w.fromPinId,
          otherCompTag: other?.tag || w.toCompId,
          otherPinId: w.toPinId,
          reason: 'no_equivalent_terminal',
        });
      }
    } else if (w.toCompId === compId) {
      if (!pinMapping[w.toPinId]) {
        const oldPin = oldPins.find((p) => p.id === w.toPinId);
        const other = compById.get(w.fromCompId);
        incompatibleWires.push({
          wireId: w.id,
          wireLabel: w.label,
          oldPinId: w.toPinId,
          oldPinLabel: oldPin?.label || w.toPinId,
          otherCompTag: other?.tag || w.fromCompId,
          otherPinId: w.fromPinId,
          reason: 'no_equivalent_terminal',
        });
      }
    }
  }

  return {
    oldComp,
    targetDef,
    mappedPinPairs,
    pinMapping,
    incompatibleWires,
    canConvertDirectly: incompatibleWires.length === 0,
  };
}

export function applyComponentConversion(
  sheet: SchematicSheet,
  compId: string,
  newType: ComponentType,
  incompatibleMode: 'keep_flagged' | 'disconnect_incompatible' = 'keep_flagged'
): { sheet: SchematicSheet; analysis: ConversionAnalysis } | null {
  const analysis = analyzeComponentConversion(sheet, compId, newType);
  if (!analysis) return null;

  const { oldComp, targetDef, pinMapping } = analysis;
  const convertedComp: SchematicComponent = {
    ...oldComp,
    type: newType,
    // Keep user position, rotation, flipX, flipY, tag, customColor, customSubtitle, scale!
    params: {
      ...targetDef.defaultParams,
      ratedCurrent: oldComp.params.ratedCurrent ?? targetDef.defaultParams.ratedCurrent,
      ratedVoltage: oldComp.params.ratedVoltage ?? targetDef.defaultParams.ratedVoltage,
      coilVoltage: oldComp.params.coilVoltage ?? targetDef.defaultParams.coilVoltage,
      coilType: oldComp.params.coilType ?? targetDef.defaultParams.coilType,
      poles: targetDef.defaultParams.poles ?? oldComp.params.poles,
      noCount: targetDef.defaultParams.noCount ?? oldComp.params.noCount,
      ncCount: targetDef.defaultParams.ncCount ?? oldComp.params.ncCount,
    },
  };

  const nextWires: SchematicWire[] = [];
  for (const w of sheet.wires) {
    let nextFromPin = w.fromPinId;
    let nextToPin = w.toPinId;
    let incompatible = false;

    if (w.fromCompId === compId) {
      const mapped = pinMapping[w.fromPinId];
      if (mapped) nextFromPin = mapped;
      else incompatible = true;
    }
    if (w.toCompId === compId) {
      const mapped = pinMapping[w.toPinId];
      if (mapped) nextToPin = mapped;
      else incompatible = true;
    }

    if (incompatible && incompatibleMode === 'disconnect_incompatible') {
      continue;
    }

    nextWires.push({
      ...w,
      fromPinId: nextFromPin,
      toPinId: nextToPin,
    });
  }

  return {
    sheet: {
      ...sheet,
      components: sheet.components.map((c) => (c.id === compId ? convertedComp : c)),
      wires: nextWires,
    },
    analysis,
  };
}
