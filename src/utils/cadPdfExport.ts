import { getPaperDimensionsMm } from '../components/SchematicSheetVectorView';
import { PaperOrientation, PaperSize } from '../sim/types';
import { saveOrDownloadBlob } from './androidBridge';

// Exact conversion: 1 inch = 25.4 mm = 72 PostScript points
const MM_TO_PT = 72 / 25.4;

let cachedEmbeddedFontCss: string | null = null;

/**
 * Fetches and caches loaded Arabic/Mono @font-face rules as inline base64 data URLs
 * so standalone SVG -> Canvas / PDF rendering shapes Arabic text with zero missing glyphs.
 */
async function getEmbeddedFontCss(): Promise<string> {
  if (cachedEmbeddedFontCss !== null) return cachedEmbeddedFontCss;

  const cssBlocks: string[] = [];
  try {
    const sheets = Array.from(document.styleSheets);
    for (const sheet of sheets) {
      let rules: CSSRuleList | null = null;
      try {
        rules = sheet.cssRules;
      } catch {
        continue;
      }
      if (!rules) continue;
      for (const rule of Array.from(rules)) {
        if (rule instanceof CSSFontFaceRule) {
          const fam = rule.style.getPropertyValue('font-family').toLowerCase();
          if (!fam.includes('cairo') && !fam.includes('jetbrains')) continue;
          const src = rule.style.getPropertyValue('src');
          const urlMatch = src.match(/url\(["']?(https?:\/\/[^"')]+)["']?\)/);
          if (!urlMatch?.[1]) continue;
          try {
            const resp = await fetch(urlMatch[1]);
            if (!resp.ok) continue;
            const buf = await resp.arrayBuffer();
            const bytes = new Uint8Array(buf);
            let bin = '';
            const chunk = 0x8000;
            for (let i = 0; i < bytes.length; i += chunk) {
              bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
            }
            const b64 = btoa(bin);
            const mime = urlMatch[1].includes('.woff2')
              ? 'font/woff2'
              : urlMatch[1].includes('.woff')
                ? 'font/woff'
                : 'font/ttf';
            const weight = rule.style.getPropertyValue('font-weight') || '400';
            const style = rule.style.getPropertyValue('font-style') || 'normal';
            const unicodeRange = rule.style.getPropertyValue('unicode-range');
            cssBlocks.push(
              `@font-face { font-family: ${rule.style.getPropertyValue('font-family')}; font-style: ${style}; font-weight: ${weight}; ${unicodeRange ? `unicode-range: ${unicodeRange};` : ''} src: url(data:${mime};base64,${b64}) format('woff2'); }`
            );
          } catch {
            // Skip unreachable remote font subset; fallback system Arabic font still renders cleanly
          }
        }
      }
    }
  } catch {
    // Ignore stylesheet inspection issues
  }

  cachedEmbeddedFontCss = cssBlocks.join('\n');
  return cachedEmbeddedFontCss;
}

function serializeSvgElementWithFonts(svgEl: SVGSVGElement, fontCss: string): {
  svgText: string;
  width: number;
  height: number;
} {
  const clone = svgEl.cloneNode(true) as SVGSVGElement;
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const vb = clone.getAttribute('viewBox')?.split(/\s+/).map(Number);
  const width = vb && vb.length === 4 ? vb[2] : Number(clone.getAttribute('width')) || 1400;
  const height = vb && vb.length === 4 ? vb[3] : Number(clone.getAttribute('height')) || 990;
  clone.setAttribute('width', String(width));
  clone.setAttribute('height', String(height));

  if (fontCss) {
    const styleEl = document.createElementNS('http://www.w3.org/2000/svg', 'style');
    styleEl.textContent = fontCss;
    let defs = clone.querySelector('defs');
    if (!defs) {
      defs = document.createElementNS('http://www.w3.org/2000/svg', 'defs');
      clone.insertBefore(defs, clone.firstChild);
    }
    defs.insertBefore(styleEl, defs.firstChild);
  }

  const serializer = new XMLSerializer();
  const svgText = `<?xml version="1.0" encoding="UTF-8"?>\n${serializer.serializeToString(clone)}`;
  return { svgText, width, height };
}

async function rasterizeSvgToJpegBytes(
  svgEl: SVGSVGElement,
  fontCss: string,
  bgColor: string
): Promise<{ jpegBytes: Uint8Array; imgW: number; imgH: number }> {
  const { svgText, width, height } = serializeSvgElementWithFonts(svgEl, fontCss);

  // High-DPI resolution capped cleanly for mobile & desktop stability across A4..A0
  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;
  const maxLongEdge = isMobile ? 2200 : 3000;
  const scale = Math.min(2.4, maxLongEdge / Math.max(width, height));
  const outW = Math.max(600, Math.round(width * scale));
  const outH = Math.max(400, Math.round(height * scale));

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    const blob = new Blob([svgText], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = (err) => {
      URL.revokeObjectURL(url);
      reject(err);
    };
    image.src = url;
  });

  const canvas = document.createElement('canvas');
  canvas.width = outW;
  canvas.height = outH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, outW, outH);
  ctx.drawImage(img, 0, 0, outW, outH);

  const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
  const base64 = dataUrl.split(',')[1];
  const binStr = atob(base64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }

  return { jpegBytes: bytes, imgW: outW, imgH: outH };
}

