import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Focus, Maximize2, RotateCcw, ZoomIn, ZoomOut } from 'lucide-react';
import { getPinWorldPos, GRID_SIZE } from '../sim/catalog';
import { formatPinVoltage, getPotentialColor, getPotentialLabel } from '../sim/solver';
import {
  AppLanguage,
  CanvasTheme,
  DrawingStandard,
  ProjectTitleBlock,
  SchematicComponent,
  SchematicNote,
  SchematicWire,
  SimulationState,
  WirePoint,
} from '../sim/types';
import { createDefaultTitleBlock } from '../utils/projectDb';
import { AlignmentGuide, computeDragAlignment } from '../utils/cadOperations';
import { DrawingTitleBlockSvg, TITLE_BLOCK_HEIGHT } from './DrawingTitleBlockSvg';
import { SymbolRenderer } from './SymbolRenderer';

export type CanvasTool = 'select' | 'box' | 'wire' | 'note' | 'measure' | 'pan';

const MIN_ZOOM = 0.25;
const MAX_ZOOM = 4.0;

interface SchematicCanvasProps {
  svgRef?: React.RefObject<SVGSVGElement | null>;
  components: SchematicComponent[];
  wires: SchematicWire[];
  notes: SchematicNote[];
  simState: SimulationState;
  mode: 'sim' | 'edit';
  tool: CanvasTool;
  standard: DrawingStandard;
  canvasTheme: CanvasTheme;
  lang: AppLanguage;
  selectedCompIds: string[];
  selectedWireId: string | null;
  selectedNoteId: string | null;
  showTerminals: boolean;
  showUnusedTerminals?: boolean;
  showFlowParticles: boolean;
  realisticHardware?: boolean;
  showGrid?: boolean;
  showRulers?: boolean;
  projectName?: string;
  sheetName?: string;
  sheetIndex?: number;
  sheetCount?: number;
  titleBlock?: ProjectTitleBlock;
  showTitleBlock?: boolean;
  pageLabel?: string;
  onEditTitleBlock?: () => void;
  zoom: number;
  pan: { x: number; y: number };
  onZoomChange: (z: number) => void;
  onPanChange: (p: { x: number; y: number }) => void;
  onZoomIn?: () => void;
  onZoomOut?: () => void;
  onResetZoom?: () => void;
  onFitView?: () => void;
  onZoomToSelection?: () => void;
  onSelectComps: (ids: string[]) => void;
  onSelectWire: (id: string | null) => void;
  onSelectNote: (id: string | null) => void;
  onBeginCompDrag?: () => void;
  onMoveComps: (moves: Array<{ id: string; x: number; y: number }>) => void;
  onMoveNote: (id: string, x: number, y: number) => void;
  onAddNoteAt: (x: number, y: number) => void;
  onAddWire: (
    fromCompId: string,
    fromPinId: string,
    toCompId: string,
    toPinId: string,
    waypoints: WirePoint[]
  ) => void;
  onSimInteractDown: (comp: SchematicComponent) => void;
  onSimInteractUp: (comp: SchematicComponent) => void;
  onSimInteractClick: (comp: SchematicComponent) => void;
  onCompDoubleOpenProps?: (comp: SchematicComponent) => void;
  onDropCatalogItem: (type: string, x: number, y: number) => void;
  onDropLibraryItem?: (libraryId: string, x: number, y: number) => void;
}

function snap(v: number): number {
  return Math.round(v / GRID_SIZE) * GRID_SIZE;
}

interface WireSegment {
  wireId: string;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  isHoriz: boolean;
  isVert: boolean;
}

/**
 * Builds crisp orthogonal SVG path string with semicircular crossing hops
 * wherever a horizontal wire crosses an unrelated vertical wire (no shared junction).
 */
function buildOrthogonalPathWithHops(
  pts: WirePoint[],
  hopsOnWire: Array<{ x: number; y: number }>
): string {
  if (pts.length < 2) return '';
  let d = `M ${pts[0].x} ${pts[0].y}`;
  const hopR = 5;

  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const isHoriz = Math.abs(a.y - b.y) < 1 && Math.abs(a.x - b.x) > 12;

    if (!isHoriz || hopsOnWire.length === 0) {
      d += ` L ${b.x} ${b.y}`;
      continue;
    }

    const minX = Math.min(a.x, b.x);
    const maxX = Math.max(a.x, b.x);
    const dir = b.x >= a.x ? 1 : -1;

    const segHops = hopsOnWire
      .filter((h) => Math.abs(h.y - a.y) < 1 && h.x > minX + hopR + 2 && h.x < maxX - hopR - 2)
      .sort((p, q) => (dir === 1 ? p.x - q.x : q.x - p.x));

    if (segHops.length === 0) {
      d += ` L ${b.x} ${b.y}`;
      continue;
    }

    for (const h of segHops) {
      const startX = h.x - dir * hopR;
      const endX = h.x + dir * hopR;
      const sweep = dir === 1 ? 1 : 0;
      d += ` L ${startX} ${a.y} A ${hopR} ${hopR} 0 0 ${sweep} ${endX} ${a.y}`;
    }
    d += ` L ${b.x} ${b.y}`;
  }

  return d;
}

function getWireLabelPosition(pts: WirePoint[]): { x: number; y: number } {
  if (pts.length < 2) return { x: 0, y: 0 };
  let bestLen = -1;
  let bestMid = { x: (pts[0].x + pts[1].x) / 2, y: (pts[0].y + pts[1].y) / 2 };
  for (let i = 0; i < pts.length - 1; i++) {
    const len = Math.hypot(pts[i + 1].x - pts[i].x, pts[i + 1].y - pts[i].y);
    if (len > bestLen) {
      bestLen = len;
      bestMid = {
        x: (pts[i].x + pts[i + 1].x) / 2,
        y: (pts[i].y + pts[i + 1].y) / 2,
      };
    }
  }
  return bestMid;
}

