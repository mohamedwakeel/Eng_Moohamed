import {
  AppLanguage,
  CanvasTheme,
  CircuitDocument,
  DiagramType,
  DrawingStandard,
  SchematicSheet,
} from '../sim/types';
import { getDiagramTypeLabel } from './i18n';
import { saveOrDownloadBlob } from './androidBridge';

const SAVED_PROJECTS_KEY = 'eesim_saved_projects_v1';

export interface SavedRecord {
  id: string;
  name: string;
  savedAt: string;
  diagramType: DiagramType;
  sheetCount: number;
  doc: CircuitDocument;
}

export function loadSavedProjects(): SavedRecord[] {
  try {
    const raw = localStorage.getItem(SAVED_PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveProjectToStorage(doc: CircuitDocument, customName?: string): SavedRecord[] {
  const list = loadSavedProjects();
  const name = (customName || doc.name || 'Untitled Project').trim();
  const id = doc.id || `proj_${Date.now()}`;
  const entry: SavedRecord = {
    id,
    name,
    savedAt: new Date().toLocaleString('en-GB', { hour12: false }),
    diagramType: doc.diagramType ?? doc.sheets?.[0]?.diagramType ?? 'control',
    sheetCount: doc.sheets?.length ?? 1,
    doc: JSON.parse(JSON.stringify({ ...doc, id, name })),
  };
  const next = [entry, ...list.filter((r) => r.id !== id)].slice(0, 30);
  try {
    localStorage.setItem(SAVED_PROJECTS_KEY, JSON.stringify(next));
  } catch {
    // ignore quota errors
  }
  return next;
}

export function deleteProjectFromStorage(id: string): SavedRecord[] {
  const next = loadSavedProjects().filter((r) => r.id !== id);
  try {
    localStorage.setItem(SAVED_PROJECTS_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildStandaloneSvgString(
  svgEl: SVGSVGElement,
  doc: CircuitDocument,
  activeSheet: SchematicSheet,
  standard: DrawingStandard,
  theme: CanvasTheme,
  lang: AppLanguage
): { svgString: string; width: number; height: number } {
  // Compute bounding box of all components and notes in active sheet
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const c of activeSheet.components) {
    minX = Math.min(minX, c.x - 100);
    maxX = Math.max(maxX, c.x + 120);
    minY = Math.min(minY, c.y - 70);
    maxY = Math.max(maxY, c.y + 100);
  }
  for (const n of activeSheet.notes) {
    minX = Math.min(minX, n.x - 20);
    maxX = Math.max(maxX, n.x + 220);
    minY = Math.min(minY, n.y - 20);
    maxY = Math.max(maxY, n.y + 50);
  }

  if (!Number.isFinite(minX)) {
    minX = 0;
    maxX = 960;
    minY = 0;
    maxY = 640;
  }

  const pad = 60;
  const contentW = Math.max(880, maxX - minX + pad * 2);
  const contentH = Math.max(560, maxY - minY + pad * 2);
  const titleBlockH = 68;
  const totalW = Math.round(contentW);
  const totalH = Math.round(contentH + titleBlockH);

  // Clone inner world <g data-schematic-world="true"> and strip transient alignment guides / non-print overlays
  const worldGroup = svgEl.querySelector('g[data-schematic-world="true"]');
  const defsEl = svgEl.querySelector('defs');
  let worldMarkup = '';
  if (worldGroup) {
    const clonedWorld = worldGroup.cloneNode(true) as SVGGElement;
    clonedWorld
      .querySelectorAll('[data-alignment-guides="true"], .no-print')
      .forEach((node) => node.remove());
    worldMarkup = clonedWorld.innerHTML;
  }
  const defsMarkup = defsEl ? defsEl.innerHTML : '';

  const isLight = theme === 'light';
  const bg = isLight ? '#ffffff' : '#0a101b';
  const border = isLight ? '#0f172a' : '#334155';
  const ink = isLight ? '#0f172a' : '#f1f5f9';
  const muted = isLight ? '#475569' : '#94a3b8';
  const gridMinor = isLight ? '#e2e8f0' : '#131d2e';
  const gridMajor = isLight ? '#cbd5e1' : '#1b2942';

  const shiftX = Math.round(-minX + pad);
  const shiftY = Math.round(-minY + pad);
  const diagramTitle = getDiagramTypeLabel(activeSheet.diagramType, lang);
  const dateStr = new Date().toISOString().slice(0, 10);

  // Base64-encode full project JSON safely for round-trip SVG import
  const jsonPayload = JSON.stringify(doc);
  const encodedDoc = btoa(unescape(encodeURIComponent(jsonPayload)));

  const svgString = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}">
  <metadata data-eesim-project="${encodedDoc}"></metadata>
  <defs>
    ${defsMarkup}
    <pattern id="expGridMinor" width="20" height="20" patternUnits="userSpaceOnUse">
      <path d="M 20 0 L 0 0 0 20" fill="none" stroke="${gridMinor}" stroke-width="0.7" />
    </pattern>
    <pattern id="expGridMajor" width="100" height="100" patternUnits="userSpaceOnUse">
      <rect width="100" height="100" fill="url(#expGridMinor)" />
      <path d="M 100 0 L 0 0 0 100" fill="none" stroke="${gridMajor}" stroke-width="1" />
    </pattern>
  </defs>
  <rect x="0" y="0" width="${totalW}" height="${totalH}" fill="${bg}" />
  <rect x="12" y="12" width="${totalW - 24}" height="${totalH - 24}" fill="url(#expGridMajor)" stroke="${border}" stroke-width="1.6" />
  <g transform="translate(${shiftX}, ${shiftY})">
    ${worldMarkup}
  </g>
  <!-- Engineering CAD Title Block -->
  <g transform="translate(12, ${totalH - titleBlockH - 12})">
    <rect x="0" y="0" width="${totalW - 24}" height="${titleBlockH}" fill="${bg}" stroke="${border}" stroke-width="1.5" />
    <line x1="280" y1="0" x2="280" y2="${titleBlockH}" stroke="${border}" stroke-width="1" />
    <line x1="${totalW - 260}" y1="0" x2="${totalW - 260}" y2="${titleBlockH}" stroke="${border}" stroke-width="1" />
    <text x="16" y="26" fill="${ink}" font-size="14" font-weight="700" font-family="Cairo, sans-serif">ELAPPRO — Electrical Design &amp; Simulation</text>
    <text x="16" y="48" fill="${muted}" font-size="10.5" font-family="JetBrains Mono, monospace">Powered by Eng Mohammad · ${standard === 'IEC' ? 'IEC 60617 / 61082 / 81346' : 'ANSI / IEEE'}</text>
    <text x="296" y="26" fill="${ink}" font-size="13" font-weight="700" font-family="Cairo, sans-serif">${escapeXml(doc.name)} — ${escapeXml(activeSheet.name)}</text>
    <text x="296" y="48" fill="${muted}" font-size="11" font-family="Cairo, sans-serif">${escapeXml(diagramTitle)}</text>
    <text x="${totalW - 244}" y="26" fill="${ink}" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">STD: ${standard} | DATE: ${dateStr}</text>
    <text x="${totalW - 244}" y="48" fill="${muted}" font-size="11" font-family="JetBrains Mono, monospace">COMP: ${activeSheet.components.length} | WIRES: ${activeSheet.wires.length}</text>
  </g>
</svg>`;

  return { svgString, width: totalW, height: totalH };
}

function triggerBlobDownload(blob: Blob, filename: string) {
  void saveOrDownloadBlob(
    blob,
    filename,
    blob.type || 'application/octet-stream',
    false
  );
}

export function exportSchematicSvg(
  svgEl: SVGSVGElement,
  doc: CircuitDocument,
  activeSheet: SchematicSheet,
  standard: DrawingStandard,
  theme: CanvasTheme,
  lang: AppLanguage
) {
  const { svgString } = buildStandaloneSvgString(svgEl, doc, activeSheet, standard, theme, lang);
  const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const safeName = (doc.id || 'schematic').replace(/[^a-zA-Z0-9_-]/g, '_');
  triggerBlobDownload(blob, `${safeName}_${activeSheet.id}.svg`);
}

export function parseProjectFromSvgText(svgText: string): CircuitDocument | null {
  const match = svgText.match(/data-eesim-project="([^"]+)"/);
  if (!match || !match[1]) return null;
  try {
    const jsonStr = decodeURIComponent(escape(atob(match[1])));
    const parsed = JSON.parse(jsonStr) as CircuitDocument;
    if (Array.isArray(parsed.components) && Array.isArray(parsed.wires)) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

function renderSvgToCanvas(
  svgString: string,
  width: number,
  height: number,
  scale = 2,
  bgColor = '#ffffff'
): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        reject(new Error('Canvas context unavailable'));
        return;
      }
      ctx.fillStyle = bgColor;
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.scale(scale, scale);
      ctx.drawImage(img, 0, 0, width, height);
      URL.revokeObjectURL(url);
      resolve(canvas);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    img.src = url;
  });
}

export async function exportSchematicPng(
  svgEl: SVGSVGElement,
  doc: CircuitDocument,
  activeSheet: SchematicSheet,
  standard: DrawingStandard,
  theme: CanvasTheme,
  lang: AppLanguage
) {
  const { svgString, width, height } = buildStandaloneSvgString(
    svgEl,
    doc,
    activeSheet,
    standard,
    theme,
    lang
  );
  const canvas = await renderSvgToCanvas(
    svgString,
    width,
    height,
    2,
    theme === 'light' ? '#ffffff' : '#0a101b'
  );
  const blob = await new Promise<Blob | null>((res) => canvas.toBlob(res, 'image/png'));
  if (!blob) return;
  const safeName = (doc.id || 'schematic').replace(/[^a-zA-Z0-9_-]/g, '_');
  triggerBlobDownload(blob, `${safeName}_${activeSheet.id}.png`);
}

/**
 * Pure client-side PDF-1.4 generator embedding a high-DPI JPEG of the schematic
 * on Landscape A4 (842 x 595 pt). Zero window.open() or external CDN needed.
 */
function buildPdfFromJpegBytes(jpegBytes: Uint8Array, imgW: number, imgH: number): Blob {
  const pageW = 842; // A4 Landscape width in pt
  const pageH = 595; // A4 Landscape height in pt
  const margin = 24;
  const maxW = pageW - margin * 2;
  const maxH = pageH - margin * 2;
  const scale = Math.min(maxW / imgW, maxH / imgH);
  const drawW = (imgW * scale).toFixed(2);
  const drawH = (imgH * scale).toFixed(2);
  const drawX = ((pageW - imgW * scale) / 2).toFixed(2);
  const drawY = ((pageH - imgH * scale) / 2).toFixed(2);

  const enc = new TextEncoder();
  const chunks: BlobPart[] = [];
  const offsets: number[] = [0];
  let byteLen = 0;

  const pushStr = (s: string) => {
    const b = enc.encode(s);
    chunks.push(new Uint8Array(b));
    byteLen += b.length;
  };
  const pushBytes = (b: Uint8Array) => {
    chunks.push(new Uint8Array(b));
    byteLen += b.length;
  };

  pushStr('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');

  // Obj 1: Catalog
  offsets.push(byteLen);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Obj 2: Pages
  offsets.push(byteLen);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // Obj 3: Page
  offsets.push(byteLen);
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // Obj 4: JPEG Image XObject
  offsets.push(byteLen);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${imgW} /Height ${imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  // Obj 5: Content stream
  const contentStream = `q\n${drawW} 0 0 ${drawH} ${drawX} ${drawY} cm\n/Im0 Do\nQ\n`;
  offsets.push(byteLen);
  pushStr(`5 0 obj\n<< /Length ${contentStream.length} >>\nstream\n${contentStream}endstream\nendobj\n`);

  // xref
  const xrefPos = byteLen;
  pushStr(`xref\n0 6\n0000000000 65535 f \n`);
  for (let i = 1; i <= 5; i++) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

  return new Blob(chunks, { type: 'application/pdf' });
}

export async function exportSchematicPdf(
  svgEl: SVGSVGElement,
  doc: CircuitDocument,
  activeSheet: SchematicSheet,
  standard: DrawingStandard,
  theme: CanvasTheme,
  lang: AppLanguage
) {
  // Export crisp white CAD paper PDF by default if light, or current theme
  const { svgString, width, height } = buildStandaloneSvgString(
    svgEl,
    doc,
    activeSheet,
    standard,
    theme,
    lang
  );
  const canvas = await renderSvgToCanvas(
    svgString,
    width,
    height,
    2,
    theme === 'light' ? '#ffffff' : '#0a101b'
  );
  const dataUrl = canvas.toDataURL('image/jpeg', 0.94);
  const base64 = dataUrl.split(',')[1];
  const binStr = atob(base64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  const pdfBlob = buildPdfFromJpegBytes(bytes, canvas.width, canvas.height);
  const safeName = (doc.id || 'schematic').replace(/[^a-zA-Z0-9_-]/g, '_');
  triggerBlobDownload(pdfBlob, `${safeName}_${activeSheet.id}.pdf`);
}
