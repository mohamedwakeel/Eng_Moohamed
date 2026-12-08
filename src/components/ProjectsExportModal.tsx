import React, { useRef, useState } from 'react';
import {
  FileCode2,
  FileImage,
  FileJson,
  FileText,
  FolderOpen,
  Printer,
  Save,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AppLanguage, CircuitDocument } from '../sim/types';
import {
  deleteProjectFromStorage,
  loadSavedProjects,
  SavedRecord,
  saveProjectToStorage,
} from '../utils/exportSchematic';
import { getDiagramTypeLabel } from '../utils/i18n';

interface ProjectsExportModalProps {
  open: boolean;
  lang: AppLanguage;
  currentDoc: CircuitDocument;
  onClose: () => void;
  onOpenProject: (doc: CircuitDocument) => void;
  onExportPdf: () => void;
  onExportPng: () => void;
  onExportSvg: () => void;
  onExportJson: () => void;
  onImportFile: (file: File) => void;
  onPrint: () => void;
  onNotify: (title: string, detail: string) => void;
}

export const ProjectsExportModal: React.FC<ProjectsExportModalProps> = ({
  open,
  lang,
  currentDoc,
  onClose,
  onOpenProject,
  onExportPdf,
  onExportPng,
  onExportSvg,
  onExportJson,
  onImportFile,
  onPrint,
  onNotify,
}) => {
  const isEn = lang === 'en';
  const [tab, setTab] = useState<'export' | 'projects'>('export');
  const [projectName, setProjectName] = useState(currentDoc.name);
  const [projects, setProjects] = useState<SavedRecord[]>(() => loadSavedProjects());
  const importRef = useRef<HTMLInputElement | null>(null);

  if (!open) return null;

  const handleSaveProject = () => {
    const next = saveProjectToStorage(currentDoc, projectName || currentDoc.name);
    setProjects(next);
    onNotify(
      isEn ? 'Project Saved' : 'تم حفظ المشروع',
      isEn ? `Saved "${projectName || currentDoc.name}" locally.` : `تم حفظ المشروع "${projectName || currentDoc.name}" بنجاح.`
    );
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-3"
      dir={isEn ? 'ltr' : 'rtl'}
    >
      <div className="w-full max-w-2xl max-h-[86dvh] bg-[#0e1626] border border-slate-700/90 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-sm sm:text-base font-bold text-white">
              {isEn ? 'Projects & CAD Export' : 'المشاريع والتصدير والطباعة'}
            </h2>
            <p className="text-[11px] text-slate-400">
              ELAPPRO · Electrical Design &amp; Simulation · PDF · PNG · SVG · JSON
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-2 gap-1 p-2 bg-[#0a101d] border-b border-slate-800">
          {[
            { id: 'export' as const, label: isEn ? 'Export & Print' : 'التصدير والطباعة' },
            { id: 'projects' as const, label: isEn ? `Projects (${projects.length})` : `المشاريع (${projects.length})` },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                tab === t.id ? 'bg-sky-600 text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* TAB 1: EXPORT & PRINT */}
          {tab === 'export' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onExportPdf();
                    onClose();
                  }}
                  className="flex items-center gap-3 p-3.5 rounded-xl bg-[#121c2f] hover:bg-[#192843] border border-slate-700/80 text-start transition-colors cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-lg bg-red-500/15 border border-red-500/40 flex items-center justify-center shrink-0">
                    <FileText className="w-5 h-5 text-red-400" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">
                      {isEn ? 'Export PDF (A4 Landscape)' : 'تصدير ملف PDF هندسي (A4)'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {isEn ? 'High-DPI sheet with title block' : 'جاهز للطباعة مع جدول بيانات اللوحة'}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onExportPng();
                    onClose();
                  }}
                  className="flex items-center gap-3 p-3.5 rounded-xl bg-[#121c2f] hover:bg-[#192843] border border-slate-700/80 text-start transition-colors cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-lg bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center shrink-0">
                    <FileImage className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">
                      {isEn ? 'Export PNG Image (2x HD)' : 'تصدير صورة PNG عالية الدقة'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {isEn ? 'Crisp 2D schematic image' : 'صورة واضحة للمخطط والتقارير'}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onExportSvg();
                    onClose();
                  }}
                  className="flex items-center gap-3 p-3.5 rounded-xl bg-[#121c2f] hover:bg-[#192843] border border-slate-700/80 text-start transition-colors cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-lg bg-sky-500/15 border border-sky-500/40 flex items-center justify-center shrink-0">
                    <FileCode2 className="w-5 h-5 text-sky-400" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">
                      {isEn ? 'Export Vector SVG (Re-Importable)' : 'تصدير SVG متجهي (قابل للاستيراد)'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {isEn ? 'Infinite zoom CAD vector + project data' : 'رسم متجهي بدون فقدان دقة مع بيانات المشروع'}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onExportJson();
                    onClose();
                  }}
                  className="flex items-center gap-3 p-3.5 rounded-xl bg-[#121c2f] hover:bg-[#192843] border border-slate-700/80 text-start transition-colors cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-lg bg-amber-500/15 border border-amber-500/40 flex items-center justify-center shrink-0">
                    <FileJson className="w-5 h-5 text-amber-400" />
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white">
                      {isEn ? 'Export JSON Project File' : 'تصدير مشروع بصيغة JSON'}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {isEn ? 'All sheets, wires & settings' : 'يحفظ جميع الصفحات والأسلاك والإعدادات'}
                    </div>
                  </div>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => importRef.current?.click()}
                  className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>{isEn ? 'Import JSON or SVG Schematic' : 'استيراد مخطط (JSON أو SVG)'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    window.setTimeout(() => onPrint(), 120);
                  }}
                  className="flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-4 h-4 text-sky-400" />
                  <span>{isEn ? 'Print Active Sheet' : 'طباعة المخطط مباشرة'}</span>
                </button>

                <input
                  ref={importRef}
                  type="file"
                  accept=".json,.svg,application/json,image/svg+xml"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) {
                      onImportFile(f);
                      onClose();
                    }
                    e.target.value = '';
                  }}
                />
              </div>
            </>
          )}

          {/* TAB 2: SAVED PROJECTS */}
          {tab === 'projects' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  placeholder={isEn ? 'Project name...' : 'اسم المشروع...'}
                  className="flex-1 bg-[#090f1b] border border-slate-700 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-sky-500"
                />
                <button
                  type="button"
                  onClick={handleSaveProject}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Save Now' : 'حفظ المشروع'}</span>
                </button>
              </div>

              {projects.length === 0 ? (
                <div className="text-center py-8 text-xs text-slate-400">
                  {isEn ? 'No saved projects yet.' : 'لا توجد مشاريع محفوظة بعد. احفظ مشروعك الحالي أعلاه.'}
                </div>
              ) : (
                <div className="space-y-2">
                  {projects.map((p) => (
                    <div
                      key={p.id}
                      className="p-3 rounded-xl bg-[#111b2e] border border-slate-800 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-white truncate">{p.name}</div>
                        <div className="text-[10.5px] text-slate-400 font-mono-num mt-0.5">
                          {getDiagramTypeLabel(p.diagramType, lang)} · {p.sheetCount} {isEn ? 'sheet(s)' : 'صفحة'} · {p.savedAt}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => {
                            onOpenProject(p.doc);
                            onClose();
                          }}
                          className="px-3 py-1.5 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Open' : 'فتح'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setProjects(deleteProjectFromStorage(p.id))}
                          className="p-1.5 rounded-lg bg-red-950/60 hover:bg-red-900/70 text-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
