import React, { useMemo } from 'react';
import { getPinWorldPos } from '../sim/catalog';
import {
  AppLanguage,
  CanvasTheme,
  CircuitDocument,
  DrawingStandard,
  PaperOrientation,
  PaperSize,
  PdfExportSettings,
  SchematicSheet,
  WirePoint,
} from '../sim/types';
import { resolveTitleBlock } from '../utils/projectDb';
import { DrawingTitleBlockSvg, TITLE_BLOCK_HEIGHT } from './DrawingTitleBlockSvg';
import { SymbolRenderer } from './SymbolRenderer';

export const PAPER_SIZES_MM: Record<PaperSize, { w: number; h: number }> = {
  A4: { w: 210, h: 297 },
  A3: { w: 297, h: 420 },
  A2: { w: 420, h: 594 },
  A1: { w: 594, h: 841 },
  A0: { w: 841, h: 1189 },
};

export function getPaperDimensionsMm(
  size: PaperSize,
  orientation: PaperOrientation
): { wMm: number; hMm: number } {
  const base = PAPER_SIZES_MM[size];
  return orientation === 'landscape'
    ? { wMm: base.h, hMm: base.w }
    : { wMm: base.w, hMm: base.h };
}

/**
 * Computes consistent SVG logical coordinate space matching the exact aspect ratio
 * of the selected ISO paper size (A4..A0) & orientation (Landscape/Portrait).
 */
export function getSheetCanvasSizePx(
  size: PaperSize,
  orientation: PaperOrientation
): { pageW: number; pageH: number; pxPerMm: number } {
  const { wMm, hMm } = getPaperDimensionsMm(size, orientation);
  // Base long side of 1400 logical SVG units gives crisp vector precision & readable title block across A4..A0
  const targetLongSide = 1400;
  const longSideMm = Math.max(wMm, hMm);
  const pxPerMm = targetLongSide / longSideMm;
  return {
    pageW: Math.round(wMm * pxPerMm),
    pageH: Math.round(hMm * pxPerMm),
    pxPerMm,
  };
}

const NOOP = () => {};
const EMPTY_PIN_POTENTIALS: Record<string, never[]> = {};

interface SchematicSheetVectorViewProps {
  doc: CircuitDocument;
  sheet: SchematicSheet;
  sheetIndex: number;
  sheetCount: number;
  settings: PdfExportSettings;
  standard: DrawingStandard;
  canvasTheme: CanvasTheme;
  lang: AppLanguage;
  showTerminals: boolean;
  svgId?: string;
  className?: string;
}

/**
 * Pure Vector SVG Renderer for any single sheet of a project.
 * Reuses SymbolRenderer & DrawingTitleBlockSvg so Preview, Multi-Page PDF,
 * and Vector Print share 100% identical engineering quality & Arabic/English shaping.
 */