interface PdfPageImage {
  jpegBytes: Uint8Array;
  imgW: number;
  imgH: number;
  pageWpt: number;
  pageHpt: number;
}

/**
 * Pure client-side Multi-Page PDF-1.4 Writer supporting all ISO paper sizes (A4..A0)
 * in Portrait or Landscape without external server or window.open dependencies.
 */
function buildMultiPagePdfBlob(pages: PdfPageImage[]): Blob {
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

  // Object numbering:
  // 1 = Catalog
  // 2 = Pages
  // For each page i (0..N-1):
  //   pageObj = 3 + i * 3
  //   imgObj  = 4 + i * 3
  //   cntObj  = 5 + i * 3
  const pageIds = pages.map((_, i) => 3 + i * 3);

  // Obj 1: Catalog
  offsets.push(byteLen);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Obj 2: Pages
  offsets.push(byteLen);
  pushStr(
    `2 0 obj\n<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>\nendobj\n`
  );

  // Page Objects
  for (let i = 0; i < pages.length; i++) {
    const p = pages[i];
    const pageObj = 3 + i * 3;
    const imgObj = 4 + i * 3;
    const cntObj = 5 + i * 3;
    const wPt = p.pageWpt.toFixed(2);
    const hPt = p.pageHpt.toFixed(2);

    // Page dictionary
    offsets.push(byteLen);
    pushStr(
      `${pageObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] /Resources << /XObject << /Im${i} ${imgObj} 0 R >> >> /Contents ${cntObj} 0 R >>\nendobj\n`
    );

    // Image XObject
    offsets.push(byteLen);
    pushStr(
      `${imgObj} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.imgW} /Height ${p.imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpegBytes.length} >>\nstream\n`
    );
    pushBytes(p.jpegBytes);
    pushStr('\nendstream\nendobj\n');

    // Content Stream (full-bleed to exact ISO page; margins are already rendered cleanly inside the SVG!)
    const stream = `q\n${wPt} 0 0 ${hPt} 0 0 cm\n/Im${i} Do\nQ\n`;
    offsets.push(byteLen);
    pushStr(
      `${cntObj} 0 obj\n<< /Length ${stream.length} >>\nstream\n${stream}endstream\nendobj\n`
    );
  }

  const totalObjs = 2 + pages.length * 3 + 1;
  const xrefPos = byteLen;
  pushStr(`xref\n0 ${totalObjs}\n0000000000 65535 f \n`);
  for (let id = 1; id < totalObjs; id++) {
    pushStr(`${String(offsets[id]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(
    `trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`
  );

  return new Blob(chunks, { type: 'application/pdf' });
}

export async function buildPdfBlobForSvgPages(
  svgElements: SVGSVGElement[],
  paperSize: PaperSize,
  orientation: PaperOrientation,
  bgColor: string
): Promise<Blob | null> {
  if (svgElements.length === 0) return null;

  const { wMm, hMm } = getPaperDimensionsMm(paperSize, orientation);
  const pageWpt = wMm * MM_TO_PT;
  const pageHpt = hMm * MM_TO_PT;

  const fontCss = await getEmbeddedFontCss();
  const renderedPages: PdfPageImage[] = [];

  for (const svgEl of svgElements) {
    const { jpegBytes, imgW, imgH } = await rasterizeSvgToJpegBytes(
      svgEl,
      fontCss,
      bgColor
    );
    renderedPages.push({
      jpegBytes,
      imgW,
      imgH,
      pageWpt,
      pageHpt,
    });
  }

  return buildMultiPagePdfBlob(renderedPages);
}

export async function exportSvgPagesToPdf(
  svgElements: SVGSVGElement[],
  paperSize: PaperSize,
  orientation: PaperOrientation,
  bgColor: string,
  filenameBase: string
): Promise<void> {
  const pdfBlob = await buildPdfBlobForSvgPages(
    svgElements,
    paperSize,
    orientation,
    bgColor
  );
  if (!pdfBlob) return;

  const safeName =
    filenameBase
      .trim()
      .replace(/[\\/:*?"<>|]+/g, '_')
      .slice(0, 60) || 'ELAPPRO_Schematic';
  await saveOrDownloadBlob(
    pdfBlob,
    `${safeName}_${paperSize}_${orientation}.pdf`,
    'application/pdf',
    false
  );
}

export async function printSvgPagesToAndroid(
  svgElements: SVGSVGElement[],
  paperSize: PaperSize,
  orientation: PaperOrientation,
  bgColor: string,
  jobName: string
): Promise<boolean> {
  const bridge = typeof window !== 'undefined' ? window.EngMohammadAndroid : undefined;
  if (!bridge || typeof bridge.printPdfBase64 !== 'function') return false;
  const pdfBlob = await buildPdfBlobForSvgPages(
    svgElements,
    paperSize,
    orientation,
    bgColor
  );
  if (!pdfBlob) return false;
  const buf = await pdfBlob.arrayBuffer();
  const bytes = new Uint8Array(buf);
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return bridge.printPdfBase64(btoa(binary), jobName || 'ELAPPRO Schematic');
}
