import React from 'react';
import { Check, Eye, EyeOff, FileSpreadsheet, Layers, X } from 'lucide-react';
import {
  AppLanguage,
  CircuitDocument,
  ProjectTitleBlock,
  SchematicSheet,
} from '../sim/types';
import { resolveTitleBlock } from '../utils/projectDb';

interface ProjectInfoModalProps {
  open: boolean;
  lang: AppLanguage;
  doc: CircuitDocument;
  activeSheet: SchematicSheet;
  sheetIndex: number;
  sheetCount: number;
  onClose: () => void;
  onUpdateProjectInfo: (patch: {
    name?: string;
    showTitleBlock?: boolean;
    titleBlockPatch?: Partial<ProjectTitleBlock>;
  }) => void;
  onUpdateSheetInfo: (
    sheetId: string,
    patch: Partial<
      Pick<SchematicSheet, 'name' | 'drawingTitle' | 'drawingNumber' | 'pageNumber' | 'notesOverride'>
    >
  ) => void;
}

export const ProjectInfoModal: React.FC<ProjectInfoModalProps> = ({
  open,
  lang,
  doc,
  activeSheet,
  sheetIndex,
  sheetCount,
  onClose,
  onUpdateProjectInfo,
  onUpdateSheetInfo,
}) => {
  if (!open) return null;

  const isEn = lang === 'en';
  const sharedTb = resolveTitleBlock(doc, undefined, lang);
  const showTitleBlock = doc.showTitleBlock !== false;

  const inputClass =
    'w-full bg-[#090f1b] border border-slate-700/90 focus:border-emerald-500 rounded-lg px-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none transition-colors';
  const labelClass = 'block text-[11px] font-bold text-slate-300 mb-1';

  const setField = (field: keyof ProjectTitleBlock, value: string) => {
    if (field === 'projectName') {
      onUpdateProjectInfo({
        name: value,
        titleBlockPatch: { projectName: value },
      });
    } else {
      onUpdateProjectInfo({
        titleBlockPatch: { [field]: value },
      });
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
      dir={isEn ? 'ltr' : 'rtl'}
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[90dvh] bg-[#0e1524] border border-slate-700/90 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-4 py-3 bg-[#121a2b] border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-lg bg-emerald-600/20 border border-emerald-500/40 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white truncate">
                {isEn
                  ? 'Edit Project Information & Title Block'
                  : 'تحرير معلومات المشروع وجدول المخطط'}
              </h2>
              <p className="text-[11px] text-slate-400 truncate">
                {isEn
                  ? 'Changes apply live to the Drawing Title Block and auto-save immediately.'
                  : 'تنعكس جميع التعديلات مباشرة أسفل صفحة الرسم وتُحفظ تلقائياً.'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-5">
          {/* Show / Hide Title Block Switch */}
          <div className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[#131d31] border border-slate-700/80">
            <div className="flex items-center gap-2.5">
              {showTitleBlock ? (
                <Eye className="w-4 h-4 text-emerald-400 shrink-0" />
              ) : (
                <EyeOff className="w-4 h-4 text-slate-400 shrink-0" />
              )}
              <div>
                <div className="text-xs font-bold text-white">
                  {isEn
                    ? 'Show Drawing Title Block on Sheet'
                    : 'إظهار جدول المعلومات (Title Block) أسفل الصفحة'}
                </div>
                <div className="text-[10.5px] text-slate-400">
                  {isEn
                    ? 'Visible on canvas, print preview, and PDF export.'
                    : 'يظهر أسفل ورقة الرسم وفي معاينة الطباعة وملف PDF.'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => onUpdateProjectInfo({ showTitleBlock: !showTitleBlock })}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer shrink-0 ${
                showTitleBlock
                  ? 'bg-emerald-600 text-white'
                  : 'bg-slate-700 text-slate-300'
              }`}
            >
              {showTitleBlock
                ? isEn
                  ? 'Visible'
                  : 'ظاهر'
                : isEn
                  ? 'Hidden'
                  : 'مخفي'}
            </button>
          </div>

          {/* Shared Project Information (Applies across all pages) */}
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-slate-800 pb-1.5">
              <h3 className="text-xs font-bold text-emerald-400">
                {isEn
                  ? 'Shared Project Information (All Sheets)'
                  : 'معلومات المشروع المشتركة (تُطبق على جميع الصفحات)'}
              </h3>
              <span className="text-[10px] font-mono-num text-slate-500">
                ID: {doc.id}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className={labelClass}>
                  {isEn ? 'Project Name' : 'اسم المشروع (Project Name)'}
                </label>
                <input
                  type="text"
                  value={doc.name}
                  onChange={(e) => setField('projectName', e.target.value)}
                  placeholder={isEn ? 'e.g. Pumping Station MCC Panel' : 'مثال: لوحة تشغيل محطة ضخ المياه'}
                  className={`${inputClass} font-bold text-emerald-300`}
                />
              </div>

              <div>
                <label className={labelClass}>
                  {isEn ? 'Default Drawing Title' : 'عنوان المخطط (Drawing Title)'}
                </label>
                <input
                  type="text"
                  value={doc.titleBlock?.drawingTitle ?? sharedTb.drawingTitle}
                  onChange={(e) => setField('drawingTitle', e.target.value)}
                  placeholder={isEn ? 'Main Power & Control' : 'مخطط القوى والسيطرة الرئيسي'}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  {isEn ? 'Company' : 'اسم الشركة (Company)'}
                </label>
                <input
                  type="text"
                  value={doc.titleBlock?.company ?? sharedTb.company}
                  onChange={(e) => setField('company', e.target.value)}
                  placeholder="ELAPPRO"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  {isEn ? 'Engineer Name' : 'اسم المهندس (Engineer Name)'}
                </label>
                <input
                  type="text"
                  value={doc.titleBlock?.engineerName ?? sharedTb.engineerName}
                  onChange={(e) => setField('engineerName', e.target.value)}
                  placeholder="Eng Mohammad"
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  {isEn ? 'Prepared By' : 'إعداد المهندس (Prepared By)'}
                </label>
                <input
                  type="text"
                  value={doc.titleBlock?.preparedBy ?? sharedTb.preparedBy}
                  onChange={(e) => setField('preparedBy', e.target.value)}
                  placeholder={isEn ? 'Prepared by...' : 'اسم المُعِد...'}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  {isEn ? 'Checked By' : 'تدقيق (Checked By)'}
                </label>
                <input
                  type="text"
                  value={doc.titleBlock?.checkedBy ?? ''}
                  onChange={(e) => setField('checkedBy', e.target.value)}
                  placeholder={isEn ? 'Checker name...' : 'اسم المدقق...'}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  {isEn ? 'Approved By' : 'مصادقة (Approved By)'}
                </label>
                <input
                  type="text"
                  value={doc.titleBlock?.approvedBy ?? ''}
                  onChange={(e) => setField('approvedBy', e.target.value)}
                  placeholder={isEn ? 'Approver name...' : 'اسم المصادق...'}
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  {isEn ? 'Drawing Number' : 'رقم المخطط (Drawing Number)'}
                </label>
                <input
                  type="text"
                  value={doc.titleBlock?.drawingNumber ?? sharedTb.drawingNumber}
                  onChange={(e) => setField('drawingNumber', e.target.value)}
                  placeholder="DWG-001"
                  className={`${inputClass} font-mono-num`}
                />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <div>
                  <label className={labelClass}>{isEn ? 'Date' : 'التاريخ'}</label>
                  <input
                    type="date"
                    value={doc.titleBlock?.date ?? sharedTb.date}
                    onChange={(e) => setField('date', e.target.value)}
                    className={`${inputClass} px-2 font-mono-num`}
                  />
                </div>
                <div>
                  <label className={labelClass}>{isEn ? 'Revision' : 'المراجعة'}</label>
                  <input
                    type="text"
                    value={doc.titleBlock?.revision ?? sharedTb.revision}
                    onChange={(e) => setField('revision', e.target.value)}
                    placeholder="Rev 01"
                    className={`${inputClass} px-2 font-mono-num`}
                  />
                </div>
                <div>
                  <label className={labelClass}>{isEn ? 'Scale' : 'المقياس'}</label>
                  <input
                    type="text"
                    value={doc.titleBlock?.scale ?? sharedTb.scale}
                    onChange={(e) => setField('scale', e.target.value)}
                    placeholder="1:1"
                    className={`${inputClass} px-2 font-mono-num`}
                  />
                </div>
              </div>

              <div className="sm:col-span-2">
                <label className={labelClass}>
                  {isEn ? 'Engineering Notes' : 'ملاحظات (Notes)'}
                </label>
                <textarea
                  rows={2}
                  value={doc.titleBlock?.notes ?? ''}
                  onChange={(e) => setField('notes', e.target.value)}
                  placeholder={
                    isEn
                      ? 'e.g. 400V 3-Phase 50Hz · Copper cables IEC 60228'
                      : 'مثال: التغذية 380V ثلاثي الطور 50Hz - كابلات نحاس مطابقة لمعيار IEC'
                  }
                  className={inputClass}
                />
              </div>
            </div>
          </div>

          {/* Per-Page Customization (Active Sheet Override) */}
          <div className="p-3.5 rounded-xl bg-[#11192b] border border-sky-500/30 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-sky-400 shrink-0" />
                <h3 className="text-xs font-bold text-sky-300">
                  {isEn
                    ? `Current Sheet Override (${sheetIndex} / ${sheetCount})`
                    : `تخصيص الصفحة الحالية بشكل مستقل (صفحة ${sheetIndex} من ${sheetCount})`}
                </h3>
              </div>
              <span className="text-[10px] text-slate-400">
                {isEn ? 'Optional' : 'اختياري'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div>
                <label className={labelClass}>
                  {isEn ? 'Sheet Tab Name' : 'اسم تبويب الصفحة'}
                </label>
                <input
                  type="text"
                  value={activeSheet.name}
                  onChange={(e) =>
                    onUpdateSheetInfo(activeSheet.id, { name: e.target.value })
                  }
                  className={inputClass}
                />
              </div>

              <div>
                <label className={labelClass}>
                  {isEn ? 'Page Drawing Title' : 'عنوان مخطط هذه الصفحة'}
                </label>
                <input
                  type="text"
                  value={activeSheet.drawingTitle ?? ''}
                  onChange={(e) =>
                    onUpdateSheetInfo(activeSheet.id, { drawingTitle: e.target.value })
                  }
                  placeholder={sharedTb.drawingTitle}
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className={labelClass}>
                    {isEn ? 'Page Dwg No.' : 'رقم مخطط الصفحة'}
                  </label>
                  <input
                    type="text"
                    value={activeSheet.drawingNumber ?? ''}
                    onChange={(e) =>
                      onUpdateSheetInfo(activeSheet.id, { drawingNumber: e.target.value })
                    }
                    placeholder={`${sharedTb.drawingNumber}-${sheetIndex}`}
                    className={`${inputClass} px-2 font-mono-num`}
                  />
                </div>
                <div>
                  <label className={labelClass}>
                    {isEn ? 'Page No.' : 'رقم الصفحة'}
                  </label>
                  <input
                    type="text"
                    value={activeSheet.pageNumber ?? ''}
                    onChange={(e) =>
                      onUpdateSheetInfo(activeSheet.id, { pageNumber: e.target.value })
                    }
                    placeholder={`${sheetIndex} / ${sheetCount}`}
                    className={`${inputClass} px-2 font-mono-num`}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-3 bg-[#121a2b] border-t border-slate-800 flex items-center justify-between gap-2 shrink-0">
          <span className="text-[11px] text-emerald-400 font-semibold flex items-center gap-1.5">
            <Check className="w-3.5 h-3.5" />
            {isEn ? 'Auto-saved to project database' : 'يتم الحفظ التلقائي فور التعديل'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold cursor-pointer"
          >
            {isEn ? 'Done' : 'تم'}
          </button>
        </div>
      </div>
    </div>
  );
};