export const SchematicSheetVectorView: React.FC<SchematicSheetVectorViewProps> = ({
  doc,
  sheet,
  sheetIndex,
  sheetCount,
  settings,
  standard,
  canvasTheme,
  lang,
  showTerminals,
  svgId,
  className,
}) => {
  const effectiveTheme: CanvasTheme =
    settings.paperTheme === 'light' ? 'light' : canvasTheme;
  const isLight = effectiveTheme === 'light';

  const { pageW, pageH, pxPerMm } = useMemo(
    () => getSheetCanvasSizePx(settings.paperSize, settings.orientation),
    [settings.paperSize, settings.orientation]
  );

  const marginPx = Math.max(12, Math.round(settings.marginMm * pxPerMm));
  const zoneBand = settings.showFrame ? 18 : 0;

  const frameX = marginPx + zoneBand;
  const frameY = marginPx + zoneBand;
  const frameW = Math.max(400, pageW - (marginPx + zoneBand) * 2);
  const frameH = Math.max(320, pageH - (marginPx + zoneBand) * 2);

  // Scale title block cleanly when portrait page is narrow so text remains readable
  const tbScale = frameW < 820 ? frameW / 820 : 1;
  const tbRenderedH = settings.showTitleBlock ? Math.round(TITLE_BLOCK_HEIGHT * tbScale) : 0;

  // Inner printable schematic area strictly above Title Block (never overlaps!)
  const innerPad = 18;
  const drawAreaX = frameX + innerPad;
  const drawAreaY = frameY + innerPad;
  const drawAreaW = Math.max(120, frameW - innerPad * 2);
  const drawAreaH = Math.max(120, frameH - tbRenderedH - innerPad * 2);

  // Compute exact bounding box of all components, wires, and notes on this sheet
  const { compMap, wireList, junctions, bounds } = useMemo(() => {
    const map = new Map(sheet.components.map((c) => [c.id, c]));
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (const c of sheet.components) {
      minX = Math.min(minX, c.x - 95);
      maxX = Math.max(maxX, c.x + 115);
      minY = Math.min(minY, c.y - 70);
      maxY = Math.max(maxY, c.y + 95);
    }

    const wList: Array<{ wire: SchematicSheet['wires'][number]; pts: WirePoint[] }> = [];
    const ptCount = new Map<string, { x: number; y: number; n: number }>();

    for (const w of sheet.wires) {
      const c1 = map.get(w.fromCompId);
      const c2 = map.get(w.toCompId);
      if (!c1 || !c2) continue;
      const p1 = getPinWorldPos(c1, w.fromPinId);
      const p2 = getPinWorldPos(c2, w.toPinId);
      if (!p1 || !p2) continue;
      const pts = [p1, ...w.waypoints, p2];
      wList.push({ wire: w, pts });
      for (const p of pts) {
        minX = Math.min(minX, p.x - 24);
        maxX = Math.max(maxX, p.x + 24);
        minY = Math.min(minY, p.y - 24);
        maxY = Math.max(maxY, p.y + 24);
        const key = `${Math.round(p.x)},${Math.round(p.y)}`;
        const entry = ptCount.get(key);
        if (entry) entry.n += 1;
        else ptCount.set(key, { x: p.x, y: p.y, n: 1 });
      }
    }

    for (const n of sheet.notes ?? []) {
      const fs = n.fontSize ?? 12;
      const lines = n.text.split('\n');
      const maxChars = lines.reduce((m, l) => Math.max(m, l.length), 6);
      const boxW = Math.max(96, maxChars * (fs * 0.62) + 20);
      const boxH = lines.length * (fs + 5) + 14;
      minX = Math.min(minX, n.x - 10);
      maxX = Math.max(maxX, n.x + boxW + 10);
      minY = Math.min(minY, n.y - 10);
      maxY = Math.max(maxY, n.y + boxH + 10);
    }

    if (!Number.isFinite(minX)) {
      minX = 0;
      maxX = 960;
      minY = 0;
      maxY = 600;
    }

    const juncs: WirePoint[] = [];
    for (const entry of ptCount.values()) {
      if (entry.n >= 3) juncs.push({ x: entry.x, y: entry.y });
    }

    return {
      compMap: map,
      wireList: wList,
      junctions: juncs,
      bounds: {
        minX,
        minY,
        w: Math.max(160, maxX - minX),
        h: Math.max(160, maxY - minY),
      },
    };
  }, [sheet]);

  // Compute transform placing schematic cleanly into drawArea without clipping
  const contentScale = settings.fitToPage
    ? Math.min(1.35, Math.min(drawAreaW / bounds.w, drawAreaH / bounds.h))
    : 1;
  const tx = drawAreaX + (drawAreaW - bounds.w * contentScale) / 2 - bounds.minX * contentScale;
  const ty = drawAreaY + (drawAreaH - bounds.h * contentScale) / 2 - bounds.minY * contentScale;

  const tb = resolveTitleBlock(doc, sheet, lang);
  const pageLabel = sheet.pageNumber?.trim() || `${sheetIndex} / ${sheetCount}`;

  const bg = isLight ? '#ffffff' : '#0a101b';
  const frameStroke = isLight ? '#0f172a' : '#475569';
  const zoneStroke = isLight ? '#94a3b8' : '#24344e';
  const zoneText = isLight ? '#475569' : '#64748b';
  const gridMinor = isLight ? '#e5e7eb' : '#131d2e';
  const gridMajor = isLight ? '#cbd5e1' : '#1b2942';
  const wireStroke = isLight ? '#0f172a' : '#cbd5e1';

  const clipPrefix = `pdf_s${sheetIndex}_${sheet.id.replace(/[^a-zA-Z0-9]/g, '')}`;

  return (
    <svg
      id={svgId}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${pageW} ${pageH}`}
      width={pageW}
      height={pageH}
      className={className}
      style={{ display: 'block', background: bg }}
    >
      <defs>
        <pattern id={`${clipPrefix}_gm`} width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M 20 0 L 0 0 0 20" fill="none" stroke={gridMinor} strokeWidth="0.6" />
        </pattern>
        <pattern id={`${clipPrefix}_gM`} width="100" height="100" patternUnits="userSpaceOnUse">
          <rect width="100" height="100" fill={`url(#${clipPrefix}_gm)`} />
          <path d="M 100 0 L 0 0 0 100" fill="none" stroke={gridMajor} strokeWidth="0.9" />
        </pattern>
        <clipPath id={`${clipPrefix}_drawclip`}>
          <rect
            x={frameX + 2}
            y={frameY + 2}
            width={Math.max(20, frameW - 4)}
            height={Math.max(20, frameH - tbRenderedH - 4)}
          />
        </clipPath>
      </defs>

      {/* Sheet Paper Background */}
      <rect x={0} y={0} width={pageW} height={pageH} fill={bg} />

      {/* Optional CAD Grid inside Printable Area */}
      {settings.showGrid && (
        <rect
          x={frameX}
          y={frameY}
          width={frameW}
          height={Math.max(20, frameH - tbRenderedH)}
          fill={`url(#${clipPrefix}_gM)`}
        />
      )}

      {/* Optional Engineering Sheet Frame + IEC Zone Indices (1..8 / A..F) */}
      {settings.showFrame && (
        <g>
          <rect
            x={marginPx}
            y={marginPx}
            width={pageW - marginPx * 2}
            height={pageH - marginPx * 2}
            fill="none"
            stroke={zoneStroke}
            strokeWidth={1.1}
          />
          <rect
            x={frameX}
            y={frameY}
            width={frameW}
            height={frameH}
            fill="none"
            stroke={frameStroke}
            strokeWidth={1.6}
          />
          {[1, 2, 3, 4, 5, 6, 7, 8].map((col, idx) => {
            const colW = frameW / 8;
            const cx = frameX + colW * idx + colW / 2;
            const tickX = frameX + colW * idx;
            return (
              <g key={col}>
                {idx > 0 && (
                  <>
                    <line x1={tickX} y1={marginPx} x2={tickX} y2={frameY} stroke={zoneStroke} strokeWidth={0.8} />
                    <line x1={tickX} y1={frameY + frameH} x2={tickX} y2={pageH - marginPx} stroke={zoneStroke} strokeWidth={0.8} />
                  </>
                )}
                <text x={cx} y={frameY - 5} textAnchor="middle" fill={zoneText} fontSize={9} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {col}
                </text>
                <text x={cx} y={frameY + frameH + 12} textAnchor="middle" fill={zoneText} fontSize={9} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {col}
                </text>
              </g>
            );
          })}
          {['A', 'B', 'C', 'D', 'E', 'F'].map((row, idx) => {
            const rowH = frameH / 6;
            const cy = frameY + rowH * idx + rowH / 2 + 3;
            const tickY = frameY + rowH * idx;
            return (
              <g key={row}>
                {idx > 0 && (
                  <>
                    <line x1={marginPx} y1={tickY} x2={frameX} y2={tickY} stroke={zoneStroke} strokeWidth={0.8} />
                    <line x1={frameX + frameW} y1={tickY} x2={pageW - marginPx} y2={tickY} stroke={zoneStroke} strokeWidth={0.8} />
                  </>
                )}
                <text x={marginPx + zoneBand / 2} y={cy} textAnchor="middle" fill={zoneText} fontSize={9} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {row}
                </text>
                <text x={frameX + frameW + zoneBand / 2} y={cy} textAnchor="middle" fill={zoneText} fontSize={9} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                  {row}
                </text>
              </g>
            );
          })}
        </g>
      )}

      {/* Clipped Vector Schematic World (Wires + Junctions + Symbols + Notes) */}
      <g clipPath={`url(#${clipPrefix}_drawclip)`}>
        <g transform={`translate(${tx}, ${ty}) scale(${contentScale})`}>
          {/* Wires */}
          {wireList.map(({ wire, pts }) => {
            const d = pts
              .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
              .join(' ');
            const mid =
              pts.length >= 2
                ? {
                    x: (pts[0].x + pts[pts.length - 1].x) / 2,
                    y: (pts[0].y + pts[pts.length - 1].y) / 2,
                  }
                : null;
            return (
              <g key={wire.id}>
                <path
                  d={d}
                  fill="none"
                  stroke={wireStroke}
                  strokeWidth={2}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {wire.label && mid && (
                  <g transform={`translate(${mid.x}, ${mid.y - 8})`}>
                    <rect
                      x={-16}
                      y={-7}
                      width={32}
                      height={12}
                      rx={2}
                      fill={bg}
                      stroke={frameStroke}
                      strokeWidth={0.6}
                    />
                    <text
                      x={0}
                      y={2}
                      textAnchor="middle"
                      fill={wireStroke}
                      fontSize={7.5}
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

          {/* Junction Dots */}
          {junctions.map((j, i) => (
            <circle key={i} cx={j.x} cy={j.y} r={3.4} fill={wireStroke} />
          ))}

          {/* 2D Vector Electrical Symbols with Component Tags & Terminal Pin Numbers */}
          {sheet.components.map((comp) => (
            <SymbolRenderer
              key={comp.id}
              comp={comp}
              runtime={undefined}
              pinPotentials={EMPTY_PIN_POTENTIALS}
              isSimulating={false}
              isSelected={false}
              showTerminals={showTerminals}
              wireMode={false}
              standard={standard}
              canvasTheme={effectiveTheme}
              activeWireStart={null}
              onPinClick={NOOP}
              onPinHover={NOOP}
              onCompPointerDown={NOOP}
              onCompPointerUp={NOOP}
              onCompClick={NOOP}
            />
          ))}

          {/* Notes */}
          {(sheet.notes ?? []).map((note) => {
            const fs = note.fontSize ?? 12;
            const lines = note.text.split('\n');
            const maxChars = lines.reduce((m, l) => Math.max(m, l.length), 6);
            const boxW = Math.max(96, maxChars * (fs * 0.62) + 20);
            const boxH = lines.length * (fs + 5) + 14;
            return (
              <g key={note.id} transform={`translate(${note.x}, ${note.y})`}>
                <rect
                  x={0}
                  y={0}
                  width={boxW}
                  height={boxH}
                  rx={4}
                  fill={isLight ? '#fefce8' : '#0f172a'}
                  stroke={isLight ? '#ca8a04' : '#475569'}
                  strokeWidth={1}
                />
                {lines.map((line, i) => (
                  <text
                    key={i}
                    x={10}
                    y={16 + i * (fs + 5)}
                    fill={note.color || (isLight ? '#0f172a' : '#e2e8f0')}
                    fontSize={fs}
                    fontWeight={600}
                    fontFamily="'Cairo', 'Noto Sans Arabic', 'Tahoma', sans-serif"
                  >
                    {line}
                  </text>
                ))}
              </g>
            );
          })}
        </g>
      </g>

      {/* Bottom Engineering Drawing Title Block */}
      {settings.showTitleBlock && (
        <g
          transform={`translate(${frameX}, ${frameY + frameH - tbRenderedH}) scale(${tbScale})`}
        >
          <DrawingTitleBlockSvg
            x={0}
            y={0}
            width={Math.round(frameW / tbScale)}
            titleBlock={tb}
            pageLabel={pageLabel}
            standard={standard}
            theme={effectiveTheme}
            lang={lang}
            interactive={false}
            clipIdPrefix={clipPrefix}
          />
        </g>
      )}
    </svg>
  );
};
