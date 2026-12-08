import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  FilePlus2,
  FolderOpen,
  Layers,
  Pencil,
  PlayCircle,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { AppLanguage } from '../sim/types';
import { getDiagramTypeLabel } from '../utils/i18n';
import { StoredProjectRecord } from '../utils/projectDb';
import { ElapproBrandLockup } from './ElapproLogo';

interface ProjectManagerModalProps {
  open: boolean;
  isStartupMode?: boolean;
  lang: AppLanguage;
  projects: StoredProjectRecord[];
  activeProjectId: string;
  onClose: () => void;
  onContinueLastProject: () => void;
  onCreateNewProject: () => void;
  onOpenProject: (record: StoredProjectRecord) => void;
  onRenameProject: (id: string, newName: string) => void;
  onDuplicateProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onImportFile: (file: File) => void;
}

function formatDateTime(iso: string, lang: AppLanguage): string {
  try {
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleString(lang === 'en' ? 'en-GB' : 'ar-EG', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  } catch {
    return iso;
  }
}

export const ProjectManagerModal: React.FC<ProjectManagerModalProps> = ({
  open,
  isStartupMode = false,
  lang,
  projects,
  activeProjectId,
  onClose,
  onContinueLastProject,
  onCreateNewProject,
  onOpenProject,
  onRenameProject,
  onDuplicateProject,
  onDeleteProject,
  onImportFile,
}) => {
  const isEn = lang === 'en';
  const [query, setQuery] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState('');
  const [confirmDelete, setConfirmDelete] = useState<StoredProjectRecord | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return projects;
    return projects.filter((p) => {
      const tb = p.doc.titleBlock;
      const hay = `${p.name} ${p.description} ${tb?.company ?? ''} ${tb?.engineerName ?? ''} ${tb?.drawingNumber ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [projects, query]);

  if (!open) return null;

  const activeRecord = projects.find((p) => p.id === activeProjectId) ?? projects[0] ?? null;

  const startRename = (p: StoredProjectRecord) => {
    setRenamingId(p.id);
    setRenameText(p.name);
  };

  const commitRename = () => {
    if (renamingId && renameText.trim()) {
      onRenameProject(renamingId, renameText.trim());
    }
    setRenamingId(null);
    setRenameText('');
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      dir={isEn ? 'ltr' : 'rtl'}
    >
      <div className="w-full max-w-5xl max-h-[92dvh] bg-[#0d131f] border border-slate-700/90 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Top Banner */}
        <div className="px-4 sm:px-6 py-4 bg-[#121927] border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <ElapproBrandLockup iconSize={38} showSubtitle showPoweredBy />
            <p className="text-[11px] text-slate-400 mt-1.5">
              {isEn
                ? 'Electrical Projects Manager · Offline Auto-Save'
                : 'إدارة المشاريع الكهربائية · حفظ تلقائي دائم أوفلاين'}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-9 px-3 rounded-lg bg-[#1a2436] hover:bg-[#233049] border border-slate-700 text-slate-200 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-sky-400" />
              <span className="hidden sm:inline">
                {isEn ? 'Import JSON/SVG' : 'استيراد ملف'}
              </span>
            </button>
            <input
              ref={fileInputRef}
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

            <button
              type="button"
              onClick={onCreateNewProject}
              className="h-9 px-3.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow cursor-pointer"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>{isEn ? 'New Project' : 'مشروع جديد'}</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="h-9 w-9 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center cursor-pointer"
              title={isEn ? 'Close & Return to Canvas' : 'إغلاق والعودة لمساحة الرسم'}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Continue Last Project Quick Banner + Search Bar */}
        <div className="px-4 sm:px-6 py-3 bg-[#101724] border-b border-slate-800/80 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
          {activeRecord && (
            <button
              type="button"
              onClick={onContinueLastProject}
              className="flex items-center justify-between gap-3 px-3.5 py-2 rounded-xl bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/45 text-start transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <PlayCircle className="w-5 h-5 text-sky-400 shrink-0" />
                <div className="min-w-0">
                  <div className="text-[10.5px] font-bold text-sky-300">
                    {isStartupMode
                      ? isEn
                        ? 'Continue Last Project'
                        : 'متابعة العمل من آخر مشروع'
                      : isEn
                        ? 'Return to Active Project'
                        : 'العودة للمشروع المفتوح حالياً'}
                  </div>
                  <div className="text-xs font-extrabold text-white truncate max-w-[240px] sm:max-w-[300px]">
                    {activeRecord.name}
                  </div>
                </div>
              </div>
              <span className="text-[10.5px] font-mono-num text-sky-200 bg-sky-950/70 px-2 py-0.5 rounded-md shrink-0">
                {activeRecord.sheetCount} {isEn ? 'sh' : 'ص'}
              </span>
            </button>
          )}

          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search
              className={`w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 pointer-events-none ${
                isEn ? 'left-3' : 'right-3'
              }`}
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                isEn
                  ? 'Search projects by name, engineer, or drawing no...'
                  : 'ابحث عن مشروع بالاسم أو المهندس أو رقم المخطط...'
              }
              className={`w-full h-10 bg-[#090e18] border border-slate-700/90 focus:border-emerald-500 rounded-xl text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none ${
                isEn ? 'pl-9 pr-8' : 'pr-9 pl-8'
              }`}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className={`absolute top-1/2 -translate-y-1/2 text-slate-400 hover:text-white cursor-pointer ${
                  isEn ? 'right-2.5' : 'left-2.5'
                }`}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Main Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Recent Projects Header */}
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs sm:text-sm font-bold text-slate-200 flex items-center gap-2">
              <Clock className="w-4 h-4 text-emerald-400" />
              <span>
                {isEn
                  ? `Recent Projects (${filtered.length})`
                  : `المشاريع المحفوظة والأخيرة (${filtered.length})`}
              </span>
            </h2>
          </div>

          {/* Projects Grid */}
          {filtered.length === 0 ? (
            <div className="py-12 text-center space-y-3 bg-[#101725] rounded-2xl border border-dashed border-slate-700">
              <FolderOpen className="w-9 h-9 text-slate-500 mx-auto" />
              <div className="text-sm font-bold text-slate-300">
                {query
                  ? isEn
                    ? 'No matching projects found'
                    : 'لا توجد مشاريع مطابقة للبحث'
                  : isEn
                    ? 'No saved projects yet'
                    : 'لا توجد مشاريع محفوظة بعد'}
              </div>
              <button
                type="button"
                onClick={onCreateNewProject}
                className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <FilePlus2 className="w-4 h-4" />
                <span>{isEn ? 'Create First Project' : 'إنشاء مشروعك الأول'}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {filtered.map((proj) => {
                const isCurrent = proj.id === activeProjectId;
                const isRenaming = renamingId === proj.id;
                const thumbSrc = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
                  proj.thumbnailSvg || ''
                )}`;

                return (
                  <div
                    key={proj.id}
                    className={`rounded-xl bg-[#121a2a] border overflow-hidden flex flex-col transition-all ${
                      isCurrent
                        ? 'border-emerald-500/80 ring-1 ring-emerald-500/30'
                        : 'border-slate-800 hover:border-slate-600'
                    }`}
                  >
                    {/* Live Vector Thumbnail */}
                    <button
                      type="button"
                      onClick={() => onOpenProject(proj)}
                      className="relative h-32 w-full bg-white border-b border-slate-800 overflow-hidden group cursor-pointer block"
                    >
                      <img
                        src={thumbSrc}
                        alt={proj.name}
                        className="w-full h-full object-contain p-1.5 transition-transform duration-200 group-hover:scale-[1.03]"
                      />
                      {isCurrent && (
                        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-md bg-emerald-600 text-white text-[10px] font-bold shadow">
                          {isEn ? 'Active' : 'مفتوح حالياً'}
                        </span>
                      )}
                      <span className="absolute bottom-1.5 right-1.5 px-1.5 py-0.5 rounded bg-slate-900/85 text-slate-100 text-[10px] font-mono-num font-bold flex items-center gap-1">
                        <Layers className="w-3 h-3 text-sky-400" />
                        {proj.sheetCount}
                      </span>
                    </button>

                    {/* Project Info & Inline Rename */}
                    <div className="p-3 flex-1 flex flex-col justify-between gap-2.5">
                      <div className="space-y-1">
                        {isRenaming ? (
                          <div className="flex items-center gap-1">
                            <input
                              type="text"
                              autoFocus
                              value={renameText}
                              onChange={(e) => setRenameText(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename();
                                if (e.key === 'Escape') setRenamingId(null);
                              }}
                              className="flex-1 min-w-0 bg-[#090e18] border border-emerald-500 rounded-md px-2 py-1 text-xs font-bold text-white focus:outline-none"
                            />
                            <button
                              type="button"
                              onClick={commitRename}
                              className="p-1.5 rounded-md bg-emerald-600 text-white cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="text-xs sm:text-[13px] font-extrabold text-white truncate">
                            {proj.name}
                          </div>
                        )}

                        <div className="text-[10.5px] text-slate-400 flex items-center justify-between gap-2">
                          <span className="truncate">
                            {getDiagramTypeLabel(proj.diagramType, lang)}
                          </span>
                          <span className="font-mono-num shrink-0 text-slate-500">
                            {proj.componentCount} {isEn ? 'sym' : 'قطعة'} · {proj.wireCount}{' '}
                            {isEn ? 'wire' : 'سلك'}
                          </span>
                        </div>

                        <div className="text-[10px] text-slate-500 flex items-center gap-1 pt-0.5">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span className="truncate">
                            {isEn ? 'Modified:' : 'آخر تعديل:'}{' '}
                            {formatDateTime(proj.updatedAt, lang)}
                          </span>
                        </div>
                      </div>

                      {/* Card Action Bar */}
                      <div className="flex items-center justify-between gap-1 pt-2 border-t border-slate-800/90">
                        <button
                          type="button"
                          onClick={() => onOpenProject(proj)}
                          className="flex-1 h-8 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer"
                        >
                          <FolderOpen className="w-3.5 h-3.5" />
                          <span>{isEn ? 'Open' : 'فتح'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => startRename(proj)}
                          className="h-8 w-8 rounded-lg bg-[#1b2436] hover:bg-[#25324a] text-slate-300 flex items-center justify-center cursor-pointer"
                          title={isEn ? 'Rename Project' : 'إعادة تسمية المشروع'}
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => onDuplicateProject(proj.id)}
                          className="h-8 w-8 rounded-lg bg-[#1b2436] hover:bg-[#25324a] text-emerald-300 flex items-center justify-center cursor-pointer"
                          title={isEn ? 'Duplicate Project' : 'نسخ المشروع'}
                        >
                          <Copy className="w-3.5 h-3.5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setConfirmDelete(proj)}
                          className="h-8 w-8 rounded-lg bg-rose-950/60 hover:bg-rose-900/70 text-rose-300 flex items-center justify-center cursor-pointer"
                          title={isEn ? 'Delete Project' : 'حذف المشروع'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* In-App Delete Confirmation Dialog (Never window.confirm) */}
      {confirmDelete && (
        <div
          className="fixed inset-0 z-60 bg-black/70 flex items-center justify-center p-4"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="w-full max-w-sm bg-[#121a2a] border border-rose-500/50 rounded-2xl p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-500/40 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5 text-rose-400" />
              </div>
              <div className="space-y-1">
                <h3 className="text-sm font-extrabold text-white">
                  {isEn ? 'Confirm Project Deletion' : 'تأكيد حذف المشروع'}
                </h3>
                <p className="text-xs text-slate-300 leading-relaxed">
                  {isEn
                    ? `Are you sure you want to permanently delete "${confirmDelete.name}"? This action cannot be undone.`
                    : `هل أنت متأكد من حذف المشروع "${confirmDelete.name}" نهائياً؟ لا يمكن التراجع عن هذه العملية.`}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                className="px-3.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-bold cursor-pointer"
              >
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteProject(confirmDelete.id);
                  setConfirmDelete(null);
                }}
                className="px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold cursor-pointer"
              >
                {isEn ? 'Delete Permanently' : 'نعم، احذف المشروع'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