export const SchematicCanvas: React.FC<SchematicCanvasProps> = ({
  svgRef: externalSvgRef,
  components,
  wires,
  notes,
  simState,
  mode,
  tool,
  standard,
  canvasTheme,
  lang,
  selectedCompIds,
  selectedWireId,
  selectedNoteId,
  showTerminals,
  showUnusedTerminals = false,
  showFlowParticles,
  realisticHardware = false,
  showGrid = true,
  showRulers = true,
  projectName = 'ELAPPRO Electrical Project',
  sheetName = 'MAIN SCHEMATIC',
  sheetIndex = 1,
  sheetCount = 1,
  titleBlock,
  showTitleBlock = true,
  pageLabel,
  onEditTitleBlock,
  zoom,
  pan,
  onZoomChange,
  onPanChange,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onFitView,
  onZoomToSelection,
  onSelectComps,
  onSelectWire,
  onSelectNote,
  onBeginCompDrag,
  onMoveComps,
  onMoveNote,
  onAddNoteAt,
  onAddWire,
  onSimInteractDown,
  onSimInteractUp,
  onSimInteractClick,
  onCompDoubleOpenProps,
  onDropCatalogItem,
  onDropLibraryItem,
}) => {
  const internalSvgRef = useRef<SVGSVGElement | null>(null);
  const svgRef = externalSvgRef ?? internalSvgRef;
  const isLight = canvasTheme === 'light';

  // Keep live zoom/pan in refs so native wheel & multi-touch frames never read stale values
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panRef = useRef(pan);
  panRef.current = pan;

  const [wireDraft, setWireDraft] = useState<{
    fromCompId: string;
    fromPinId: string;
    waypoints: WirePoint[];
  } | null>(null);
  const [cursorWorld, setCursorWorld] = useState<WirePoint | null>(null);
  const [cursorScreen, setCursorScreen] = useState<{ x: number; y: number } | null>(null);

  // Clear wire draft whenever leaving wire tool or switching to simulation
  useEffect(() => {
    if (mode !== 'edit' || tool !== 'wire') {
      setWireDraft(null);
      setCursorWorld(null);
    }
  }, [mode, tool]);

  // Measure Tool state (ruler line A -> B in world coordinates)
  const [measureLine, setMeasureLine] = useState<{
    x1: number;
    y1: number;
    x2: number;
    y2: number;
    dragging: boolean;
  } | null>(null);

  // Hover voltage probe in Simulation or Measure mode
  const [probeInfo, setProbeInfo] = useState<{
    title: string;
    voltage: string;
    x: number;
    y: number;
  } | null>(null);

  // Temporary Smart Alignment Guides (visible only during active drag, never exported)
  const [activeAlignGuides, setActiveAlignGuides] = useState<AlignmentGuide[]>([]);

  useEffect(() => {
    if (mode !== 'edit') {
      setActiveAlignGuides([]);
    }
  }, [mode]);

  // Dragging multiple selected components together
  const dragCompRef = useRef<{
    anchorStartX: number;
    anchorStartY: number;
    startPositions: Array<{ id: string; x: number; y: number }>;
    didBeginDrag: boolean;
  } | null>(null);

  // Double-tap tracker for opening mobile Properties sheet cleanly
  const lastTapRef = useRef<{ compId: string; time: number } | null>(null);

  // Dragging a canvas note
  const dragNoteRef = useRef<{
    id: string;
    offsetX: number;
    offsetY: number;
  } | null>(null);

  // Dragging marquee box selection
  const [marquee, setMarquee] = useState<{
    startX: number;
    startY: number;
    curX: number;
    curY: number;
  } | null>(null);

  // Panning state
  const panDragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
  } | null>(null);

  // Capture-phase multi-touch state for Pinch-to-Zoom AND Two-Finger Pan
  const activePointersRef = useRef<Map<number, { x: number; y: number; pointerType: string }>>(new Map());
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

  // Non-passive wheel listener on the SVG for crisp desktop mouse-wheel & trackpad zoom toward cursor
  useEffect(() => {
    const el = svgRef.current;
    if (!el) return;
    const onNativeWheel = (e: WheelEvent) => {
      e.preventDefault();
      const curZoom = zoomRef.current;
      const curPan = panRef.current;
      // Support both mouse wheel notches and smooth trackpad pinch (ctrlKey)
      const deltaScale = e.ctrlKey ? Math.exp(-e.deltaY * 0.008) : e.deltaY < 0 ? 1.12 : 1 / 1.12;
      const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((curZoom * deltaScale).toFixed(3))));
      if (Math.abs(nextZoom - curZoom) < 0.001) return;
      const rect = el.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      const wx = (mx - curPan.x) / curZoom;
      const wy = (my - curPan.y) / curZoom;
      onZoomChange(nextZoom);
      onPanChange({
        x: Math.round(mx - wx * nextZoom),
        y: Math.round(my - wy * nextZoom),
      });
    };
    el.addEventListener('wheel', onNativeWheel, { passive: false });
    return () => el.removeEventListener('wheel', onNativeWheel);
  }, [svgRef, onZoomChange, onPanChange]);

  const compMap = useMemo(() => {
    const m = new Map<string, SchematicComponent>();
    for (const c of components) m.set(c.id, c);
    return m;
  }, [components]);

  const selectedSet = useMemo(() => new Set(selectedCompIds), [selectedCompIds]);

  const connectedPins = useMemo(() => {
    const set = new Set<string>();
    for (const w of wires) {
      set.add(`${w.fromCompId}:${w.fromPinId}`);
      set.add(`${w.toCompId}:${w.toPinId}`);
    }
    return set;
  }, [wires]);

  const diagSeverityByComp = useMemo(() => {
    const map: Record<string, 'error' | 'warning'> = {};
    for (const d of simState.diagnostics ?? []) {
      if (!d.compId) continue;
      if (d.severity === 'error') {
        map[d.compId] = 'error';
      } else if (d.severity === 'warning' && map[d.compId] !== 'error') {
        map[d.compId] = 'warning';
      }
    }
    return map;
  }, [simState.diagnostics]);

  const clientToWorld = useCallback(
    (clientX: number, clientY: number) => {
      const rect = svgRef.current?.getBoundingClientRect();
      if (!rect) return { x: 0, y: 0 };
      const sx = clientX - rect.left;
      const sy = clientY - rect.top;
      return {
        x: (sx - pan.x) / zoom,
        y: (sy - pan.y) / zoom,
      };
    },
    [pan.x, pan.y, zoom, svgRef]
  );

  // Compute all resolved wire polylines, junction dots, AND non-connected crossing hops!
  const { wirePaths, junctions, hopsByWire } = useMemo(() => {
    const pointCounts = new Map<string, { x: number; y: number; count: number }>();
    const paths = wires
      .map((w) => {
        const fc = compMap.get(w.fromCompId);
        const tc = compMap.get(w.toCompId);
        if (!fc || !tc) return null;
        const p1 = getPinWorldPos(fc, w.fromPinId);
        const p2 = getPinWorldPos(tc, w.toPinId);
        const pts: WirePoint[] = [p1, ...w.waypoints, p2];
        for (const pt of pts) {
          const key = `${Math.round(pt.x)},${Math.round(pt.y)}`;
          const prev = pointCounts.get(key);
          if (prev) prev.count += 1;
          else pointCounts.set(key, { x: Math.round(pt.x), y: Math.round(pt.y), count: 1 });
        }
        return { wire: w, pts };
      })
      .filter(Boolean) as Array<{ wire: SchematicWire; pts: WirePoint[] }>;

    const juncSet = new Set<string>();
    const juncList: Array<{ x: number; y: number }> = [];
    for (const [key, item] of pointCounts.entries()) {
      if (item.count >= 3) {
        juncList.push({ x: item.x, y: item.y });
        juncSet.add(key);
      }
    }

    // Collect orthogonal segments to find true non-connected crossings
    const horizSegs: WireSegment[] = [];
    const vertSegs: WireSegment[] = [];
    for (const item of paths) {
      for (let i = 0; i < item.pts.length - 1; i++) {
        const a = item.pts[i];
        const b = item.pts[i + 1];
        if (Math.abs(a.y - b.y) < 1 && Math.abs(a.x - b.x) > 10) {
          horizSegs.push({
            wireId: item.wire.id,
            x1: Math.min(a.x, b.x),
            y1: a.y,
            x2: Math.max(a.x, b.x),
            y2: b.y,
            isHoriz: true,
            isVert: false,
          });
        } else if (Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) > 10) {
          vertSegs.push({
            wireId: item.wire.id,
            x1: a.x,
            y1: Math.min(a.y, b.y),
            x2: b.x,
            y2: Math.max(a.y, b.y),
            isHoriz: false,
            isVert: true,
          });
        }
      }
    }

    const hopsMap: Record<string, Array<{ x: number; y: number }>> = {};
    for (const h of horizSegs) {
      for (const v of vertSegs) {
        if (h.wireId === v.wireId) continue;
        // Strict interior crossing (not touching endpoints or junction dots)
        if (v.x1 > h.x1 + 6 && v.x1 < h.x2 - 6 && h.y1 > v.y1 + 6 && h.y1 < v.y2 - 6) {
          const crossKey = `${Math.round(v.x1)},${Math.round(h.y1)}`;
          if (juncSet.has(crossKey)) continue;
          if (!hopsMap[h.wireId]) hopsMap[h.wireId] = [];
          hopsMap[h.wireId].push({ x: v.x1, y: h.y1 });
        }
      }
    }

    return { wirePaths: paths, junctions: juncList, hopsByWire: hopsMap };
  }, [wires, compMap]);

  const handlePinClick = (compId: string, pinId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (isPinchingRef.current || Date.now() < pinchCooldownUntilRef.current) return;
    if (mode !== 'edit' || tool !== 'wire') return;

    if (!wireDraft) {
      setWireDraft({ fromCompId: compId, fromPinId: pinId, waypoints: [] });
      return;
    }

    if (wireDraft.fromCompId === compId && wireDraft.fromPinId === pinId) {
      setWireDraft(null);
      return;
    }

    const startComp = compMap.get(wireDraft.fromCompId);
    const endComp = compMap.get(compId);
    let finalWaypoints = [...wireDraft.waypoints];
    if (startComp && endComp && finalWaypoints.length === 0) {
      const p1 = getPinWorldPos(startComp, wireDraft.fromPinId);
      const p2 = getPinWorldPos(endComp, pinId);
      if (p1.x !== p2.x && p1.y !== p2.y) {
        finalWaypoints = [{ x: p1.x, y: p2.y }];
      }
    }

    onAddWire(wireDraft.fromCompId, wireDraft.fromPinId, compId, pinId, finalWaypoints);
    setWireDraft(null);
  };

  // CAPTURE PHASE: Always track all active pointers (even when landing on symbols/wires)
  // so 2-finger Pinch-to-Zoom and 2-finger Pan work reliably everywhere without conflicts!
  const handleSvgPointerDownCapture = (e: React.PointerEvent<SVGSVGElement>) => {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      activePointersRef.current.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
        pointerType: e.pointerType,
      });

      if (activePointersRef.current.size >= 2) {
        // Immediately cancel any single-finger drag/select/measure so symbols NEVER move during pinch/pan!
        dragCompRef.current = null;
        dragNoteRef.current = null;
        panDragRef.current = null;
        setMarquee(null);
        setMeasureLine((prev) => (prev?.dragging ? null : prev));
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
        try {
          e.currentTarget.setPointerCapture(e.pointerId);
        } catch {
          // ignore if capture unavailable
        }
        e.stopPropagation();
        return;
      }
    }

    // In Hand Tool (pan), intercept even clicks directly on symbols/wires so elements NEVER move while panning!
    if (tool === 'pan' || e.button === 1) {
      panDragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origPanX: panRef.current.x,
        origPanY: panRef.current.y,
      };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      e.stopPropagation();
    }
  };

  const handleSvgPointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (isPinchingRef.current || activePointersRef.current.size >= 2) return;
    if (Date.now() < pinchCooldownUntilRef.current) return;

    if (tool === 'measure') {
      const w = clientToWorld(e.clientX, e.clientY);
      const sx = snap(w.x);
      const sy = snap(w.y);
      setMeasureLine({ x1: sx, y1: sy, x2: sx, y2: sy, dragging: true });
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      return;
    }

    if (mode === 'edit' && tool === 'note' && e.target === svgRef.current) {
      const w = clientToWorld(e.clientX, e.clientY);
      onAddNoteAt(snap(w.x), snap(w.y));
      return;
    }

    if (mode === 'edit' && tool === 'wire') {
      // NEVER pan the board with 1 finger while in Wire mode!
      if (wireDraft) {
        const w = clientToWorld(e.clientX, e.clientY);
        setWireDraft((prev) =>
          prev ? { ...prev, waypoints: [...prev.waypoints, { x: snap(w.x), y: snap(w.y) }] } : null
        );
      }
      return;
    }

    // Marquee multi-select box when dragging on empty canvas in box tool or with Shift held
    if (mode === 'edit' && (tool === 'box' || (tool === 'select' && e.shiftKey)) && e.target === svgRef.current) {
      const w = clientToWorld(e.clientX, e.clientY);
      setMarquee({ startX: w.x, startY: w.y, curX: w.x, curY: w.y });
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
      return;
    }

    // Dragging on empty canvas in Select or Simulation mode pans the drawing board smoothly
    if (e.target === svgRef.current) {
      onSelectComps([]);
      onSelectWire(null);
      onSelectNote(null);
      panDragRef.current = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        origPanX: panRef.current.x,
        origPanY: panRef.current.y,
      };
      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // ignore
      }
    }
  };

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, {
        x: e.clientX,
        y: e.clientY,
        pointerType: e.pointerType,
      });
    }

    // Simultaneous 2-Finger Pinch-to-Zoom AND 2-Finger Pan anchored at finger midpoint!
    if (activePointersRef.current.size >= 2 && pinchStartRef.current) {
      const pts = Array.from(activePointersRef.current.values()).slice(0, 2);
      const newDist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const newMidX = (pts[0].x + pts[1].x) / 2;
      const newMidY = (pts[0].y + pts[1].y) / 2;
      const ps = pinchStartRef.current;
      const rect = svgRef.current?.getBoundingClientRect();
      if (rect) {
        const ratio = Math.max(0.15, newDist / ps.dist);
        const nextZoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((ps.zoom * ratio).toFixed(3))));
        const worldMidX = (ps.midX - rect.left - ps.panX) / ps.zoom;
        const worldMidY = (ps.midY - rect.top - ps.panY) / ps.zoom;
        onZoomChange(nextZoom);
        onPanChange({
          x: Math.round(newMidX - rect.left - worldMidX * nextZoom),
          y: Math.round(newMidY - rect.top - worldMidY * nextZoom),
        });
      }
      return;
    }

    if (isPinchingRef.current) return;

    const rect = svgRef.current?.getBoundingClientRect();
    if (rect && e.pointerType === 'mouse') {
      setCursorScreen({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    }

    const world = clientToWorld(e.clientX, e.clientY);
    if (tool === 'wire' && wireDraft) {
      setCursorWorld({ x: snap(world.x), y: snap(world.y) });
    }

    if (measureLine?.dragging) {
      setMeasureLine((prev) =>
        prev ? { ...prev, x2: snap(world.x), y2: snap(world.y) } : null
      );
      return;
    }

    if (marquee) {
      setMarquee((prev) => (prev ? { ...prev, curX: world.x, curY: world.y } : null));
      return;
    }

    if (dragCompRef.current) {
      const d = dragCompRef.current;
      const rawDeltaX = world.x - d.anchorStartX;
      const rawDeltaY = world.y - d.anchorStartY;
      const draggingIds = d.startPositions.map((p) => p.id);
      const alignRes = computeDragAlignment(
        components,
        draggingIds,
        d.startPositions,
        rawDeltaX,
        rawDeltaY
      );
      const movedEnough = Math.abs(rawDeltaX) >= 4 || Math.abs(rawDeltaY) >= 4;
      if ((alignRes.deltaX !== 0 || alignRes.deltaY !== 0 || movedEnough) && !d.didBeginDrag) {
        d.didBeginDrag = true;
        onBeginCompDrag?.();
      }
      if (d.didBeginDrag) {
        setActiveAlignGuides(alignRes.guides);
        onMoveComps(alignRes.snappedMoves);
      }
      return;
    }

    if (dragNoteRef.current) {
      onMoveNote(
        dragNoteRef.current.id,
        snap(world.x - dragNoteRef.current.offsetX),
        snap(world.y - dragNoteRef.current.offsetY)
      );
      return;
    }

    if (panDragRef.current && panDragRef.current.pointerId === e.pointerId) {
      const dx = e.clientX - panDragRef.current.startX;
      const dy = e.clientY - panDragRef.current.startY;
      onPanChange({
        x: Math.round(panDragRef.current.origPanX + dx),
        y: Math.round(panDragRef.current.origPanY + dy),
      });
    }
  };

  const handleSvgPointerUp = (e: React.PointerEvent<SVGSVGElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      if (isPinchingRef.current) {
        pinchCooldownUntilRef.current = Date.now() + 180;
      }
      pinchStartRef.current = null;
      if (activePointersRef.current.size === 0) {
        isPinchingRef.current = false;
      }
    }

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // ignore
    }

    if (measureLine?.dragging) {
      setMeasureLine((prev) => (prev ? { ...prev, dragging: false } : null));
    }

    if (marquee) {
      const x1 = Math.min(marquee.startX, marquee.curX);
      const x2 = Math.max(marquee.startX, marquee.curX);
      const y1 = Math.min(marquee.startY, marquee.curY);
      const y2 = Math.max(marquee.startY, marquee.curY);
      if (Math.abs(x2 - x1) > 6 || Math.abs(y2 - y1) > 6) {
        const hitIds = components
          .filter((c) => c.x >= x1 && c.x <= x2 && c.y >= y1 && c.y <= y2)
          .map((c) => c.id);
        onSelectComps(hitIds);
        onSelectWire(null);
        onSelectNote(null);
      }
      setMarquee(null);
    }

    dragCompRef.current = null;
    dragNoteRef.current = null;
    setActiveAlignGuides([]);
    if (panDragRef.current?.pointerId === e.pointerId) {
      panDragRef.current = null;
    }
  };

  const handleCompPointerDown = (comp: SchematicComponent, e: React.PointerEvent) => {
    if (isPinchingRef.current || activePointersRef.current.size >= 2) return;
    if (Date.now() < pinchCooldownUntilRef.current) return;
    if (tool === 'pan') return;
    e.stopPropagation();

    if (mode === 'sim') {
      onSelectComps([comp.id]);
      onSelectWire(null);
      onSelectNote(null);
      onSimInteractDown(comp);
      return;
    }
    if (tool === 'wire' || tool === 'note' || tool === 'measure') return;

    const now = Date.now();
    if (lastTapRef.current && lastTapRef.current.compId === comp.id && now - lastTapRef.current.time < 320) {
      lastTapRef.current = null;
      onSelectComps([comp.id]);
      onCompDoubleOpenProps?.(comp);
      return;
    }
    lastTapRef.current = { compId: comp.id, time: now };

    const isMultiModifier = e.shiftKey || e.ctrlKey || e.metaKey;
    let nextSelected: string[];
    if (isMultiModifier) {
      nextSelected = selectedSet.has(comp.id)
        ? selectedCompIds.filter((id) => id !== comp.id)
        : [...selectedCompIds, comp.id];
    } else if (selectedSet.has(comp.id)) {
      nextSelected = selectedCompIds;
    } else {
      nextSelected = [comp.id];
    }

    onSelectComps(nextSelected);
    onSelectWire(null);
    onSelectNote(null);

    const world = clientToWorld(e.clientX, e.clientY);
    const startPositions = components
      .filter((c) => nextSelected.includes(c.id))
      .map((c) => ({ id: c.id, x: c.x, y: c.y }));

    dragCompRef.current = {
      anchorStartX: world.x,
      anchorStartY: world.y,
      startPositions,
      didBeginDrag: false,
    };
  };

  const handleCompPointerUp = (comp: SchematicComponent, e: React.PointerEvent) => {
    if (isPinchingRef.current) return;
    e.stopPropagation();
    if (mode === 'sim') {
      onSimInteractUp(comp);
    }
    dragCompRef.current = null;
    setActiveAlignGuides([]);
  };

  const handleCompClick = (comp: SchematicComponent, e: React.MouseEvent) => {
    if (isPinchingRef.current || Date.now() < pinchCooldownUntilRef.current) return;
    e.stopPropagation();
    if (mode === 'sim') {
      onSimInteractClick(comp);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'copy';
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const libId = e.dataTransfer.getData('application/x-sim-library-id');
    const compType = e.dataTransfer.getData('application/x-sim-comp');
    const world = clientToWorld(e.clientX, e.clientY);
    if (libId && onDropLibraryItem) {
      onDropLibraryItem(libId, snap(world.x), snap(world.y));
    } else if (compType) {
      onDropCatalogItem(compType, snap(world.x), snap(world.y));
    }
  };

  const draftPreviewPoints = useMemo(() => {
    if (!wireDraft) return '';
    const fc = compMap.get(wireDraft.fromCompId);
    if (!fc) return '';
    const start = getPinWorldPos(fc, wireDraft.fromPinId);
    const pts = [start, ...wireDraft.waypoints];
    if (cursorWorld) {
      const last = pts[pts.length - 1];
      if (last.x !== cursorWorld.x && last.y !== cursorWorld.y) {
        pts.push({ x: cursorWorld.x, y: last.y });
      }
      pts.push(cursorWorld);
    }
    return pts.map((p) => `${p.x},${p.y}`).join(' ');
  }, [wireDraft, cursorWorld, compMap]);

  const bgClass = isLight ? 'bg-[#f8fafc]' : 'bg-[#18191d]';
  const gridMinorColor = isLight ? '#e5e7eb' : '#202228';
  const gridMajorColor = isLight ? '#cbd5e1' : '#262930';
  const unenergizedWireColor = isLight ? '#334155' : '#c8cdd6';
  const unenergizedEditWireColor = isLight ? '#1e293b' : '#d8dce4';

  // Compute an engineering CAD sheet boundary enclosing all components comfortably,
  // reserving dedicated non-overlapping bottom space for the Drawing Title Block.
  const sheetFrame = useMemo(() => {
    let minX = 0;
    let minY = 0;
    let maxX = 1280;
    let maxY = 820;
    const extraBottom = showTitleBlock ? TITLE_BLOCK_HEIGHT + 90 : 120;
    for (const c of components) {
      if (c.x - 100 < minX) minX = Math.floor((c.x - 100) / 100) * 100;
      if (c.y - 100 < minY) minY = Math.floor((c.y - 100) / 100) * 100;
      if (c.x + 140 > maxX) maxX = Math.ceil((c.x + 140) / 100) * 100;
      if (c.y + extraBottom > maxY) maxY = Math.ceil((c.y + extraBottom) / 100) * 100;
    }
    for (const n of notes) {
      if (n.x - 40 < minX) minX = Math.floor((n.x - 40) / 100) * 100;
      if (n.y - 40 < minY) minY = Math.floor((n.y - 40) / 100) * 100;
      if (n.x + 220 > maxX) maxX = Math.ceil((n.x + 220) / 100) * 100;
      if (n.y + extraBottom > maxY) maxY = Math.ceil((n.y + extraBottom) / 100) * 100;
    }
    return { x: minX, y: minY, w: maxX - minX, h: maxY - minY };
  }, [components, notes, showTitleBlock]);

  // Synchronized horizontal & vertical CAD ruler ticks (world-space units -> mm where 20px = 10mm)
  const rulerTicks = useMemo(() => {
    const majorWorld = zoom < 0.65 ? 200 : 100;
    const minorWorld = majorWorld / 5;
    const hTicks: Array<{ pos: number; label?: string; major: boolean }> = [];
    const vTicks: Array<{ pos: number; label?: string; major: boolean }> = [];

    const startWorldX = Math.floor((-pan.x / zoom) / minorWorld) * minorWorld;
    const endWorldX = startWorldX + 2400 / Math.max(0.3, zoom);
    for (let wx = startWorldX; wx <= endWorldX; wx += minorWorld) {
      const sx = wx * zoom + pan.x;
      if (sx < -40 || sx > 2200) continue;
      const isMajor = Math.abs(wx % majorWorld) < 0.01;
      hTicks.push({
        pos: sx,
        major: isMajor,
        label: isMajor ? String(Math.round(wx / 2)) : undefined,
      });
    }

    const startWorldY = Math.floor((-pan.y / zoom) / minorWorld) * minorWorld;
    const endWorldY = startWorldY + 1800 / Math.max(0.3, zoom);
    for (let wy = startWorldY; wy <= endWorldY; wy += minorWorld) {
      const sy = wy * zoom + pan.y;
      if (sy < -40 || sy > 1800) continue;
      const isMajor = Math.abs(wy % majorWorld) < 0.01;
      vTicks.push({
        pos: sy,
        major: isMajor,
        label: isMajor ? String(Math.round(wy / 2)) : undefined,
      });
    }

    return { hTicks, vTicks };
  }, [pan.x, pan.y, zoom]);

  const rulerOffset = showRulers ? 22 : 0;

  return (
    <div
      dir="ltr"
      className={`relative w-full h-full overflow-hidden select-none print-canvas-root ${bgClass}`}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
      onMouseLeave={() => setCursorScreen(null)}
      onContextMenu={(e) => {
        if (wireDraft) {
          e.preventDefault();
          setWireDraft(null);
        }
        if (measureLine) {
          e.preventDefault();
          setMeasureLine(null);
        }
      }}
    >
      {/* CAD Rulers (Horizontal Top + Vertical Left) */}
      {showRulers && (
        <>
          {/* Corner Origin Unit Box */}
          <div
            className={`no-print absolute top-0 left-0 z-20 w-[22px] h-[22px] flex items-center justify-center text-[8px] font-mono-num font-bold border-r border-b ${
              isLight
                ? 'bg-[#f1f5f9] border-slate-300 text-slate-500'
                : 'bg-[#141519] border-[#262830] text-slate-400'
            }`}
          >
            mm
          </div>

          {/* Horizontal Top Ruler */}
          <div
            className={`no-print absolute top-0 left-[22px] right-0 h-[22px] z-20 overflow-hidden border-b pointer-events-none ${
              isLight
                ? 'bg-[#f8fafc] border-slate-300 text-slate-500'
                : 'bg-[#141519] border-[#262830] text-slate-400'
            }`}
          >
            <svg className="w-full h-full">
              {rulerTicks.hTicks.map((t, i) => (
                <g key={i}>
                  <line
                    x1={t.pos}
                    y1={t.major ? 4 : 14}
                    x2={t.pos}
                    y2={22}
                    stroke={isLight ? '#94a3b8' : '#353844'}
                    strokeWidth={t.major ? 1 : 0.7}
                  />
                  {t.label !== undefined && (
                    <text
                      x={t.pos + 3}
                      y={11}
                      fill={isLight ? '#475569' : '#8a919e'}
                      fontSize={8.5}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {t.label}
                    </text>
                  )}
                </g>
              ))}
              {cursorScreen && (
                <line
                  x1={cursorScreen.x}
                  y1={0}
                  x2={cursorScreen.x}
                  y2={22}
                  stroke="#82cfa0"
                  strokeWidth={1.5}
                />
              )}
            </svg>
          </div>

          {/* Vertical Left Ruler */}
          <div
            className={`no-print absolute top-[22px] left-0 bottom-0 w-[22px] z-20 overflow-hidden border-r pointer-events-none ${
              isLight
                ? 'bg-[#f8fafc] border-slate-300 text-slate-500'
                : 'bg-[#141519] border-[#262830] text-slate-400'
            }`}
          >
            <svg className="w-full h-full">
              {rulerTicks.vTicks.map((t, i) => (
                <g key={i}>
                  <line
                    x1={t.major ? 4 : 14}
                    y1={t.pos}
                    x2={22}
                    y2={t.pos}
                    stroke={isLight ? '#94a3b8' : '#353844'}
                    strokeWidth={t.major ? 1 : 0.7}
                  />
                  {t.label !== undefined && (
                    <text
                      x={10}
                      y={t.pos + 3}
                      transform={`rotate(-90 10 ${t.pos + 3})`}
                      textAnchor="end"
                      fill={isLight ? '#475569' : '#94a3b8'}
                      fontSize={8.5}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {t.label}
                    </text>
                  )}
                </g>
              ))}
              {cursorScreen && (
                <line
                  x1={0}
                  y1={cursorScreen.y}
                  x2={22}
                  y2={cursorScreen.y}
                  stroke="#059669"
                  strokeWidth={1.5}
                />
              )}
            </svg>
          </div>
        </>
      )}

      {/* Short-circuit warning banner */}
      {simState.shortCircuitActive && (
        <div
          dir={lang === 'en' ? 'ltr' : 'rtl'}
          className="no-print absolute top-8 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5 bg-red-950/95 border border-red-500 text-red-100 px-4 py-2 rounded-lg shadow-lg"
        >
          <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-ping" />
          <span className="text-xs sm:text-sm font-bold">
            {simState.shortCircuitMessage ?? (lang === 'en' ? 'Short Circuit Detected!' : 'تحذير: قصر كهربائي في الدائرة!')}
          </span>
        </div>
      )}

      {/* Active Tool Hints */}
      {mode === 'edit' && tool === 'wire' && (
        <div
          dir={lang === 'en' ? 'ltr' : 'rtl'}
          className="no-print absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-slate-900/95 border border-sky-500/40 text-sky-200 text-xs px-3.5 py-1.5 rounded-lg pointer-events-none"
        >
          {wireDraft
            ? lang === 'en'
              ? 'Click on grid to bend orthogonal wire, or click destination pin · Right-click to cancel'
              : 'انقر على الشبكة لإضافة زاوية 90° أو انقر على الطرف المستهدف · كليك يمين للإلغاء'
            : lang === 'en'
              ? 'Click any terminal pin to start drawing an electrical wire'
              : 'انقر على أي طرف توصيل (Pin) لبدء رسم سلك كهربائي'}
        </div>
      )}

      {mode === 'edit' && tool === 'note' && (
        <div
          dir={lang === 'en' ? 'ltr' : 'rtl'}
          className="no-print absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-slate-900/95 border border-amber-500/40 text-amber-200 text-xs px-3.5 py-1.5 rounded-lg pointer-events-none"
        >
          {lang === 'en'
            ? 'Click anywhere on the schematic sheet to place a text annotation'
            : 'انقر في أي مكان على مساحة الرسم لإضافة نص أو ملاحظة هندسية'}
        </div>
      )}

      {tool === 'measure' && (
        <div
          dir={lang === 'en' ? 'ltr' : 'rtl'}
          className="no-print absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-slate-900/95 border border-emerald-500/40 text-emerald-200 text-xs px-3.5 py-1.5 rounded-lg pointer-events-none"
        >
          {lang === 'en'
            ? 'Drag between any two points to measure mm distance · Hover pins/wires to probe voltage'
            : 'اسحب بين أي نقطتين لقياس المسافة (mm) · مرّر المؤشر على الأطراف والأسلاك لقياس الجهد الحي'}
        </div>
      )}

      {mode === 'edit' && tool === 'box' && (
        <div
          dir={lang === 'en' ? 'ltr' : 'rtl'}
          className="no-print absolute bottom-3 left-1/2 -translate-x-1/2 z-20 bg-slate-900/95 border border-sky-500/40 text-sky-200 text-xs px-3.5 py-1.5 rounded-lg pointer-events-none"
        >
          {lang === 'en'
            ? 'Drag a rectangle over multiple symbols to select and move/align them together'
            : 'اسحب مستطيلاً حول عدة رموز لتحديدها وتحريكها أو محاذاتها معاً'}
        </div>
      )}

      <div
        className="absolute inset-0"
        style={{ top: rulerOffset, left: rulerOffset }}
      >
      <svg
        ref={svgRef}
        className={`w-full h-full touch-none ${
          tool === 'pan'
            ? 'cursor-grab active:cursor-grabbing'
            : tool === 'wire' || tool === 'box' || tool === 'note' || tool === 'measure'
              ? 'cursor-crosshair'
              : 'cursor-default'
        }`}
        onPointerDownCapture={handleSvgPointerDownCapture}
        onPointerDown={handleSvgPointerDown}
        onPointerMove={handleSvgPointerMove}
        onPointerUp={handleSvgPointerUp}
        onPointerCancel={handleSvgPointerUp}
        onLostPointerCapture={handleSvgPointerUp}
      >
        <defs>
          <pattern
            id="gridMinor"
            width={GRID_SIZE * zoom}
            height={GRID_SIZE * zoom}
            patternUnits="userSpaceOnUse"
            x={pan.x % (GRID_SIZE * zoom)}
            y={pan.y % (GRID_SIZE * zoom)}
          >
            <path
              d={`M ${GRID_SIZE * zoom} 0 L 0 0 0 ${GRID_SIZE * zoom}`}
              fill="none"
              stroke={gridMinorColor}
              strokeWidth={0.75}
            />
          </pattern>
          <pattern
            id="gridMajor"
            width={GRID_SIZE * 5 * zoom}
            height={GRID_SIZE * 5 * zoom}
            patternUnits="userSpaceOnUse"
            x={pan.x % (GRID_SIZE * 5 * zoom)}
            y={pan.y % (GRID_SIZE * 5 * zoom)}
          >
            <rect width={GRID_SIZE * 5 * zoom} height={GRID_SIZE * 5 * zoom} fill="url(#gridMinor)" />
            <path
              d={`M ${GRID_SIZE * 5 * zoom} 0 L 0 0 0 ${GRID_SIZE * 5 * zoom}`}
              fill="none"
              stroke={gridMajorColor}
              strokeWidth={1}
            />
          </pattern>

          <filter id="greenGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="redFaultGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="amberGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="3.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
          <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
            <feGaussianBlur stdDeviation="2.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Realistic 3D Industrial Hardware Gradients */}
          <linearGradient id="symPumpBlueBody" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#3b82d6" />
            <stop offset="28%" stopColor="#2563c2" />
            <stop offset="68%" stopColor="#164694" />
            <stop offset="100%" stopColor="#0d2a60" />
          </linearGradient>
          <linearGradient id="symPumpBlueVolute" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#357bd4" />
            <stop offset="48%" stopColor="#1c54ab" />
            <stop offset="100%" stopColor="#0f2f6a" />
          </linearGradient>
          <radialGradient id="symPumpFlangeDark" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#060c18" />
            <stop offset="70%" stopColor="#0e1b33" />
            <stop offset="100%" stopColor="#1b3a70" />
          </radialGradient>
          <linearGradient id="symOrangePlate" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ff7e33" />
            <stop offset="55%" stopColor="#ea580c" />
            <stop offset="100%" stopColor="#c2410c" />
          </linearGradient>
          <linearGradient id="symMetalSilver" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="45%" stopColor="#cbd5e1" />
            <stop offset="100%" stopColor="#64748b" />
          </linearGradient>
          <linearGradient id="symDinWhite" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#f8fafc" />
            <stop offset="55%" stopColor="#e2e8f0" />
            <stop offset="100%" stopColor="#cbd5e1" />
          </linearGradient>
          <linearGradient id="symBlackPlastic" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="45%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#090d16" />
          </linearGradient>
          <linearGradient id="symDarkSlate" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#475569" />
            <stop offset="40%" stopColor="#1f2937" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <linearGradient id="symBrassPin" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="50%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#92400e" />
          </linearGradient>
        </defs>

        {/* Infinite Background + Optional CAD Grid */}
        <rect
          width="100%"
          height="100%"
          fill={isLight ? '#ffffff' : '#18191d'}
          pointerEvents="none"
        />
        {showGrid && (
          <rect width="100%" height="100%" fill="url(#gridMajor)" pointerEvents="none" />
        )}

        {/* World Space Layer */}
        <g data-schematic-world="true" transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
          {/* 0. IEC / ANSI CAD Engineering Drawing Sheet Border & ELAPPRO Title Block */}
          <g pointerEvents="none">
            {/* Outer Drawing Frame */}
            <rect
              x={sheetFrame.x - 24}
              y={sheetFrame.y - 24}
              width={sheetFrame.w + 48}
              height={sheetFrame.h + 48}
              fill={isLight ? 'rgba(255,255,255,0.68)' : 'rgba(24,25,29,0.22)'}
              stroke={isLight ? '#475569' : '#2a2d36'}
              strokeWidth={1}
            />
            {/* Inner Sheet Border */}
            <rect
              x={sheetFrame.x}
              y={sheetFrame.y}
              width={sheetFrame.w}
              height={sheetFrame.h}
              fill="none"
              stroke={isLight ? '#1e293b' : '#343844'}
              strokeWidth={1.3}
            />
            {/* Top & Bottom Column Zone Indices (1..8) */}
            {[1, 2, 3, 4, 5, 6, 7, 8].map((col, idx) => {
              const colW = sheetFrame.w / 8;
              const cx = sheetFrame.x + colW * idx + colW / 2;
              const tickX = sheetFrame.x + colW * idx;
              return (
                <g key={col}>
                  {idx > 0 && (
                    <>
                      <line x1={tickX} y1={sheetFrame.y - 24} x2={tickX} y2={sheetFrame.y} stroke={isLight ? '#94a3b8' : '#24344e'} strokeWidth={0.9} />
                      <line x1={tickX} y1={sheetFrame.y + sheetFrame.h} x2={tickX} y2={sheetFrame.y + sheetFrame.h + 24} stroke={isLight ? '#94a3b8' : '#24344e'} strokeWidth={0.9} />
                    </>
                  )}
                  <text x={cx} y={sheetFrame.y - 8} textAnchor="middle" fill={isLight ? '#475569' : '#64748b'} fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                    {col}
                  </text>
                  <text x={cx} y={sheetFrame.y + sheetFrame.h + 15} textAnchor="middle" fill={isLight ? '#475569' : '#64748b'} fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                    {col}
                  </text>
                </g>
              );
            })}
            {/* Left & Right Row Zone Indices (A..F) */}
            {['A', 'B', 'C', 'D', 'E', 'F'].map((row, idx) => {
              const rowH = sheetFrame.h / 6;
              const cy = sheetFrame.y + rowH * idx + rowH / 2 + 3.5;
              const tickY = sheetFrame.y + rowH * idx;
              return (
                <g key={row}>
                  {idx > 0 && (
                    <>
                      <line x1={sheetFrame.x - 24} y1={tickY} x2={sheetFrame.x} y2={tickY} stroke={isLight ? '#94a3b8' : '#24344e'} strokeWidth={0.9} />
                      <line x1={sheetFrame.x + sheetFrame.w} y1={tickY} x2={sheetFrame.x + sheetFrame.w + 24} y2={tickY} stroke={isLight ? '#94a3b8' : '#24344e'} strokeWidth={0.9} />
                    </>
                  )}
                  <text x={sheetFrame.x - 12} y={cy} textAnchor="middle" fill={isLight ? '#475569' : '#64748b'} fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                    {row}
                  </text>
                  <text x={sheetFrame.x + sheetFrame.w + 12} y={cy} textAnchor="middle" fill={isLight ? '#475569' : '#64748b'} fontSize={10} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                    {row}
                  </text>
                </g>
              );
            })}

            {/* Engineering Drawing Title Block (Full-Width Bottom Strip — Click to Edit Project Info) */}
            {showTitleBlock && (
              <DrawingTitleBlockSvg
                x={sheetFrame.x}
                y={sheetFrame.y + sheetFrame.h - TITLE_BLOCK_HEIGHT}
                width={sheetFrame.w}
                titleBlock={
                  titleBlock ?? createDefaultTitleBlock(projectName, lang, sheetName)
                }
                pageLabel={pageLabel || `${sheetIndex} / ${sheetCount}`}
                standard={standard}
                theme={canvasTheme}
                lang={lang}
                interactive={Boolean(onEditTitleBlock)}
                onEditClick={onEditTitleBlock}
                clipIdPrefix="canvas_tb"
              />
            )}
          </g>
          {/* 1. Electrical Wires Layer (with crossing hops, wire types, custom colors & wire numbers) */}
          {wirePaths.map(({ wire, pts }) => {
            const pot = simState.wirePotentials[wire.id];
            const isEnergized = simState.running && pot !== null && pot !== undefined;
            const wireTypeDefaultColor =
              wire.wireType === 'earth'
                ? '#22c55e'
                : wire.wireType === 'signal'
                  ? '#38bdf8'
                  : wire.wireType === 'comm'
                    ? '#a855f7'
                    : undefined;
            const baseUnenergizedColor =
              wire.customColor ||
              wireTypeDefaultColor ||
              (mode === 'edit' ? unenergizedEditWireColor : unenergizedWireColor);
            const strokeColor = isEnergized ? getPotentialColor(pot) : baseUnenergizedColor;
            const isDashedWire = wire.wireType === 'comm' || wire.wireType === 'signal';
            const isEarthWire = wire.wireType === 'earth';
            const isSel = selectedWireId === wire.id;
            const hops = hopsByWire[wire.id] ?? [];
            const d = buildOrthogonalPathWithHops(pts, hops);
            const labelPos = wire.label ? getWireLabelPosition(pts) : null;

            return (
              <g key={wire.id}>
                {/* Generous invisible hit path */}
                <path
                  d={d}
                  fill="none"
                  stroke="transparent"
                  strokeWidth={14}
                  className={mode === 'edit' ? 'cursor-pointer' : 'cursor-crosshair'}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSelectWire(wire.id);
                    onSelectComps([]);
                    onSelectNote(null);
                  }}
                  onMouseEnter={(e) => {
                    if ((mode === 'sim' || tool === 'measure') && simState.running) {
                      const w = clientToWorld(e.clientX, e.clientY);
                      setProbeInfo({
                        title: wire.label ? `${lang === 'en' ? 'Wire' : 'سلك'} ${wire.label}` : lang === 'en' ? 'Conductor' : 'سلك توصيل',
                        voltage: getPotentialLabel(pot, lang),
                        x: w.x,
                        y: w.y - 16,
                      });
                    }
                  }}
                  onMouseLeave={() => setProbeInfo(null)}
                />
                {/* Selection highlight */}
                {isSel && (
                  <path
                    d={d}
                    fill="none"
                    stroke="#0284c7"
                    strokeWidth={6}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    opacity={0.45}
                  />
                )}
                {/* Main wire */}
                <path
                  d={d}
                  fill="none"
                  stroke={strokeColor}
                  strokeWidth={
                    parseFloat(wire.gaugeMm2 ?? '0') >= 6
                      ? isEnergized
                        ? 2.8
                        : 2.2
                      : isEnergized
                        ? 2.2
                        : 1.55
                  }
                  strokeDasharray={isDashedWire ? '6 3' : undefined}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
                {/* Green-Yellow protective earth stripe */}
                {isEarthWire && (
                  <path
                    d={d}
                    fill="none"
                    stroke="#facc15"
                    strokeWidth={isEnergized ? 2.4 : 1.8}
                    strokeDasharray="6 6"
                    strokeLinejoin="round"
                    strokeLinecap="round"
                    pointerEvents="none"
                  />
                )}
                {/* Animated current pulses on energized wires */}
                {isEnergized && showFlowParticles && (
                  <path
                    d={d}
                    fill="none"
                    stroke={isLight ? '#0f172a' : '#ffffff'}
                    strokeWidth={1.2}
                    strokeDasharray="3 23"
                    strokeLinecap="round"
                    opacity={isLight ? 0.35 : 0.45}
                    className="wire-flow-anim pointer-events-none"
                  />
                )}
                {/* Wire Number / Designation Label */}
                {wire.label && labelPos && (
                  <g transform={`translate(${labelPos.x}, ${labelPos.y})`} pointerEvents="none">
                    <rect
                      x={-(wire.label.length * 3.4 + 5)}
                      y={-8}
                      width={wire.label.length * 6.8 + 10}
                      height={14}
                      rx={2}
                      fill={isLight ? '#ffffff' : '#0f172a'}
                      stroke={isSel ? '#0284c7' : isLight ? '#cbd5e1' : '#334155'}
                      strokeWidth={0.9}
                    />
                    <text
                      x={0}
                      y={2.5}
                      textAnchor="middle"
                      fill={isLight ? '#0f172a' : '#e2e8f0'}
                      fontSize={8.5}
                      fontWeight={700}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {wire.label}
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* 2. Connected Electrical Junction Dots (strictly where 3+ wires meet) */}
          {junctions.map((j, idx) => (
            <circle
              key={`j_${idx}`}
              cx={j.x}
              cy={j.y}
              r={3.2}
              fill={isLight ? '#1e293b' : '#e4e7ee'}
              stroke={isLight ? '#ffffff' : '#18191d'}
              strokeWidth={1}
              pointerEvents="none"
            />
          ))}

          {/* 3. Wire Draft Preview */}
          {wireDraft && draftPreviewPoints && (
            <polyline
              points={draftPreviewPoints}
              fill="none"
              stroke="#0284c7"
              strokeWidth={2.2}
              strokeDasharray="6 4"
              strokeLinejoin="round"
              pointerEvents="none"
            />
          )}

          {/* 4. 2D Electrical Symbols Layer */}
          {components.map((comp) => (
            <SymbolRenderer
              key={comp.id}
              comp={comp}
              runtime={simState.compState[comp.id]}
              pinPotentials={simState.pinPotentials}
              connectedPins={connectedPins}
              isSimulating={mode === 'sim' && simState.running}
              isSelected={selectedSet.has(comp.id)}
              showTerminals={showTerminals}
              showUnusedTerminals={showUnusedTerminals}
              diagnosticSeverity={diagSeverityByComp[comp.id] ?? null}
              wireMode={mode === 'edit' && tool === 'wire'}
              standard={standard}
              canvasTheme={canvasTheme}
              realisticHardware={Boolean(realisticHardware)}
              activeWireStart={
                wireDraft ? { compId: wireDraft.fromCompId, pinId: wireDraft.fromPinId } : null
              }
              onPinClick={handlePinClick}
              onPinHover={(info) => {
                if (!info || (mode !== 'sim' && tool !== 'measure') || !simState.running) {
                  setProbeInfo(null);
                  return;
                }
                const pots = simState.pinPotentials[`${info.compId}:${info.pinId}`];
                const c = compMap.get(info.compId);
                setProbeInfo({
                  title: `${c?.tag ?? ''}:${info.label}`,
                  voltage: formatPinVoltage(pots, lang),
                  x: info.x,
                  y: info.y - 16,
                });
              }}
              onCompPointerDown={handleCompPointerDown}
              onCompPointerUp={handleCompPointerUp}
              onCompClick={handleCompClick}
            />
          ))}

          {/* 5. Canvas Annotations / Engineering Notes */}
          {notes.map((note) => {
            const isSel = selectedNoteId === note.id;
            const fs = note.fontSize ?? 12;
            const lines = note.text.split('\n');
            const maxChars = lines.reduce((m, l) => Math.max(m, l.length), 6);
            const boxW = Math.max(96, maxChars * (fs * 0.62) + 20);
            const boxH = lines.length * (fs + 5) + 14;
            return (
              <g
                key={note.id}
                transform={`translate(${note.x}, ${note.y})`}
                className={mode === 'edit' ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onSelectNote(note.id);
                  onSelectComps([]);
                  onSelectWire(null);
                  if (mode === 'edit') {
                    const w = clientToWorld(e.clientX, e.clientY);
                    dragNoteRef.current = {
                      id: note.id,
                      offsetX: w.x - note.x,
                      offsetY: w.y - note.y,
                    };
                  }
                }}
              >
                <rect
                  x={0}
                  y={0}
                  width={boxW}
                  height={boxH}
                  rx={4}
                  fill={isLight ? 'rgba(254, 249, 195, 0.92)' : 'rgba(15, 23, 42, 0.88)'}
                  stroke={isSel ? '#0284c7' : isLight ? '#d97706' : '#475569'}
                  strokeWidth={isSel ? 1.8 : 1.1}
                  strokeDasharray={isSel ? '4 2' : undefined}
                />
                {lines.map((line, i) => (
                  <text
                    key={i}
                    x={10}
                    y={16 + i * (fs + 5)}
                    fill={note.color || (isLight ? '#0f172a' : '#e2e8f0')}
                    fontSize={fs}
                    fontWeight={600}
                    fontFamily="Cairo, sans-serif"
                  >
                    {line}
                  </text>
                ))}
              </g>
            );
          })}

          {/* 6. Marquee Multi-Select Rectangle */}
          {marquee && (
            <rect
              x={Math.min(marquee.startX, marquee.curX)}
              y={Math.min(marquee.startY, marquee.curY)}
              width={Math.abs(marquee.curX - marquee.startX)}
              height={Math.abs(marquee.curY - marquee.startY)}
              fill="rgba(2, 132, 199, 0.12)"
              stroke="#0284c7"
              strokeWidth={1.4}
              strokeDasharray="5 3"
              pointerEvents="none"
            />
          )}

          {/* 7. CAD Measure Dimension Line Overlay */}
          {measureLine && (
            <g pointerEvents="none">
              <line
                x1={measureLine.x1}
                y1={measureLine.y1}
                x2={measureLine.x2}
                y2={measureLine.y2}
                stroke="#059669"
                strokeWidth={2}
                strokeDasharray="5 3"
              />
              <circle cx={measureLine.x1} cy={measureLine.y1} r={4} fill="#059669" />
              <circle cx={measureLine.x2} cy={measureLine.y2} r={4} fill="#059669" />
              {(() => {
                const dxMm = Math.abs(measureLine.x2 - measureLine.x1) / 2;
                const dyMm = Math.abs(measureLine.y2 - measureLine.y1) / 2;
                const distMm = Math.hypot(dxMm, dyMm);
                const mx = (measureLine.x1 + measureLine.x2) / 2;
                const my = (measureLine.y1 + measureLine.y2) / 2;
                const txt = `D=${distMm.toFixed(1)}mm (ΔX=${dxMm.toFixed(0)}, ΔY=${dyMm.toFixed(0)})`;
                return (
                  <g transform={`translate(${mx}, ${my - 14})`}>
                    <rect
                      x={-98}
                      y={-12}
                      width={196}
                      height={20}
                      rx={4}
                      fill="#064e3b"
                      stroke="#10b981"
                      strokeWidth={1.2}
                    />
                    <text
                      x={0}
                      y={1}
                      textAnchor="middle"
                      fill="#ecfdf5"
                      fontSize={9}
                      fontWeight={700}
                      fontFamily="JetBrains Mono, monospace"
                    >
                      {txt}
                    </text>
                  </g>
                );
              })()}
            </g>
          )}

          {/* 8. Live Simulation / Measure Voltage Probe Callout */}
          {probeInfo && (mode === 'sim' || tool === 'measure') && simState.running && (
            <g transform={`translate(${probeInfo.x}, ${probeInfo.y})`} pointerEvents="none">
              <rect
                x={-72}
                y={-34}
                width={144}
                height={32}
                rx={4}
                fill="#0f172a"
                stroke="#38bdf8"
                strokeWidth={1.2}
              />
              <text
                x={0}
                y={-21}
                textAnchor="middle"
                fill="#94a3b8"
                fontSize={8.5}
                fontWeight={700}
                fontFamily="JetBrains Mono, monospace"
              >
                {probeInfo.title}
              </text>
              <text
                x={0}
                y={-8}
                textAnchor="middle"
                fill="#38bdf8"
                fontSize={9.5}
                fontWeight={700}
                fontFamily="JetBrains Mono, monospace"
              >
                {probeInfo.voltage}
              </text>
            </g>
          )}
          {/* 9. Temporary Smart CAD Alignment & Equal-Spacing Guides (Drag-only, stripped on export) */}
          {mode === 'edit' && activeAlignGuides.length > 0 && (
            <g data-alignment-guides="true" className="no-print" pointerEvents="none">
              {activeAlignGuides.map((g) => {
                if (g.kind === 'spacing' && g.from !== undefined && g.to !== undefined) {
                  const mid = (g.from + g.to) / 2;
                  if (g.orientation === 'h') {
                    return (
                      <g key={g.id}>
                        <line
                          x1={g.from}
                          y1={g.pos}
                          x2={g.to}
                          y2={g.pos}
                          stroke="#38bdf8"
                          strokeWidth={1.1}
                          strokeDasharray="3 2"
                        />
                        <line x1={g.from} y1={g.pos - 5} x2={g.from} y2={g.pos + 5} stroke="#38bdf8" strokeWidth={1.1} />
                        <line x1={g.to} y1={g.pos - 5} x2={g.to} y2={g.pos + 5} stroke="#38bdf8" strokeWidth={1.1} />
                        {g.label && (
                          <g transform={`translate(${mid}, ${g.pos - 10})`}>
                            <rect x={-18} y={-7} width={36} height={13} rx={2} fill="#0c4a6e" stroke="#38bdf8" strokeWidth={0.8} />
                            <text x={0} y={2.5} textAnchor="middle" fill="#e0f2fe" fontSize={8} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                              {g.label}
                            </text>
                          </g>
                        )}
                      </g>
                    );
                  }
                  return (
                    <g key={g.id}>
                      <line
                        x1={g.pos}
                        y1={g.from}
                        x2={g.pos}
                        y2={g.to}
                        stroke="#38bdf8"
                        strokeWidth={1.1}
                        strokeDasharray="3 2"
                      />
                      <line x1={g.pos - 5} y1={g.from} x2={g.pos + 5} y2={g.from} stroke="#38bdf8" strokeWidth={1.1} />
                      <line x1={g.pos - 5} y1={g.to} x2={g.pos + 5} y2={g.to} stroke="#38bdf8" strokeWidth={1.1} />
                      {g.label && (
                        <g transform={`translate(${g.pos + 22}, ${mid})`}>
                          <rect x={-18} y={-7} width={36} height={13} rx={2} fill="#0c4a6e" stroke="#38bdf8" strokeWidth={0.8} />
                          <text x={0} y={2.5} textAnchor="middle" fill="#e0f2fe" fontSize={8} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                            {g.label}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                }

                const strokeCol =
                  g.kind === 'center'
                    ? isLight
                      ? 'rgba(2, 132, 199, 0.55)'
                      : 'rgba(130, 207, 160, 0.45)'
                    : isLight
                      ? 'rgba(100, 116, 139, 0.48)'
                      : 'rgba(226, 232, 240, 0.28)';

                return g.orientation === 'v' ? (
                  <line
                    key={g.id}
                    x1={g.pos}
                    y1={-4000}
                    x2={g.pos}
                    y2={6000}
                    stroke={strokeCol}
                    strokeWidth={0.85}
                  />
                ) : (
                  <line
                    key={g.id}
                    x1={-4000}
                    y1={g.pos}
                    x2={6000}
                    y2={g.pos}
                    stroke={strokeCol}
                    strokeWidth={0.85}
                  />
                );
              })}
            </g>
          )}
        </g>
      </svg>
      </div>

      {/* Floating Desktop & Tablet CAD Zoom Control Bar (Zoom Out, Reset 100%, Zoom In, Fit, Zoom to Selection) */}
      {(onZoomIn || onZoomOut || onResetZoom || onFitView) && (
        <div
          dir="ltr"
          className="no-print hidden sm:flex items-center gap-0.5 absolute bottom-3 right-3 z-20 bg-[#141519]/94 backdrop-blur-xs border border-[#2a2d36] rounded-lg p-1 shadow-lg text-slate-200"
        >
          {onZoomOut && (
            <button
              type="button"
              onClick={onZoomOut}
              className="h-8 w-8 rounded-md hover:bg-[#1e2636] flex items-center justify-center cursor-pointer"
              title={lang === 'en' ? 'Zoom Out (-)' : 'تصغير (-)'}
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
          )}
          {onResetZoom && (
            <button
              type="button"
              onClick={onResetZoom}
              className="h-8 px-2 rounded-md hover:bg-[#1e2636] text-[11px] font-mono-num font-bold tabular-nums flex items-center gap-1 cursor-pointer"
              title={lang === 'en' ? 'Reset Zoom to 100%' : 'إعادة التكبير إلى 100%'}
            >
              <span>{Math.round(zoom * 100)}%</span>
              <RotateCcw className="w-3 h-3 text-slate-400" />
            </button>
          )}
          {onZoomIn && (
            <button
              type="button"
              onClick={onZoomIn}
              className="h-8 w-8 rounded-md hover:bg-[#1e2636] flex items-center justify-center cursor-pointer"
              title={lang === 'en' ? 'Zoom In (+)' : 'تكبير (+)'}
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          )}
          <div className="w-px h-5 bg-[#2a3342] mx-0.5" />
          {onFitView && (
            <button
              type="button"
              onClick={onFitView}
              className="h-8 px-2 rounded-md hover:bg-[#1e2636] text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer"
              title={lang === 'en' ? 'Fit Entire Schematic to Screen' : 'ملاءمة المخطط للشاشة'}
            >
              <Maximize2 className="w-3.5 h-3.5 text-emerald-400" />
              <span className="hidden lg:inline">{lang === 'en' ? 'Fit' : 'ملاءمة'}</span>
            </button>
          )}
          {onZoomToSelection && (
            <button
              type="button"
              onClick={onZoomToSelection}
              disabled={selectedCompIds.length === 0 && !selectedWireId && !selectedNoteId}
              className={`h-8 px-2 rounded-md text-[10.5px] font-semibold flex items-center gap-1 ${
                selectedCompIds.length > 0 || selectedWireId || selectedNoteId
                  ? 'hover:bg-[#1e2636] text-sky-300 cursor-pointer'
                  : 'text-slate-600 cursor-not-allowed'
              }`}
              title={lang === 'en' ? 'Zoom to Selection' : 'تكبير على العنصر المحدد'}
            >
              <Focus className="w-3.5 h-3.5" />
              <span className="hidden lg:inline">{lang === 'en' ? 'Selection' : 'المحدد'}</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
};
