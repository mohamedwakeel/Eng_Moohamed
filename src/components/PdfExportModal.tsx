import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FileSpreadsheet,
  FileText,
  Loader2,
  Printer,
  X,
} from 'lucide-react';
import {
  AppLanguage,
  CanvasTheme,
  CircuitDocument,
  DrawingStandard,
  PaperOrientation,
  PaperSize,
  PdfExportSettings,
  SchematicSheet,
} from '../sim/types';
import { exportSvgPagesToPdf, printSvgPagesToAndroid } from '../utils/cadPdfExport';
import { isNativeAndroidApp } from '../utils/androidBridge';
import {
  getPaperDimensionsMm,
  SchematicSheetVectorView,
} from './SchematicSheetVectorView';

interface PdfExportModalProps {
  open: boolean;
  lang: AppLanguage;
  doc: CircuitDocument;
  activeSheet: SchematicSheet;
  standard: DrawingStandard;
  canvasTheme: CanvasTheme;
  showTerminals: boolean;
  onClose: () => void;
  onOpenProjectInfo: () => void;
  onNotify: (title: string, detail: string) => void;
}

const PAPER_SIZES: PaperSize[] = ['A4', 'A3', 'A2', 'A1', 'A0'];

export const PdfExportModal: React.FC<PdfExportModalProps> = ({
  open,
  lang,
  doc,
  activeSheet,
  standard,
  canvasTheme,
  showTerminals,
  onClose,
  onOpenProjectInfo,
  onNotify,
}) => {
  const isEn = lang === 'en';
  const allSheets = useMemo(
    () => (doc.sheets && doc.sheets.length > 0 ? doc.sheets : [activeSheet]),
    [doc.sheets, activeSheet]
  );

  const [settings, setSettings] = useState<PdfExportSettings>({
    paperSize: 'A4',
    orientation: 'landscape',
    marginMm: 10,
    fitToPage: true,
    scope: 'all',
    showTitleBlock: doc.showTitleBlock !== false,
    showFrame: true,
    showGrid: false,
    paperTheme: 'light',
  });

  const [previewIdx, setPreviewIdx] = useState(0);
  const [exporting, setExporting] = useState(false);
  const [printActive, setPrintActive] = useState(false);
  const exportPagesHostRef = useRef<HTMLDivElement | null>(null);

  const targetSheets = useMemo(() => {
    if (settings.scope === 'current') {
      const idx = Math.max(0, allSheets.findIndex((s) => s.id === activeSheet.id));
      return [{ sheet: activeSheet, pageNum: idx + 1 }];
    }
    return allSheets.map((s, i) => ({ sheet: s, pageNum: i + 1 }));
  }, [settings.scope, allSheets, activeSheet]);

  if (!open) return null;

  const safePreviewIdx = Math.min(previewIdx, Math.max(0, targetSheets.length - 1));
  const currentPreviewItem = targetSheets[safePreviewIdx] ?? targetSheets[0];
  const { wMm, hMm } = getPaperDimensionsMm(settings.paperSize, settings.orientation);

  const effectiveBg =
    settings.paperTheme === 'light'
      ? '#ffffff'
      : canvasTheme === 'light'
        ? '#ffffff'
        : '#0a101b';

  const handleExportPdf = async () => {
    const host = exportPagesHostRef.current;
    if (!host || exporting) return;
    setExporting(true);
    try {
      const svgs = Array.from(host.querySelectorAll('svg')) as SVGSVGElement[];
      await exportSvgPagesToPdf(
        svgs,
        settings.paperSize,
        settings.orientation,
        effectiveBg,
        doc.name || 'ELAPPRO_Schematic'
      );
      onNotify(
        isEn ? 'PDF Exported Successfully' : 'تم تصدير ملف PDF بنجاح',
        isEn
          ? `Exported ${svgs.length} page(s) (${settings.paperSize} ${settings.orientation}) for "${doc.name}".`
          : `تم تصدير ${svgs.length} صفحة بحجم ${settings.paperSize} (${settings.orientation === 'landscape' ? 'أفقي' : 'عمودي'}) لمشروع "${doc.name}".`
      );
    } catch {
      onNotify(
        isEn ? 'PDF Export Error' : 'تعذر تصدير PDF',
        isEn
          ? 'Please try again or use Vector Print.'
          : 'حدث خطأ أثناء التصدير. يمكنك إعادة المحاولة أو استخدام زر الطباعة.'
      );
    } finally {
      setExporting(false);
    }
  };

  const handleVectorPrint = () => {
    if (isNativeAndroidApp()) {
      const host = exportPagesHostRef.current;
      if (!host || exporting) return;
      setExporting(true);
      const svgs = Array.from(host.querySelectorAll('svg')) as SVGSVGElement[];
      void printSvgPagesToAndroid(
        svgs,
        settings.paperSize,
        settings.orientation,
        effectiveBg,
        doc.name || 'ELAPPRO Schematic'
      ).finally(() => setExporting(false));
      return;
    }
    const styleId = 'cad-dynamic-print-page';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = `@media print { @page { size: ${settings.paperSize} ${settings.orientation}; margin: 0; } }`;
    setPrintActive(true);
    window.setTimeout(() => {
      window.print();
      window.setTimeout(() => setPrintActive(false), 400);
    }, 120);
  };

  return (
    <>
      <div
        className="no-print fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
        dir={isEn ? 'ltr' : 'rtl'}
      >
        <div className="w-full max-w-6xl h-[92dvh] bg-[#0e1524] border border-slate-700/90 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          {/* Header */}
          <div className="px-4 py-3 bg-[#121a2b] border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-lg bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
                <FileText className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-extrabold text-white truncate">
                  {isEn
                    ? 'CAD Print Preview & PDF Export Studio'
                    : 'معاينة الطباعة وتصدير PDF الهندسي'}
                </h2>
                <p className="text-[11px] text-slate-400 truncate">
                  {doc.name} · {settings.paperSize} ({wMm}×{hMm} mm) · {targetSheets.length}{' '}
                  {isEn ? 'page(s)' : 'صفحة'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={onOpenProjectInfo}
                className="h-9 px-3 rounded-lg bg-[#1a2436] hover:bg-[#23314a] border border-slate-700 text-sky-300 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">
                  {isEn ? 'Edit Project Info' : 'تحرير جدول المعلومات'}
                </span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="h-9 w-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Body: Settings Sidebar + Live Sheet Preview */}
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
            {/* Settings Panel */}
            <aside className="w-full lg:w-80 shrink-0 bg-[#101827] border-b lg:border-b-0 lg:border-e border-slate-800 p-3.5 overflow-y-auto max-h-[38dvh] lg:max-h-none space-y-4">
              {/* Paper Size A4 - A0 */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-300 block">
                  {isEn ? 'Paper Size (ISO 216)' : 'حجم الورق (ISO)'}
                </label>
                <div className="grid grid-cols-5 gap-1">
                  {PAPER_SIZES.map((sz) => (
                    <button
                      key={sz}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, paperSize: sz }))}
                      className={`py-1.5 rounded-lg text-xs font-mono-num font-bold transition-colors cursor-pointer ${
                        settings.paperSize === sz
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#172133] text-slate-300 hover:bg-[#202d45]'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
                <div className="text-[10.5px] font-mono-num text-slate-500">
                  {wMm} × {hMm} mm
                </div>
              </div>

              {/* Orientation */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-300 block">
                  {isEn ? 'Orientation' : 'اتجاه الورقة'}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: 'landscape' as PaperOrientation, ar: 'أفقي (Landscape)', en: 'Landscape' },
                      { id: 'portrait' as PaperOrientation, ar: 'عمودي (Portrait)', en: 'Portrait' },
                    ]
                  ).map((o) => (
                    <button
                      key={o.id}
                      type="button"
                      onClick={() => setSettings((s) => ({ ...s, orientation: o.id }))}
                      className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        settings.orientation === o.id
                          ? 'bg-emerald-600 text-white'
                          : 'bg-[#172133] text-slate-300 hover:bg-[#202d45]'
                      }`}
                    >
                      {isEn ? o.en : o.ar}
                    </button>
                  ))}
                </div>
              </div>

              {/* Scope: All Pages vs Current Page */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-bold text-slate-300 block">
                  {isEn ? 'Pages to Export' : 'نطاق الصفحات'}
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      setSettings((s) => ({ ...s, scope: 'all' }));
                      setPreviewIdx(0);
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      settings.scope === 'all'
                        ? 'bg-sky-600 text-white'
                        : 'bg-[#172133] text-slate-300 hover:bg-[#202d45]'
                    }`}
                  >
                    {isEn
                      ? `All Sheets (${allSheets.length})`
                      : `كل الصفحات (${allSheets.length})`}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setSettings((s) => ({ ...s, scope: 'current' }));
                      setPreviewIdx(0);
                    }}
                    className={`py-2 px-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                      settings.scope === 'current'
                        ? 'bg-sky-600 text-white'
                        : 'bg-[#172133] text-slate-300 hover:bg-[#202d45]'
                    }`}
                  >
                    {isEn ? 'Current Sheet' : 'الصفحة الحالية فقط'}
                  </button>
                </div>
              </div>

              {/* Margins Slider */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-bold text-slate-300">
                    {isEn ? 'Page Margins' : 'هوامش الورقة'}
                  </span>
                  <span className="font-mono-num text-emerald-400 font-bold">
                    {settings.marginMm} mm
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={25}
                  step={1}
                  value={settings.marginMm}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, marginMm: Number(e.target.value) }))
                  }
                  className="w-full accent-emerald-500 cursor-pointer"
                />
              </div>

              {/* Toggle Switches */}
              <div className="space-y-2.5 pt-2 border-t border-slate-800 text-xs text-slate-200">
                <label className="flex items-center justify-between cursor-pointer">
                  <span>{isEn ? 'Fit Schematic to Page' : 'ملاءمة المخطط للورقة (Fit to Page)'}</span>
                  <input
                    type="checkbox"
                    checked={settings.fitToPage}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, fitToPage: e.target.checked }))
                    }
                    className="accent-emerald-500 w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <span>{isEn ? 'Show Drawing Title Block' : 'إظهار جدول المعلومات أسفل الصفحة'}</span>
                  <input
                    type="checkbox"
                    checked={settings.showTitleBlock}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, showTitleBlock: e.target.checked }))
                    }
                    className="accent-emerald-500 w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <span>{isEn ? 'Show Drawing Sheet Frame' : 'إظهار إطار الصفحة وترقيم المناطق'}</span>
                  <input
                    type="checkbox"
                    checked={settings.showFrame}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, showFrame: e.target.checked }))
                    }
                    className="accent-emerald-500 w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <span>{isEn ? 'Show Engineering Grid' : 'إظهار الشبكة (Grid)'}</span>
                  <input
                    type="checkbox"
                    checked={settings.showGrid}
                    onChange={(e) =>
                      setSettings((s) => ({ ...s, showGrid: e.target.checked }))
                    }
                    className="accent-emerald-500 w-4 h-4"
                  />
                </label>

                <label className="flex items-center justify-between cursor-pointer">
                  <span>{isEn ? 'White Print Paper' : 'خلفية ورقية بيضاء للطباعة'}</span>
                  <input
                    type="checkbox"
                    checked={settings.paperTheme === 'light'}
                    onChange={(e) =>
                      setSettings((s) => ({
                        ...s,
                        paperTheme: e.target.checked ? 'light' : 'current',
                      }))
                    }
                    className="accent-emerald-500 w-4 h-4"
                  />
                </label>
              </div>
            </aside>

            {/* Live Visual Page Preview Area */}
            <div className="flex-1 min-w-0 bg-[#1a2232] flex flex-col overflow-hidden">
              {/* Preview Page Switcher Bar */}
              <div className="h-10 px-3 bg-[#131b2a] border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
                <span className="text-[11px] font-bold text-slate-300 truncate">
                  {isEn ? 'Live Preview:' : 'معاينة مباشرة:'}{' '}
                  <span className="text-emerald-400">
                    {currentPreviewItem?.sheet.name}
                  </span>
                </span>

                {targetSheets.length > 1 && (
                  <div className="flex items-center gap-1.5 shrink-0" dir="ltr">
                    <button
                      type="button"
                      disabled={safePreviewIdx === 0}
                      onClick={() => setPreviewIdx((i) => Math.max(0, i - 1))}
                      className="h-7 w-7 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span className="text-xs font-mono-num font-bold text-slate-200 px-1.5">
                      {safePreviewIdx + 1} / {targetSheets.length}
                    </span>
                    <button
                      type="button"
                      disabled={safePreviewIdx >= targetSheets.length - 1}
                      onClick={() =>
                        setPreviewIdx((i) => Math.min(targetSheets.length - 1, i + 1))
                      }
                      className="h-7 w-7 rounded-md bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>

              {/* Centered Sheet Paper Mockup */}
              <div className="flex-1 overflow-auto p-3 sm:p-5 flex items-center justify-center">
                {currentPreviewItem && (
                  <div
                    className="shadow-2xl border border-slate-600/80 bg-white max-w-full max-h-full overflow-hidden"
                    style={{
                      aspectRatio: `${wMm} / ${hMm}`,
                      width:
                        settings.orientation === 'landscape'
                          ? 'min(100%, 820px)'
                          : 'min(100%, 520px)',
                    }}
                  >
                    <SchematicSheetVectorView
                      doc={doc}
                      sheet={currentPreviewItem.sheet}
                      sheetIndex={currentPreviewItem.pageNum}
                      sheetCount={allSheets.length}
                      settings={settings}
                      standard={standard}
                      canvasTheme={canvasTheme}
                      lang={lang}
                      showTerminals={showTerminals}
                      className="w-full h-full"
                    />
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer Action Buttons: Export PDF + Vector Print */}
          <div className="px-4 py-3 bg-[#121a2b] border-t border-slate-800 flex flex-wrap items-center justify-between gap-2 shrink-0">
            <span className="text-[11px] text-slate-400 hidden sm:inline">
              {isEn
                ? 'Supports full Arabic & English typography with EPLAN-style Drawing Title Block.'
                : 'يدعم الخطوط العربية والإنجليزية بشكل كامل مع جدول معلومات المشروع أسفل كل صفحة.'}
            </span>
            <div className="flex items-center gap-2 ms-auto">
              <button
                type="button"
                onClick={handleVectorPrint}
                className="h-10 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-xs font-bold flex items-center gap-2 cursor-pointer"
              >
                <Printer className="w-4 h-4 text-sky-400" />
                <span>{isEn ? 'Print (Vector)' : 'طباعة (Vector)'}</span>
              </button>

              <button
                type="button"
                disabled={exporting}
                onClick={handleExportPdf}
                className="h-10 px-5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-60 text-white text-xs font-extrabold flex items-center gap-2 shadow-lg cursor-pointer"
              >
                {exporting ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Download className="w-4 h-4" />
                )}
                <span>
                  {exporting
                    ? isEn
                      ? 'Building PDF...'
                      : 'جاري إنشاء PDF...'
                    : isEn
                      ? `Export PDF (${targetSheets.length} ${targetSheets.length === 1 ? 'Page' : 'Pages'})`
                      : `تصدير PDF (${targetSheets.length} صفحة)`}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Offscreen Multi-Page Vector Host (Used by Export PDF & @media print Vector Printing) */}
      <div
        ref={exportPagesHostRef}
        className={
          printActive
            ? 'cad-print-pages'
            : 'fixed -left-[99999px] top-0 pointer-events-none opacity-0'
        }
        aria-hidden={!printActive}
      >
        {targetSheets.map(({ sheet, pageNum }) => (
          <div key={sheet.id} className="cad-print-page">
            <SchematicSheetVectorView
              doc={doc}
              sheet={sheet}
              sheetIndex={pageNum}
              sheetCount={allSheets.length}
              settings={settings}
              standard={standard}
              canvasTheme={canvasTheme}
              lang={lang}
              showTerminals={showTerminals}
              className="w-full h-full"
            />
          </div>
        ))}
      </div>
    </>
  );
};
