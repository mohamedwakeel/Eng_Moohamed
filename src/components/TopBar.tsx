import React, { useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  BoxSelect,
  Cable,
  CheckCircle2,
  Clipboard,
  Copy,
  Cpu,
  Crown,
  Download,
  FileDown,
  FilePlus2,
  FileSpreadsheet,
  Focus,
  FolderOpen,
  Globe,
  Grid3X3,
  Hand,
  HardDrive,
  Info,
  LayoutGrid,
  ListChecks,
  Loader2,
  Lock,
  Maximize2,
  Moon,
  MoreHorizontal,
  MousePointer2,
  Play,
  Redo2,
  RotateCcw,
  RotateCw,
  Ruler,
  Save,
  SlidersHorizontal,
  Square,
  Store,
  Sun,
  Trash2,
  Type,
  Undo2,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  AppLanguage,
  AutoSaveStatus,
  CanvasTheme,
  DrawingStandard,
} from '../sim/types';
import { ElapproLogoMark } from './ElapproLogo';
import { CanvasTool } from './SchematicCanvas';
import { getAndroidBridge } from '../utils/androidBridge';

interface TopBarProps {
  circuitName: string;
  simRunning: boolean;
  mode: 'sim' | 'edit';
  tool: CanvasTool;
  standard: DrawingStandard;
  canvasTheme: CanvasTheme;
  lang: AppLanguage;
  libraryOpen: boolean;
  inspectorOpen: boolean;
  showGrid: boolean;
  showRulers: boolean;
  logCount: number;
  unreadFaults: number;
  muted: boolean;
  canUndo: boolean;
  canRedo: boolean;
  canDelete: boolean;
  canRotate: boolean;
  canCopy: boolean;
  canPaste: boolean;
  canZoomToSelection: boolean;
  showTerminals: boolean;
  showFlowParticles: boolean;
  showTitleBlock: boolean;
  saveStatus: AutoSaveStatus;
  lastSavedAt: string | null;
  zoom: number;
  isPro: boolean;
  showInstallButton: boolean;
  onInstallOrOpenHub: () => void;
  onOpenPlayHub: () => void;
  onOpenProModal: () => void;
  onToggleLibrary: () => void;
  onToggleInspector: () => void;
  solarSimOpen: boolean;
  onOpenSolarSim: () => void;
  realisticHardware: boolean;
  onToggleRealisticHardware: () => void;
  onStartSim: () => void;
  onStopSim: () => void;
  onOpenLog: () => void;
  onSelectTool: (t: CanvasTool) => void;
  onRotateSelected: () => void;
  onDeleteSelected: () => void;
  onQuickSave: () => void;
  onNewProject: () => void;
  onOpenProjectManager: () => void;
  onOpenProjectInfo: () => void;
  onExportPdfQuick: () => void;
  onStandardChange: (s: DrawingStandard) => void;
  onCanvasThemeChange: (t: CanvasTheme) => void;
  onToggleGrid: () => void;
  onToggleRulers: () => void;
  onToggleTitleBlock: () => void;
  onLangChange: (l: AppLanguage) => void;
  onToggleMute: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onCopy: () => void;
  onPaste: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetZoom: () => void;
  onZoomToSelection: () => void;
  onFitView: () => void;
  onToggleTerminals: () => void;
  onToggleFlowParticles: () => void;
  onOpenProjectsModal: () => void;
  onOpenFullLibrary: () => void;
  onOpenAbout: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  circuitName,
  simRunning,
  mode,
  tool,
  standard,
  canvasTheme,
  lang,
  libraryOpen,
  inspectorOpen,
  showGrid,
  showRulers,
  logCount,
  unreadFaults,
  muted,
  canUndo,
  canRedo,
  canDelete,
  canRotate,
  canCopy,
  canPaste,
  canZoomToSelection,
  showTerminals,
  showFlowParticles,
  showTitleBlock,
  saveStatus,
  lastSavedAt,
  zoom,
  isPro,
  showInstallButton,
  onInstallOrOpenHub,
  onOpenPlayHub,
  onOpenProModal,
  onToggleLibrary,
  onToggleInspector,
  solarSimOpen,
  onOpenSolarSim,
  realisticHardware,
  onToggleRealisticHardware,
  onStartSim,
  onStopSim,
  onOpenLog,
  onSelectTool,
  onRotateSelected,
  onDeleteSelected,
  onQuickSave,
  onNewProject,
  onOpenProjectManager,
  onOpenProjectInfo,
  onExportPdfQuick,
  onStandardChange,
  onCanvasThemeChange,
  onToggleGrid,
  onToggleRulers,
  onToggleTitleBlock,
  onLangChange,
  onToggleMute,
  onUndo,
  onRedo,
  onCopy,
  onPaste,
  onZoomIn,
  onZoomOut,
  onResetZoom,
  onZoomToSelection,
  onFitView,
  onToggleTerminals,
  onToggleFlowParticles,
  onOpenProjectsModal,
  onOpenFullLibrary,
  onOpenAbout,
}) => {
  const isEn = lang === 'en';
  const [moreOpen, setMoreOpen] = useState(false);

  const actionBtn = (active: boolean) =>
    `h-10 min-w-[44px] px-2 rounded-md flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
      active
        ? 'bg-[#282b34] text-emerald-300 border border-emerald-500/40'
        : 'text-slate-300 hover:bg-[#22242c] hover:text-white border border-transparent'
    }`;

  return (
    <header
      dir="ltr"
      className="no-print no-scrollbar h-[52px] shrink-0 bg-[#141519] border-b border-[#262830] px-2 flex items-center justify-between gap-2 z-30 select-none overflow-x-auto"
    >
      {/* Left Zone: Play/Stop + Library + Values + Primary CAD Actions */}
      <div className="flex items-center gap-1 shrink-0">
        {/* Simulation Play / Stop (First Leftmost Primary Focal Action) */}
        {mode === 'sim' && simRunning ? (
          <button
            type="button"
            onClick={onStopSim}
            className="h-10 min-w-[52px] px-2.5 rounded-md bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/50 text-rose-300 flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={isEn ? 'Stop Simulation & Edit' : 'إيقاف المحاكاة والعودة للرسم'}
          >
            <Square className="w-3.5 h-3.5 fill-current shrink-0" />
            <span>{isEn ? 'Stop' : 'إيقاف'}</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onStartSim}
            className="h-10 min-w-[52px] px-2.5 rounded-md bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/50 text-emerald-300 flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title={isEn ? 'Run Electrical Simulation' : 'تشغيل المحاكاة الكهربائية'}
          >
            <Play className="w-4 h-4 fill-current shrink-0" />
            <span>{isEn ? 'Play' : 'تشغيل'}</span>
          </button>
        )}

        {/* Library Toggle */}
        <button
          type="button"
          onClick={onToggleLibrary}
          className={actionBtn(libraryOpen)}
          title={isEn ? 'Toggle Component Library' : 'إظهار/إخفاء مكتبة المكونات'}
        >
          <LayoutGrid className="w-4 h-4 shrink-0" />
          <span>{isEn ? 'Library' : 'المكتبة'}</span>
        </button>

        {/* Values / Properties Toggle */}
        <button
          type="button"
          onClick={onToggleInspector}
          className={actionBtn(inspectorOpen)}
          title={isEn ? 'Component Values & Properties' : 'القيم والخصائص'}
        >
          <SlidersHorizontal className="w-4 h-4 shrink-0" />
          <span>{isEn ? 'Values' : 'الخصائص'}</span>
        </button>

        {/* Solar PV Simulator Trigger */}
        <button
          type="button"
          onClick={onOpenSolarSim}
          className={`h-10 px-2.5 rounded-md flex items-center justify-center gap-1.5 text-[10.5px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
            solarSimOpen
              ? 'bg-amber-600 text-white border-amber-400/70'
              : 'bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border-amber-500/50'
          }`}
          title={isEn ? 'Solar PV Engineering Simulator' : 'محاكاة الطاقة الشمسية'}
        >
          <Sun className="w-4 h-4 shrink-0" />
          <span>{isEn ? 'Solar PV' : 'طاقة شمسية'}</span>
        </button>

        {/* Realistic Hardware vs IEC Schematic Toggle */}
        <button
          type="button"
          onClick={onToggleRealisticHardware}
          className={`h-10 px-2.5 rounded-md flex items-center justify-center gap-1 text-[10px] font-bold transition-colors whitespace-nowrap shrink-0 cursor-pointer border ${
            realisticHardware
              ? 'bg-sky-600/25 text-sky-200 border-sky-400/60'
              : 'bg-[#1f2129] hover:bg-[#282b34] text-slate-300 border-[#2d303c]'
          }`}
          title={isEn ? 'Toggle Realistic 3D Hardware / IEC Symbols' : 'التبديل بين القطع الواقعية ورموز المخطط'}
        >
          <Cpu className="w-3.5 h-3.5 shrink-0" />
          <span>{realisticHardware ? (isEn ? 'Realistic' : 'واقعي') : (isEn ? 'Symbols' : 'رموز')}</span>
        </button>

        <div className="w-px h-6 bg-[#262830] mx-0.5 shrink-0 hidden md:block" />

        {/* Core CAD Tools (Desktop/Tablet) */}
        <button
          type="button"
          onClick={() => onSelectTool('select')}
          className={`hidden md:flex ${actionBtn(mode === 'edit' && tool === 'select')}`}
          title={isEn ? 'Select (V)' : 'تحديد (V)'}
        >
          <MousePointer2 className="w-4 h-4 shrink-0" />
          <span>{isEn ? 'Select' : 'تحديد'}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTool('wire')}
          className={`hidden md:flex ${actionBtn(mode === 'edit' && tool === 'wire')}`}
          title={isEn ? 'Wire Tool (W)' : 'توصيل الأسلاك (W)'}
        >
          <Cable className="w-4 h-4 shrink-0" />
          <span>{isEn ? 'Wire' : 'أسلاك'}</span>
        </button>

        <button
          type="button"
          onClick={() => onSelectTool('pan')}
          className={`hidden md:flex ${actionBtn(tool === 'pan')}`}
          title={isEn ? 'Pan Canvas' : 'تحريك اللوحة'}
        >
          <Hand className="w-4 h-4 shrink-0" />
          <span>{isEn ? 'Pan' : 'تحريك'}</span>
        </button>

        <button
          type="button"
          onClick={onRotateSelected}
          disabled={!canRotate}
          className={`h-10 min-w-[44px] px-2 rounded-md flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
            canRotate
              ? 'text-slate-200 hover:bg-[#22242c] cursor-pointer'
              : 'text-slate-600 cursor-not-allowed'
          }`}
          title={isEn ? 'Rotate Selected 90° (R)' : 'تدوير العنصر 90° (R)'}
        >
          <RotateCw className="w-4 h-4 shrink-0" />
          <span>{isEn ? 'Rotate' : 'تدوير'}</span>
        </button>

        <button
          type="button"
          onClick={onDeleteSelected}
          disabled={!canDelete}
          className={`hidden md:flex h-10 min-w-[44px] px-2 rounded-md flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold transition-colors whitespace-nowrap shrink-0 ${
            canDelete
              ? 'text-rose-400 hover:bg-rose-950/40 hover:text-rose-200 cursor-pointer'
              : 'text-slate-600 cursor-not-allowed'
          }`}
          title={isEn ? 'Remove Selected (Del)' : 'حذف المحدد (Del)'}
        >
          <Trash2 className="w-4 h-4 shrink-0" />
          <span>{isEn ? 'Remove' : 'حذف'}</span>
        </button>
      </div>

      {/* Center Zone: Quiet Project Title & Save Status (Zero Pills) */}
      <div className="hidden xl:flex items-center gap-2.5 px-2 min-w-0 text-xs">
        <button
          type="button"
          onClick={onOpenProjectInfo}
          className="font-bold text-slate-200 hover:text-emerald-300 truncate max-w-[200px] transition-colors cursor-pointer"
          title={isEn ? 'Edit Project Information' : 'تحرير معلومات المشروع'}
        >
          {circuitName}
        </button>
        <span className="text-slate-600" aria-hidden="true">·</span>
        <button
          type="button"
          onClick={onQuickSave}
          className={`flex items-center gap-1 text-[11px] font-medium transition-colors shrink-0 cursor-pointer ${
            saveStatus === 'error'
              ? 'text-rose-400'
              : saveStatus === 'saving'
                ? 'text-amber-300'
                : 'text-slate-400 hover:text-emerald-300'
          }`}
          title={lastSavedAt ? `${isEn ? 'Last saved:' : 'آخر حفظ:'} ${lastSavedAt}` : undefined}
        >
          {saveStatus === 'saving' ? (
            <>
              <Loader2 className="w-3 h-3 animate-spin shrink-0" />
              <span>{isEn ? 'Saving' : 'حفظ...'}</span>
            </>
          ) : saveStatus === 'error' ? (
            <>
              <AlertCircle className="w-3 h-3 shrink-0" />
              <span>{isEn ? 'Error' : 'خطأ'}</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-3 h-3 text-emerald-400/80 shrink-0" />
              <span className="font-mono-num">
                {isEn ? 'Saved' : 'محفوظ'}
                {lastSavedAt ? ` ${lastSavedAt.slice(0, 5)}` : ''}
              </span>
            </>
          )}
        </button>
      </div>

      {/* Right Zone: Undo/Redo, Projects, PDF, More Menu */}
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onUndo}
          disabled={!canUndo}
          className={`hidden md:flex h-10 min-w-[38px] px-1.5 rounded-md flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold whitespace-nowrap shrink-0 ${
            canUndo ? 'text-slate-200 hover:bg-[#22242c] cursor-pointer' : 'text-slate-600 cursor-not-allowed'
          }`}
          title={isEn ? 'Undo (Ctrl+Z)' : 'تراجع (Ctrl+Z)'}
        >
          <Undo2 className="w-4 h-4 shrink-0" />
          <span>{isEn ? 'Undo' : 'تراجع'}</span>
        </button>

        <button
          type="button"
          onClick={onRedo}
          disabled={!canRedo}
          className={`hidden md:flex h-10 min-w-[38px] px-1.5 rounded-md flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold whitespace-nowrap shrink-0 ${
            canRedo ? 'text-slate-200 hover:bg-[#22242c] cursor-pointer' : 'text-slate-600 cursor-not-allowed'
          }`}
          title={isEn ? 'Redo (Ctrl+Y)' : 'إعادة (Ctrl+Y)'}
        >
          <Redo2 className="w-4 h-4 shrink-0" />
          <span>{isEn ? 'Redo' : 'إعادة'}</span>
        </button>

        <div className="w-px h-6 bg-[#262830] mx-0.5 shrink-0 hidden md:block" />

        <button
          type="button"
          onClick={onOpenProjectManager}
          className="flex h-10 min-w-[46px] px-2 rounded-md flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold text-slate-200 hover:bg-[#22242c] whitespace-nowrap shrink-0 cursor-pointer"
          title={isEn ? 'Projects & Auto-Save Manager' : 'إدارة المشاريع'}
        >
          <FolderOpen className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{isEn ? 'Projects' : 'المشاريع'}</span>
        </button>

        <button
          type="button"
          onClick={onExportPdfQuick}
          className="relative hidden sm:flex h-10 min-w-[44px] px-2 rounded-md flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold text-slate-200 hover:bg-[#22242c] whitespace-nowrap shrink-0 cursor-pointer"
          title={isEn ? `Export Multi-Page PDF${!isPro ? ' (PRO)' : ''}` : `تصدير PDF${!isPro ? ' (PRO)' : ''}`}
        >
          <FileDown className="w-4 h-4 text-slate-300 shrink-0" />
          <span>PDF</span>
          {!isPro && <Lock className="w-2.5 h-2.5 text-amber-400 absolute top-1 right-1" />}
        </button>

        {/* Direct Device Install Button (Auto-hides once installed in standalone/APK mode) */}
        {showInstallButton && (
          <button
            type="button"
            onClick={onInstallOrOpenHub}
            className="h-9 px-2.5 rounded-md border bg-sky-500/15 hover:bg-sky-500/25 border-sky-400/50 text-sky-200 flex items-center gap-1 text-[10.5px] font-bold whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            title={isEn ? 'Install ELAPPRO on Device' : 'تثبيت تطبيق ELAPPRO على جهازك'}
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>{isEn ? 'Install' : 'تثبيت'}</span>
          </button>
        )}

        {/* ELAPPRO PRO $9.90 Upgrade / Active Plan Button */}
        <button
          type="button"
          onClick={onOpenProModal}
          className={`h-9 px-2.5 rounded-md border flex items-center gap-1 text-[10.5px] font-extrabold tracking-wide whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            isPro
              ? 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/45 text-emerald-300'
              : 'bg-amber-500/15 hover:bg-amber-500/25 border-amber-400/55 text-amber-300'
          }`}
          title={
            isPro
              ? isEn
                ? 'ELAPPRO PRO Active — Manage Plan'
                : 'ELAPPRO PRO مفعل — إدارة الاشتراك'
              : isEn
                ? 'Upgrade to ELAPPRO PRO Full Version ($9.90)'
                : 'الترقية للنسخة الكاملة ELAPPRO PRO ($9.90)'
          }
        >
          <Crown className="w-3.5 h-3.5 shrink-0" />
          <span>{isPro ? 'PRO' : 'PRO $9.90'}</span>
        </button>

        {/* More / Settings Dropdown */}
        <div className="relative shrink-0">
          <button
            type="button"
            onClick={() => setMoreOpen((o) => !o)}
            className="h-10 min-w-[44px] px-2 rounded-md flex flex-col items-center justify-center gap-0.5 text-[9.5px] font-semibold text-slate-200 hover:bg-[#22242c] relative cursor-pointer"
            title={isEn ? 'Tools, View & Settings' : 'الأدوات والعرض والإعدادات'}
          >
            <MoreHorizontal className="w-4 h-4 shrink-0" />
            <span>{isEn ? 'More' : 'المزيد'}</span>
            {unreadFaults > 0 && (
              <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-red-500" />
            )}
          </button>

          {moreOpen && (
            <>
              <div
                className="fixed inset-0 z-40 bg-black/35 sm:bg-transparent"
                onClick={() => setMoreOpen(false)}
              />
              <div
                dir={isEn ? 'ltr' : 'rtl'}
                className="fixed inset-x-3 top-14 sm:inset-auto sm:right-2 sm:top-14 sm:w-80 bg-[#18191f] border border-[#2d303a] rounded-xl shadow-2xl p-3 z-50 space-y-3 max-h-[82dvh] overflow-y-auto"
              >
                {/* Project Header */}
                <div className="flex items-center justify-between pb-2 border-b border-[#262830]">
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-100 truncate">
                      {circuitName}
                    </div>
                    <div className="text-[10px] text-slate-400 mt-0.5">
                      {saveStatus === 'saving'
                        ? isEn ? 'Auto-saving...' : 'جاري الحفظ...'
                        : saveStatus === 'error'
                          ? isEn ? 'Auto-save failed' : 'فشل الحفظ'
                          : `${isEn ? 'Auto-saved' : 'حُفظ تلقائياً'}${lastSavedAt ? ` · ${lastSavedAt}` : ''}`}
                    </div>
                  </div>
                  <span className="text-[10.5px] font-mono-num text-emerald-400 font-bold shrink-0">
                    {Math.round(zoom * 100)}%
                  </span>
                </div>

                {/* Extra Drafting Tools (Text, Measure, Box Select — PRO) */}
                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTool('note');
                      setMoreOpen(false);
                    }}
                    className={`py-2 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                      tool === 'note' ? 'bg-emerald-600 text-white' : 'bg-[#20222a] hover:bg-[#2a2d37] text-slate-200'
                    }`}
                  >
                    <Type className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Text' : 'نص'}</span>
                    {!isPro && <Lock className="w-2.5 h-2.5 text-amber-400 shrink-0" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTool('measure');
                      setMoreOpen(false);
                    }}
                    className={`py-2 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                      tool === 'measure' ? 'bg-emerald-600 text-white' : 'bg-[#20222a] hover:bg-[#2a2d37] text-slate-200'
                    }`}
                  >
                    <Ruler className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Measure' : 'قياس'}</span>
                    {!isPro && <Lock className="w-2.5 h-2.5 text-amber-400 shrink-0" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectTool('box');
                      setMoreOpen(false);
                    }}
                    className={`py-2 px-2 rounded-lg text-[11px] font-semibold flex items-center justify-center gap-1 cursor-pointer ${
                      tool === 'box' ? 'bg-emerald-600 text-white' : 'bg-[#20222a] hover:bg-[#2a2d37] text-slate-200'
                    }`}
                  >
                    <BoxSelect className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Box' : 'مربع'}</span>
                    {!isPro && <Lock className="w-2.5 h-2.5 text-amber-400 shrink-0" />}
                  </button>
                </div>

                {/* Project & Export Actions */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onNewProject();
                      setMoreOpen(false);
                    }}
                    className="py-2 px-2.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/40 text-[11px] font-bold text-emerald-200 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" />
                    <span>{isEn ? 'New Project' : 'مشروع جديد'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenProjectInfo();
                      setMoreOpen(false);
                    }}
                    className="py-2 px-2.5 rounded-lg bg-[#20222a] hover:bg-[#2a2d37] border border-[#2f333f] text-[11px] font-bold text-slate-100 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                    <span>{isEn ? 'Project Info' : 'بيانات المشروع'}</span>
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      onExportPdfQuick();
                      setMoreOpen(false);
                    }}
                    className="py-2 px-2 rounded-lg bg-[#20222a] hover:bg-[#2a2d37] text-[11px] font-semibold text-slate-100 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <FileDown className="w-3.5 h-3.5 text-emerald-400" />
                    <span>PDF</span>
                    {!isPro && <Lock className="w-2.5 h-2.5 text-amber-400 shrink-0" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenProjectsModal();
                      setMoreOpen(false);
                    }}
                    className="py-2 px-2 rounded-lg bg-[#20222a] hover:bg-[#2a2d37] text-[11px] font-semibold text-slate-100 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Save className="w-3.5 h-3.5 text-sky-400" />
                    <span>{isEn ? 'SVG/PNG' : 'صور/ملف'}</span>
                    {!isPro && <Lock className="w-2.5 h-2.5 text-amber-400 shrink-0" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onOpenLog();
                      setMoreOpen(false);
                    }}
                    className="py-2 px-2 rounded-lg bg-[#20222a] hover:bg-[#2a2d37] text-[11px] font-semibold text-slate-100 flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <ListChecks className="w-3.5 h-3.5 text-amber-400" />
                    <span>{isEn ? 'Log' : 'السجل'} ({unreadFaults > 0 ? unreadFaults : logCount})</span>
                  </button>
                </div>

                {/* Full Library Encyclopedia */}
                <button
                  type="button"
                  onClick={() => {
                    onOpenFullLibrary();
                    setMoreOpen(false);
                  }}
                  className="w-full py-2 px-2.5 rounded-lg bg-[#20222a] hover:bg-[#2a2d37] border border-[#2f333f] text-[11px] font-bold text-slate-100 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <BookOpen className="w-3.5 h-3.5 text-emerald-400" />
                  <span>{isEn ? 'Full 2D Component Datasheets' : 'موسوعة القطع والمواصفات الكاملة'}</span>
                  {!isPro && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
                </button>

                {getAndroidBridge() && (
                  <button
                    type="button"
                    onClick={() => {
                      getAndroidBridge()?.openNativeBackupManager();
                      setMoreOpen(false);
                    }}
                    className="w-full py-2 px-2.5 rounded-lg bg-emerald-950/50 hover:bg-emerald-900/50 border border-emerald-500/40 text-[11px] font-bold text-emerald-200 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <HardDrive className="w-3.5 h-3.5 text-emerald-400" />
                    <span>
                      {isEn ? 'Offline Room SQLite Backup' : 'النسخ الاحتياطي المحلي (SQLite)'}
                    </span>
                  </button>
                )}

                {/* Zoom & Clipboard Row */}
                <div className="flex items-center justify-between gap-1.5 bg-[#121318] p-1.5 rounded-lg border border-[#262830]">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={onZoomOut}
                      className="p-1.5 rounded bg-[#1e2028] hover:bg-[#2a2d37] text-slate-200 cursor-pointer"
                      title={isEn ? 'Zoom Out' : 'تصغير'}
                    >
                      <ZoomOut className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={onResetZoom}
                      className="px-1.5 py-1 rounded bg-[#1e2028] hover:bg-[#2a2d37] text-[10.5px] font-mono-num font-bold text-emerald-400 cursor-pointer flex items-center gap-0.5"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>100%</span>
                    </button>
                    <button
                      type="button"
                      onClick={onZoomIn}
                      className="p-1.5 rounded bg-[#1e2028] hover:bg-[#2a2d37] text-slate-200 cursor-pointer"
                      title={isEn ? 'Zoom In' : 'تكبير'}
                    >
                      <ZoomIn className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onZoomToSelection();
                        setMoreOpen(false);
                      }}
                      disabled={!canZoomToSelection}
                      className={`p-1.5 rounded ${canZoomToSelection ? 'bg-[#1e2028] hover:bg-[#2a2d37] text-emerald-300 cursor-pointer' : 'text-slate-600 cursor-not-allowed'}`}
                      title={isEn ? 'Zoom to Selection' : 'تكبير المحدد'}
                    >
                      <Focus className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onFitView();
                        setMoreOpen(false);
                      }}
                      className="p-1.5 rounded bg-[#1e2028] hover:bg-[#2a2d37] text-slate-200 cursor-pointer"
                      title={isEn ? 'Fit to Screen' : 'ملاءمة'}
                    >
                      <Maximize2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={onCopy}
                      disabled={!canCopy}
                      className={`p-1.5 rounded ${canCopy ? 'bg-[#1e2028] hover:bg-[#2a2d37] text-slate-200 cursor-pointer' : 'text-slate-600 cursor-not-allowed'}`}
                      title={isEn ? 'Copy (Ctrl+C)' : 'نسخ'}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={onPaste}
                      disabled={!canPaste}
                      className={`p-1.5 rounded ${canPaste ? 'bg-[#1e2028] hover:bg-[#2a2d37] text-slate-200 cursor-pointer' : 'text-slate-600 cursor-not-allowed'}`}
                      title={isEn ? 'Paste (Ctrl+V)' : 'لصق'}
                    >
                      <Clipboard className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* CAD Standard & View Toggles */}
                <div className="space-y-2 text-xs text-slate-300 pt-1 border-t border-[#262830]">
                  <div className="flex items-center justify-between">
                    <span>{isEn ? 'Standard' : 'معيار الرموز'}</span>
                    <div className="flex items-center p-0.5 rounded-md bg-[#121318] border border-[#2a2d37]">
                      {(['IEC', 'ANSI'] as const).map((std) => (
                        <button
                          key={std}
                          type="button"
                          onClick={() => onStandardChange(std)}
                          className={`px-2 py-0.5 rounded text-[11px] font-mono-num font-bold flex items-center gap-0.5 cursor-pointer ${
                            standard === std ? 'bg-emerald-600 text-white' : 'text-slate-400'
                          }`}
                        >
                          <span>{std}</span>
                          {std === 'ANSI' && !isPro && <Lock className="w-2.5 h-2.5 text-amber-400" />}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <Globe className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{isEn ? 'Language' : 'اللغة'}</span>
                    </span>
                    <div className="flex items-center p-0.5 rounded-md bg-[#121318] border border-[#2a2d37]">
                      <button
                        type="button"
                        onClick={() => onLangChange('ar')}
                        className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                          lang === 'ar' ? 'bg-emerald-600 text-white' : 'text-slate-400'
                        }`}
                      >
                        العربية
                      </button>
                      <button
                        type="button"
                        onClick={() => onLangChange('en')}
                        className={`px-2 py-0.5 rounded text-[11px] font-bold cursor-pointer ${
                          lang === 'en' ? 'bg-emerald-600 text-white' : 'text-slate-400'
                        }`}
                      >
                        EN
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-between">
                    <span>{isEn ? 'Sheet Theme' : 'لون مساحة الرسم'}</span>
                    <button
                      type="button"
                      onClick={() => onCanvasThemeChange(canvasTheme === 'light' ? 'dark' : 'light')}
                      className="px-2.5 py-1 rounded-md bg-[#20222a] border border-[#2f333f] text-[11px] font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
                    >
                      {canvasTheme === 'light' ? (
                        <>
                          <Sun className="w-3.5 h-3.5 text-amber-400" />
                          <span>{isEn ? 'White CAD' : 'بيضاء CAD'}</span>
                        </>
                      ) : (
                        <>
                          <Moon className="w-3.5 h-3.5 text-emerald-400" />
                          <span>{isEn ? 'Dark CAD' : 'داكنة CAD'}</span>
                        </>
                      )}
                    </button>
                  </div>

                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="flex items-center gap-1.5">
                      <Grid3X3 className="w-3.5 h-3.5 text-slate-400" />
                      <span>{isEn ? 'Show CAD Grid' : 'إظهار الشبكة'}</span>
                    </span>
                    <input type="checkbox" checked={showGrid} onChange={onToggleGrid} className="accent-emerald-500 w-4 h-4" />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="flex items-center gap-1.5">
                      <Ruler className="w-3.5 h-3.5 text-slate-400" />
                      <span>{isEn ? 'Show Rulers (mm)' : 'إظهار المساطر'}</span>
                    </span>
                    <input type="checkbox" checked={showRulers} onChange={onToggleRulers} className="accent-emerald-500 w-4 h-4" />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="flex items-center gap-1.5">
                      <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
                      <span>{isEn ? 'Title Block' : 'جدول المعلومات'}</span>
                    </span>
                    <input type="checkbox" checked={showTitleBlock} onChange={onToggleTitleBlock} className="accent-emerald-500 w-4 h-4" />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer">
                    <span>{isEn ? 'Terminal Numbers' : 'أرقام الأطراف'}</span>
                    <input type="checkbox" checked={showTerminals} onChange={onToggleTerminals} className="accent-emerald-500 w-4 h-4" />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer">
                    <span>{isEn ? 'Current Flow Pulses' : 'تدفق التيار'}</span>
                    <input type="checkbox" checked={showFlowParticles} onChange={onToggleFlowParticles} className="accent-emerald-500 w-4 h-4" />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="flex items-center gap-1.5">
                      <Cpu className="w-3.5 h-3.5 text-sky-400" />
                      <span>{isEn ? 'Realistic Hardware View' : 'عرض القطع الواقعي'}</span>
                    </span>
                    <input type="checkbox" checked={realisticHardware} onChange={onToggleRealisticHardware} className="accent-sky-500 w-4 h-4" />
                  </label>

                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="flex items-center gap-1.5">
                      {muted ? <VolumeX className="w-3.5 h-3.5 text-slate-500" /> : <Volume2 className="w-3.5 h-3.5 text-emerald-400" />}
                      <span>{isEn ? 'Simulation Audio' : 'أصوات المحاكاة'}</span>
                    </span>
                    <input type="checkbox" checked={!muted} onChange={onToggleMute} className="accent-emerald-500 w-4 h-4" />
                  </label>
                </div>

                {/* Install App & Google Play Console Publishing Setup */}
                <div className="pt-2 border-t border-[#262830] space-y-2">
                  <button
                    type="button"
                    onClick={() => {
                      onOpenPlayHub();
                      setMoreOpen(false);
                    }}
                    className="w-full py-2 px-2.5 rounded-lg bg-sky-500/15 hover:bg-sky-500/25 border border-sky-400/40 text-[11px] font-bold text-sky-200 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Store className="w-3.5 h-3.5 text-sky-300 shrink-0" />
                    <span>
                      {isEn
                        ? 'Install App & Google Play Setup'
                        : 'تثبيت التطبيق وربط Google Play'}
                    </span>
                  </button>

                  {/* About ELAPPRO */}
                  <button
                    type="button"
                    onClick={() => {
                      onOpenAbout();
                      setMoreOpen(false);
                    }}
                    className="w-full p-2 rounded-lg bg-[#141519] hover:bg-[#1e2028] border border-[#2a2d37] flex items-center justify-between gap-2 transition-colors cursor-pointer"
                  >
                    <div dir="ltr" className="flex items-center gap-2 min-w-0">
                      <ElapproLogoMark size={22} className="shrink-0" />
                      <div className="text-left leading-tight min-w-0">
                        <div className="text-[11px] font-extrabold tracking-[0.12em] text-white">
                          ELAP<span className="text-emerald-400">PRO</span>
                        </div>
                        <div className="text-[9px] text-slate-400 truncate">
                          Powered by Eng Mohammad
                        </div>
                      </div>
                    </div>
                    <span className="text-[10.5px] font-semibold text-emerald-400 flex items-center gap-1 shrink-0">
                      <Info className="w-3.5 h-3.5" />
                      <span>{isEn ? 'About' : 'حول'}</span>
                    </span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
