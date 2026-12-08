import React, { useMemo, useState } from 'react';
import { Image as ImageIcon, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { LIBRARY_CATEGORIES } from '../library/recordBuilder';
import { sanitizeCustomSvgMarkup } from '../library/customComponents';
import { LibraryCategoryId, LibraryComponentRecord, TerminalSpec } from '../library/types';
import { AppLanguage, GenericBehavior } from '../sim/types';

interface ComponentEditorModalProps {
  open: boolean;
  lang: AppLanguage;
  initialRecord?: LibraryComponentRecord | null;
  onClose: () => void;
  onSave: (record: LibraryComponentRecord) => void;
  onDelete?: (id: string) => void;
}

const SVG_PRESET_TEMPLATES: Array<{ id: string; labelAr: string; labelEn: string; markup: string }> = [
  {
    id: 'iec_box',
    labelAr: 'كتلة IEC قياسية',
    labelEn: 'IEC Functional Box',
    markup:
      '<rect x="12" y="16" width="40" height="32" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><line x1="12" y1="26" x2="52" y2="26" stroke="currentColor" stroke-width="1.2"/>',
  },
  {
    id: 'coil_relay',
    labelAr: 'ملف مرحل / كونتاكتور',
    labelEn: 'Relay / Contactor Coil',
    markup:
      '<rect x="16" y="20" width="32" height="24" fill="none" stroke="currentColor" stroke-width="2.2"/><line x1="16" y1="44" x2="48" y2="20" stroke="currentColor" stroke-width="1.4"/>',
  },
  {
    id: 'contact_no',
    labelAr: 'ملامس مفتوح NO',
    labelEn: 'NO Contact',
    markup:
      '<line x1="32" y1="6" x2="32" y2="22" stroke="currentColor" stroke-width="2.2"/><line x1="32" y1="42" x2="32" y2="58" stroke="currentColor" stroke-width="2.2"/><line x1="32" y1="42" x2="21" y2="22" stroke="currentColor" stroke-width="2.4"/>',
  },
  {
    id: 'sensor_diamond',
    labelAr: 'حساس صناعي',
    labelEn: 'Industrial Sensor',
    markup:
      '<polygon points="32,12 52,32 32,52 12,32" fill="none" stroke="currentColor" stroke-width="2.2"/><circle cx="32" cy="32" r="5" fill="none" stroke="currentColor" stroke-width="1.8"/>',
  },
  {
    id: 'protection_trip',
    labelAr: 'وحدة حماية / قاطع',
    labelEn: 'Protection / Breaker',
    markup:
      '<rect x="14" y="16" width="36" height="32" rx="2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M 24 38 L 32 22 L 40 38" fill="none" stroke="currentColor" stroke-width="2"/>',
  },
  {
    id: 'motor_circle',
    labelAr: 'آلة / مشغل دائري',
    labelEn: 'Rotary Machine / Load',
    markup:
      '<circle cx="32" cy="32" r="17" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M 24 38 L 24 25 L 32 33 L 40 25 L 40 38" fill="none" stroke="currentColor" stroke-width="2"/>',
  },
];

export const ComponentEditorModal: React.FC<ComponentEditorModalProps> = ({
  open,
  lang,
  initialRecord,
  onClose,
  onSave,
  onDelete,
}) => {
  const isEn = lang === 'en';
  const [nameAr, setNameAr] = useState(initialRecord?.nameAr ?? '');
  const [nameEn, setNameEn] = useState(initialRecord?.nameEn ?? '');
  const [iecCode, setIecCode] = useState(initialRecord?.iecCode ?? 'K');
  const [category, setCategory] = useState<LibraryCategoryId>(initialRecord?.category ?? 'relays');
  const [subCategoryAr, setSubCategoryAr] = useState(initialRecord?.subCategoryAr ?? 'مكونات مخصصة');
  const [manufacturer, setManufacturer] = useState(initialRecord?.manufacturers?.[0]?.brand ?? 'Custom / OEM');
  const [modelNumber, setModelNumber] = useState(initialRecord?.manufacturers?.[0]?.model ?? 'MOD-100');
  const [ratedVoltage, setRatedVoltage] = useState(initialRecord?.ratedVoltage ?? '230V AC');
  const [ratedCurrent, setRatedCurrent] = useState(initialRecord?.ratedCurrent ?? '10A');
  const [ratedFrequency, setRatedFrequency] = useState(initialRecord?.ratedFrequency ?? '50/60 Hz');
  const [accentColor, setAccentColor] = useState(initialRecord?.model3d?.accentColor ?? '#38bdf8');
  const [behavior, setBehavior] = useState<GenericBehavior>(
    (initialRecord?.simDefaultParams?.genericBehavior as GenericBehavior) ?? 'pass'
  );
  const [functionAr, setFunctionAr] = useState(initialRecord?.functionAr ?? '');
  const [customSvgMarkup, setCustomSvgMarkup] = useState(
    initialRecord?.customSvgMarkup ?? SVG_PRESET_TEMPLATES[0].markup
  );
  const [referencePhotoUrl, setReferencePhotoUrl] = useState(initialRecord?.referencePhotoUrl ?? '');
  const [terminals, setTerminals] = useState<TerminalSpec[]>(
    initialRecord?.terminals?.length
      ? initialRecord.terminals
      : [
          { id: '1', label: '1', roleAr: 'مدخل 1', kind: 'power' },
          { id: '2', label: '2', roleAr: 'مخرج 2', kind: 'power' },
        ]
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const safeSvgPreview = useMemo(() => sanitizeCustomSvgMarkup(customSvgMarkup), [customSvgMarkup]);

  if (!open) return null;

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 1_500_000) {
      setErrorMsg(isEn ? 'Image must be smaller than 1.5 MB.' : 'يجب أن يكون حجم الصورة أقل من 1.5 ميجابايت.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReferencePhotoUrl(reader.result);
        setErrorMsg(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddTerminal = () => {
    const idx = terminals.length + 1;
    setTerminals((prev) => [
      ...prev,
      { id: `T${idx}`, label: `${idx}`, roleAr: `طرف ${idx}`, kind: 'control' },
    ]);
  };

  const handleUpdateTerminal = (index: number, patch: Partial<TerminalSpec>) => {
    setTerminals((prev) => prev.map((t, i) => (i === index ? { ...t, ...patch } : t)));
  };

  const handleRemoveTerminal = (index: number) => {
    if (terminals.length <= 1) return;
    setTerminals((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim() && !nameEn.trim()) {
      setErrorMsg(isEn ? 'Please enter a component name.' : 'يرجى إدخال اسم المكون الكهربائي.');
      return;
    }

    const cleanNameAr = nameAr.trim() || nameEn.trim();
    const cleanNameEn = nameEn.trim() || nameAr.trim();
    const cleanCode = (iecCode.trim() || 'K').toUpperCase().slice(0, 6);
    const id = initialRecord?.isCustom
      ? initialRecord.id
      : `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

    const record: LibraryComponentRecord = {
      id,
      nameAr: cleanNameAr,
      nameEn: cleanNameEn,
      iecCode: cleanCode,
      category,
      subCategoryAr: subCategoryAr.trim() || 'مكونات مخصصة',
      iecSymbolKind: 'custom',
      model3d: {
        archetype: initialRecord?.model3d?.archetype ?? 'relay_socket',
        accentColor,
        bodyColor: '#1e293b',
        poles: Math.max(1, Math.floor(terminals.length / 2)),
        dinMountable: true,
        hasCutaway: false,
        cutawayNoteAr: 'مكون هندسي مخصص من إنشاء المستخدم.',
      },
      terminals: terminals.map((t, idx) => ({
        id: t.id.trim() || `T${idx + 1}`,
        label: t.label.trim() || `${idx + 1}`,
        roleAr: t.roleAr.trim() || `طرف ${idx + 1}`,
        kind: t.kind,
      })),
      ratedVoltage: ratedVoltage.trim() || '230V AC',
      voltageGroup: ratedVoltage.includes('24') ? '24VDC' : ratedVoltage.includes('400') ? '400VAC' : '230VAC',
      ratedCurrent: ratedCurrent.trim() || '10A',
      currentGroup: 'CONTROL',
      ratedFrequency: ratedFrequency.trim() || '50/60 Hz',
      functionAr:
        functionAr.trim() ||
        `مكون مخصص "${cleanNameAr}" (${cleanNameEn}) قابل للتوصيل والمحاكاة في ELAPPRO.`,
      operatingPrincipleAr: `يعمل بنموذج المحاكاة السلوكي (${behavior}) عبر أطراف التوصيل المعرفة (${terminals.map((t) => t.label).join(', ')}).`,
      wiringDiagramAr: `أطراف التوصيل: ${terminals.map((t) => `${t.label} (${t.roleAr})`).join('، ')}`,
      practicalExamplesAr: ['دوائر التحكم الصناعي المخصصة', 'تخصيص لوحات الكهرباء'],
      commonFaultsAr: ['تحقق من مطابقة الجهد المقنن قبل التوصيل'],
      inspectionMethodAr: 'فحص الأطراف والاستمرارية في وضع المحاكاة.',
      simulatorTestGuideAr: 'أضف المكون إلى مساحة الرسم 2D ووصل أطرافه بالأسلاك ثم شغّل المحاكاة.',
      manufacturers: [
        {
          brand: manufacturer.trim() || 'Custom / OEM',
          series: 'User Library',
          model: modelNumber.trim() || 'CUSTOM-1',
          voltageOptions: [ratedVoltage.trim() || '230V AC'],
          currentOptions: [ratedCurrent.trim() || '10A'],
        },
      ],
      technicalSpecs: [
        { labelAr: 'الرمز القياسي (IEC)', value: cleanCode },
        { labelAr: 'الجهد المقنن', value: ratedVoltage.trim() || '230V AC' },
        { labelAr: 'التيار المقنن', value: ratedCurrent.trim() || '10A' },
        { labelAr: 'التردد', value: ratedFrequency.trim() || '50/60 Hz' },
        { labelAr: 'نموذج المحاكاة', value: behavior },
      ],
      operatingLimitsAr: 'مكون مخصص محفوظ محلياً داخل مكتبة ELAPPRO.',
      simulationStatus: 'behavioral_model',
      simType: 'generic_symbol',
      simDefaultParams: {
        genericBehavior: behavior,
        customSvgMarkup: safeSvgPreview,
        manufacturer: manufacturer.trim(),
        modelNumber: modelNumber.trim(),
        ratedVoltage: parseFloat(ratedVoltage) || 230,
        ratedCurrent: parseFloat(ratedCurrent) || 10,
        referencePhotoUrl: referencePhotoUrl.trim() || undefined,
      },
      customSvgMarkup: safeSvgPreview,
      referencePhotoUrl: referencePhotoUrl.trim() || undefined,
      isCustom: true,
    };

    onSave(record);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5">
      <div className="w-full max-w-4xl max-h-[92vh] bg-[#0f172a] border border-slate-700/80 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-[#0b1120] border-b border-slate-800 flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-100">
              {initialRecord?.isCustom
                ? isEn
                  ? 'Edit Custom Electrical Component'
                  : 'تعديل مكون كهربائي مخصص'
                : isEn
                  ? 'Component Editor — Create New 2D Symbol'
                  : 'محرر المكونات — إنشاء رمز كهربائي 2D جديد'}
            </h2>
            <p className="text-xs text-slate-400">
              {isEn
                ? 'Design a pure 2D vector SVG symbol, define real connectable terminals, set electrical specs, and save permanently to your library.'
                : 'صمّم رمز SVG ثنائي الأبعاد، حدد أطراف التوصيل والخصائص الكهربائية وسلوك المحاكاة، واحفظه بشكل دائم في المكتبة.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-red-950/60 border border-red-700 text-red-200 text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Left Column: Live 2D SVG Vector Preview + SVG Markup Editor */}
            <div className="lg:col-span-5 space-y-3">
              <div className="p-4 rounded-xl bg-[#090e1a] border border-slate-800 flex flex-col items-center">
                <div className="text-[11px] font-bold text-slate-400 mb-2 self-start">
                  {isEn ? 'Live 2D Vector Preview (64×64 SVG)' : 'معاينة مباشرة للرمز 2D (Vector SVG)'}
                </div>
                <svg viewBox="0 0 64 64" className="w-36 h-36 bg-[#0d1526] rounded-xl border border-slate-700/80">
                  <line x1={32} y1={0} x2={32} y2={64} stroke="#1e293b" strokeWidth={0.7} strokeDasharray="2 3" />
                  <line x1={0} y1={32} x2={64} y2={32} stroke="#1e293b" strokeWidth={0.7} strokeDasharray="2 3" />
                  <g color={accentColor} stroke={accentColor} fill="none" dangerouslySetInnerHTML={{ __html: safeSvgPreview }} />
                  <text x={60} y={11} textAnchor="end" fill="#94a3b8" fontSize={7.5} fontWeight={700} fontFamily="JetBrains Mono, monospace">
                    {(iecCode || 'K').slice(0, 5)}
                  </text>
                </svg>

                {/* Accent Color Swatches */}
                <div className="flex items-center gap-2 mt-3">
                  {['#38bdf8', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#ec4899', '#f8fafc'].map((col) => (
                    <button
                      key={col}
                      type="button"
                      onClick={() => setAccentColor(col)}
                      className={`w-5 h-5 rounded-full border-2 cursor-pointer ${
                        accentColor === col ? 'border-white scale-110' : 'border-slate-700'
                      }`}
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
              </div>

              {/* Vector Template Presets */}
              <div>
                <div className="text-xs font-semibold text-slate-300 mb-1.5">
                  {isEn ? 'Vector Symbol Presets' : 'قوالب رموز IEC جاهزة'}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  {SVG_PRESET_TEMPLATES.map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => setCustomSvgMarkup(tpl.markup)}
                      className="px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 border border-slate-700 text-[11px] text-slate-200 text-start cursor-pointer truncate"
                    >
                      {isEn ? tpl.labelEn : tpl.labelAr}
                    </button>
                  ))}
                </div>
              </div>

              {/* Raw Safe SVG Editor */}
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {isEn ? 'SVG Vector Markup (viewBox 0 0 64 64)' : 'كود الرسم المتجهي SVG (أبعاد 64×64)'}
                </label>
                <textarea
                  rows={4}
                  value={customSvgMarkup}
                  onChange={(e) => setCustomSvgMarkup(e.target.value)}
                  className="w-full bg-[#090e18] border border-slate-700 rounded-lg p-2 text-[11px] font-mono text-sky-300 focus:outline-none focus:border-sky-500"
                  dir="ltr"
                />
              </div>

              {/* Optional Real Reference Photo (Strictly Datasheet ONLY) */}
              <div className="p-3 rounded-xl bg-slate-900/70 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-200">
                    <ImageIcon className="w-3.5 h-3.5 text-amber-400" />
                    <span>{isEn ? 'Real Reference Photo (Datasheet Only)' : 'صورة مرجعية حقيقية (تظهر بالتفاصيل فقط)'}</span>
                  </div>
                  {referencePhotoUrl && (
                    <button
                      type="button"
                      onClick={() => setReferencePhotoUrl('')}
                      className="text-[11px] text-red-400 hover:underline cursor-pointer"
                    >
                      {isEn ? 'Remove' : 'إزالة'}
                    </button>
                  )}
                </div>
                <p className="text-[10.5px] text-slate-400">
                  {isEn
                    ? 'Never placed on the 2D schematic canvas — used exclusively for educational identification in the library datasheet.'
                    : 'لا توضع أبداً على صفحة الرسم 2D — تُعرض فقط كمرجع تعليمي داخل نافذة تفاصيل المكون.'}
                </p>
                <div className="flex items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 cursor-pointer">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Upload Photo' : 'رفع صورة'}</span>
                    <input type="file" accept="image/*" onChange={handlePhotoUpload} className="hidden" />
                  </label>
                  <input
                    type="url"
                    value={referencePhotoUrl.startsWith('data:') ? '' : referencePhotoUrl}
                    onChange={(e) => setReferencePhotoUrl(e.target.value)}
                    placeholder="https://..."
                    className="flex-1 bg-[#090e18] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                    dir="ltr"
                  />
                </div>
                {referencePhotoUrl && (
                  <img
                    src={referencePhotoUrl}
                    alt="Reference preview"
                    className="w-full h-24 object-contain rounded-lg bg-black/40 border border-slate-800"
                  />
                )}
              </div>
            </div>

            {/* Right Column: Engineering Identity, Specs, Simulation Model & Terminals */}
            <div className="lg:col-span-7 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {isEn ? 'Arabic Name' : 'الاسم بالعربية *'}
                  </label>
                  <input
                    type="text"
                    value={nameAr}
                    onChange={(e) => setNameAr(e.target.value)}
                    placeholder="مثال: مرحل حماية حراري ذكي"
                    className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {isEn ? 'English Name' : 'الاسم بالإنجليزية'}
                  </label>
                  <input
                    type="text"
                    value={nameEn}
                    onChange={(e) => setNameEn(e.target.value)}
                    placeholder="Smart Protection Relay"
                    className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-3 py-2 text-xs text-slate-100 focus:outline-none focus:border-sky-500"
                    dir="ltr"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {isEn ? 'IEC Code' : 'الرمز الهندسي IEC'}
                  </label>
                  <input
                    type="text"
                    value={iecCode}
                    onChange={(e) => setIecCode(e.target.value.toUpperCase())}
                    placeholder="KM / QF / B"
                    className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-3 py-2 text-xs font-mono text-sky-300"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {isEn ? 'Category' : 'التصنيف الهندسي'}
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as LibraryCategoryId)}
                    className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-slate-100"
                  >
                    {LIBRARY_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        {isEn ? c.nameEn : c.nameAr}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-span-2 sm:col-span-1">
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {isEn ? 'Simulation Model' : 'سلوك المحاكاة'}
                  </label>
                  <select
                    value={behavior}
                    onChange={(e) => setBehavior(e.target.value as GenericBehavior)}
                    className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2.5 py-2 text-xs text-emerald-300 font-semibold"
                  >
                    <option value="pass">{isEn ? 'Pass / Breaker / Bus' : 'ممرر قدرة / قاطع'}</option>
                    <option value="switch_no">{isEn ? 'NO Switch / Contact' : 'مفتاح / ملامس مفتوح NO'}</option>
                    <option value="switch_nc">{isEn ? 'NC Switch / Contact' : 'مفتاح / ملامس مغلق NC'}</option>
                    <option value="coil">{isEn ? 'Relay / Contactor Coil' : 'ملف ريلاي / كونتاكتور'}</option>
                    <option value="load">{isEn ? 'Electrical Load / Indicator' : 'حمل كهربائي / مؤشر'}</option>
                    <option value="sensor">{isEn ? 'Industrial Sensor' : 'حساس صناعي'}</option>
                    <option value="meter">{isEn ? 'Voltage Meter' : 'جهاز قياس جهد'}</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {isEn ? 'Manufacturer' : 'الشركة المصنعة'}
                  </label>
                  <input
                    type="text"
                    value={manufacturer}
                    onChange={(e) => setManufacturer(e.target.value)}
                    placeholder="Schneider / Siemens / ABB"
                    className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {isEn ? 'Model Number' : 'رقم الموديل'}
                  </label>
                  <input
                    type="text"
                    value={modelNumber}
                    onChange={(e) => setModelNumber(e.target.value)}
                    placeholder="LC1D25M7"
                    className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {isEn ? 'Sub-Group' : 'المجموعة الفرعية'}
                  </label>
                  <input
                    type="text"
                    value={subCategoryAr}
                    onChange={(e) => setSubCategoryAr(e.target.value)}
                    className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-100"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {isEn ? 'Rated Voltage' : 'الجهد المقنن'}
                  </label>
                  <input
                    type="text"
                    value={ratedVoltage}
                    onChange={(e) => setRatedVoltage(e.target.value)}
                    placeholder="230V AC / 24V DC"
                    className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {isEn ? 'Rated Current' : 'التيار المقنن'}
                  </label>
                  <input
                    type="text"
                    value={ratedCurrent}
                    onChange={(e) => setRatedCurrent(e.target.value)}
                    placeholder="16A / 25A"
                    className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100"
                    dir="ltr"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    {isEn ? 'Frequency' : 'التردد'}
                  </label>
                  <input
                    type="text"
                    value={ratedFrequency}
                    onChange={(e) => setRatedFrequency(e.target.value)}
                    placeholder="50/60 Hz"
                    className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs font-mono text-slate-100"
                    dir="ltr"
                  />
                </div>
              </div>

              {/* Editable Terminals Builder */}
              <div className="p-3.5 rounded-xl bg-[#0b1120] border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-200">
                    {isEn ? `Connectable Terminals (${terminals.length})` : `أطراف التوصيل الحقيقية (${terminals.length})`}
                  </span>
                  <button
                    type="button"
                    onClick={handleAddTerminal}
                    disabled={terminals.length >= 8}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-600 hover:bg-sky-500 disabled:opacity-40 text-white text-[11px] font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Add Pin' : 'إضافة طرف'}</span>
                  </button>
                </div>

                <div className="space-y-1.5 max-h-44 overflow-y-auto">
                  {terminals.map((t, i) => (
                    <div key={`${t.id}-${i}`} className="grid grid-cols-12 gap-1.5 items-center">
                      <input
                        type="text"
                        value={t.label}
                        onChange={(e) => handleUpdateTerminal(i, { label: e.target.value, id: e.target.value || `T${i + 1}` })}
                        placeholder="A1"
                        className="col-span-3 bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs font-mono text-sky-300"
                        dir="ltr"
                      />
                      <input
                        type="text"
                        value={t.roleAr}
                        onChange={(e) => handleUpdateTerminal(i, { roleAr: e.target.value })}
                        placeholder="وظيفة الطرف"
                        className="col-span-4 bg-[#090e18] border border-slate-700 rounded px-2 py-1 text-xs text-slate-200"
                      />
                      <select
                        value={t.kind}
                        onChange={(e) => handleUpdateTerminal(i, { kind: e.target.value as TerminalSpec['kind'] })}
                        className="col-span-4 bg-[#090e18] border border-slate-700 rounded px-1.5 py-1 text-[11px] text-slate-200"
                      >
                        <option value="power">{isEn ? 'Power' : 'قدرة'}</option>
                        <option value="control">{isEn ? 'Control' : 'تحكم'}</option>
                        <option value="signal">{isEn ? 'Signal' : 'إشارة'}</option>
                        <option value="earth">{isEn ? 'Earth PE' : 'تأريض PE'}</option>
                        <option value="comm">{isEn ? 'Comm' : 'اتصال'}</option>
                        <option value="pneumatic">{isEn ? 'Pneumatic' : 'هوائي'}</option>
                      </select>
                      <button
                        type="button"
                        onClick={() => handleRemoveTerminal(i)}
                        disabled={terminals.length <= 1}
                        className="col-span-1 p-1 rounded text-red-400 hover:bg-red-950/60 disabled:opacity-30 cursor-pointer flex justify-center"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  {isEn ? 'Engineering Description' : 'الوصف الهندسي والوظيفة'}
                </label>
                <textarea
                  rows={2}
                  value={functionAr}
                  onChange={(e) => setFunctionAr(e.target.value)}
                  placeholder="وصف مختصر لوظيفة المكون..."
                  className="w-full bg-[#090e18] border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-100"
                />
              </div>
            </div>
          </div>

          {/* Footer Buttons */}
          <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-2">
            <div>
              {initialRecord?.isCustom && onDelete && (
                <button
                  type="button"
                  onClick={() => {
                    onDelete(initialRecord.id);
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-950/70 hover:bg-red-900 border border-red-700 text-red-200 text-xs font-bold cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Delete Custom Component' : 'حذف المكون المخصص'}</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold cursor-pointer"
              >
                {isEn ? 'Cancel' : 'إلغاء'}
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-5 py-2 rounded-lg bg-sky-600 hover:bg-sky-500 text-white text-xs font-bold cursor-pointer"
              >
                <Save className="w-4 h-4" />
                <span>{isEn ? 'Save to Library' : 'حفظ في المكتبة'}</span>
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
