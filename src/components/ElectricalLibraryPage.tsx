import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Cpu,
  Edit3,
  Filter,
  GitCompareArrows,
  Image as ImageIcon,
  Layers,
  Moon,
  Plus,
  PlusCircle,
  Search,
  Star,
  Sun,
  Trash2,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import {
  CUSTOM_LIBRARY_CHANGED_EVENT,
  saveComponentReferencePhoto,
} from '../library/customComponents';
import {
  getAllLibraryComponentsWithCustom,
  getCategoryCounts,
  LIBRARY_CATEGORIES,
  searchLibrary,
} from '../library/database';
import {
  CurrentFilterGroup,
  LibraryCategoryId,
  LibraryComponentRecord,
  SimulationSupportLevel,
  VoltageFilterGroup,
} from '../library/types';
import { AppLanguage, CanvasTheme, DrawingStandard } from '../sim/types';
import { LibraryThumbnail } from './LibraryThumbnail';
import { ElapproLogoMark } from './ElapproLogo';

interface ElectricalLibraryPageProps {
  initialRecordId?: string | null;
  standard: DrawingStandard;
  canvasTheme: CanvasTheme;
  lang: AppLanguage;
  onChangeStandard: (std: DrawingStandard) => void;
  onChangeCanvasTheme: (theme: CanvasTheme) => void;
  onBackToLab: () => void;
  onOpenComponentEditor?: (record?: LibraryComponentRecord | null) => void;
  onAddToLab: (
    record: LibraryComponentRecord,
    customConfig?: { voltage?: string; model?: string }
  ) => void;
}

const FAVORITES_KEY = 'eng_mohammad_sim_favorites_v1';

const VOLTAGE_OPTIONS: Array<{ id: VoltageFilterGroup | 'all'; labelAr: string; labelEn: string }> = [
  { id: 'all', labelAr: 'كل الجهود', labelEn: 'All Voltages' },
  { id: '24VDC', labelAr: '24V DC', labelEn: '24V DC' },
  { id: '230VAC', labelAr: '230V AC', labelEn: '230V AC' },
  { id: '400VAC', labelAr: '400V 3~', labelEn: '400V 3~' },
  { id: 'MV_HV', labelAr: 'جهد متوسط/عالي', labelEn: 'MV / HV' },
  { id: 'LOW_ELECTRONIC', labelAr: 'إلكتروني', labelEn: 'Electronic' },
  { id: 'PNEUMATIC_MECH', labelAr: 'هوائي/ميكانيكي', labelEn: 'Pneumatic / Mech' },
];

const CURRENT_OPTIONS: Array<{ id: CurrentFilterGroup | 'all'; labelAr: string; labelEn: string }> = [
  { id: 'all', labelAr: 'كل التيارات', labelEn: 'All Currents' },
  { id: 'SIGNAL', labelAr: 'إشارة (≤2A)', labelEn: 'Signal (≤2A)' },
  { id: 'CONTROL', labelAr: 'تحكم (2-16A)', labelEn: 'Control (2-16A)' },
  { id: 'POWER', labelAr: 'قوى (16-100A)', labelEn: 'Power (16-100A)' },
  { id: 'HEAVY', labelAr: 'ثقيل (>100A)', labelEn: 'Heavy (>100A)' },
];

export const ElectricalLibraryPage: React.FC<ElectricalLibraryPageProps> = ({
  initialRecordId,
  standard,
  canvasTheme,
  lang,
  onChangeStandard,
  onChangeCanvasTheme,
  onBackToLab,
  onOpenComponentEditor,
  onAddToLab,
}) => {
  const isEn = lang === 'en';
  const [customVersion, setCustomVersion] = useState(0);
  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<LibraryCategoryId | 'all'>('all');
  const [voltageFilter, setVoltageFilter] = useState<VoltageFilterGroup | 'all'>('all');
  const [currentFilter, setCurrentFilter] = useState<CurrentFilterGroup | 'all'>('all');
  const [simFilter, setSimFilter] = useState<SimulationSupportLevel | 'all'>('all');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  useEffect(() => {
    const onCustomChange = () => setCustomVersion((v) => v + 1);
    window.addEventListener(CUSTOM_LIBRARY_CHANGED_EVENT, onCustomChange);
    return () => window.removeEventListener(CUSTOM_LIBRARY_CHANGED_EVENT, onCustomChange);
  }, []);

  const allComponents = useMemo(
    () => getAllLibraryComponentsWithCustom(),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [customVersion]
  );

  const libraryById = useMemo(() => {
    const m: Record<string, LibraryComponentRecord> = {};
    for (const c of allComponents) m[c.id] = c;
    return m;
  }, [allComponents]);

  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      if (raw) return new Set(JSON.parse(raw) as string[]);
    } catch {
      // ignore
    }
    return new Set<string>(['cnt-3p', 'sw-pb-no', 'prot-mcb', 'plc-compact']);
  });

  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [compareOpen, setCompareOpen] = useState(false);

  const [activeRecordId, setActiveRecordId] = useState<string>(
    initialRecordId && libraryById[initialRecordId]
      ? initialRecordId
      : allComponents[0].id
  );
  const [mobileDetailOpen, setMobileDetailOpen] = useState(Boolean(initialRecordId));

  const [selectedBrandIdx, setSelectedBrandIdx] = useState(0);
  const [selectedVoltageOpt, setSelectedVoltageOpt] = useState<string>('');
  const [detailTab, setDetailTab] = useState<'overview' | 'terminals' | 'specs' | 'faults'>('overview');

  const categoryCounts = useMemo(() => getCategoryCounts(allComponents), [allComponents]);

  const filteredItems = useMemo(
    () =>
      searchLibrary(
        {
          query,
          category: selectedCategory,
          voltage: voltageFilter,
          current: currentFilter,
          simStatus: simFilter,
          onlyFavorites,
          favoriteIds,
        },
        allComponents
      ),
    [query, selectedCategory, voltageFilter, currentFilter, simFilter, onlyFavorites, favoriteIds, allComponents]
  );

  const activeRecord: LibraryComponentRecord =
    libraryById[activeRecordId] ?? filteredItems[0] ?? allComponents[0];

  const activeManufacturer =
    activeRecord.manufacturers[selectedBrandIdx] ?? activeRecord.manufacturers[0];

  const handleUploadReferencePhoto = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        saveComponentReferencePhoto(activeRecord.id, reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSelectRecord = (rec: LibraryComponentRecord) => {
    setActiveRecordId(rec.id);
    setSelectedBrandIdx(0);
    setSelectedVoltageOpt(rec.manufacturers[0]?.voltageOptions[0] ?? rec.ratedVoltage);
    setMobileDetailOpen(true);
  };

  const toggleFavorite = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      try {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(Array.from(next)));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const toggleCompare = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    setCompareIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const renderDetailContent = () => {
    const catMeta = LIBRARY_CATEGORIES.find((c) => c.id === activeRecord.category);
    const isFav = favoriteIds.has(activeRecord.id);
    const isCmp = compareIds.includes(activeRecord.id);

    return (
      <div className="flex flex-col h-full bg-[#0d1524]">
        {/* Pure 2D Vector Engineering Symbol Sheet Preview (ZERO 3D!) */}
        <div className="p-3 border-b border-slate-800/90 shrink-0">
          <div
            className={`relative rounded-xl border p-4 flex flex-col items-center justify-center ${
              canvasTheme === 'light'
                ? 'bg-white border-slate-300 text-slate-900'
                : 'bg-[#080e1a] border-slate-800 text-slate-100'
            }`}
          >
            <div className="w-full flex items-center justify-between text-[10.5px] font-mono-num mb-2">
              <span className={canvasTheme === 'light' ? 'text-slate-600 font-bold' : 'text-sky-400 font-bold'}>
                {standard === 'IEC' ? 'IEC 60617 / IEC 81346' : 'ANSI / IEEE Standard'}
              </span>
              <span className={canvasTheme === 'light' ? 'text-slate-500' : 'text-slate-400'}>
                CODE: {activeRecord.iecCode}
              </span>
            </div>
            <LibraryThumbnail
              record={activeRecord}
              standard={standard}
              theme={canvasTheme}
              className="w-36 h-36"
              showCode={false}
            />
            <div className="mt-2 text-center">
              <div className={`text-xs font-mono-num font-bold ${canvasTheme === 'light' ? 'text-slate-800' : 'text-slate-200'}`}>
                {activeRecord.nameEn}
              </div>
              <div className={`text-[10.5px] ${canvasTheme === 'light' ? 'text-slate-500' : 'text-slate-400'}`}>
                {isEn
                  ? `${activeRecord.terminals.length} Connectable Terminals · 2D Vector Schematic Symbol`
                  : `${activeRecord.terminals.length} أطراف توصيل قياسية · رمز كهربائي هندسي 2D`}
              </div>
            </div>
          </div>
        </div>

        {/* Title, Quick Actions & Tabs */}
        <div className="p-3.5 border-b border-slate-800/90 space-y-2.5 shrink-0">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded bg-sky-950/90 border border-sky-700/60 text-sky-300">
                  {activeRecord.iecCode}
                </span>
                <span className="text-[11px] text-slate-400">
                  {isEn ? catMeta?.nameEn : catMeta?.nameAr}
                </span>
              </div>
              <h2 className="text-base font-bold text-white mt-1 leading-snug">
                {isEn ? activeRecord.nameEn : activeRecord.nameAr}
              </h2>
              <div className="text-xs font-mono-num text-slate-400">
                {isEn ? activeRecord.nameAr : activeRecord.nameEn}
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {activeRecord.isCustom && onOpenComponentEditor && (
                <button
                  type="button"
                  onClick={() => onOpenComponentEditor(activeRecord)}
                  className="p-2 rounded-lg border bg-emerald-600/20 border-emerald-500/60 text-emerald-300 hover:bg-emerald-600/35 transition-colors cursor-pointer"
                  title={isEn ? 'Edit Custom Component' : 'تعديل المكون المخصص'}
                >
                  <Edit3 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={(e) => toggleFavorite(activeRecord.id, e)}
                className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                  isFav
                    ? 'bg-amber-500/20 border-amber-400/70 text-amber-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-amber-300'
                }`}
                title={isEn ? 'Favorite' : 'المفضلة'}
              >
                <Star className={`w-4 h-4 ${isFav ? 'fill-amber-400' : ''}`} />
              </button>
              <button
                type="button"
                onClick={(e) => toggleCompare(activeRecord.id, e)}
                className={`p-2 rounded-lg border transition-colors cursor-pointer ${
                  isCmp
                    ? 'bg-sky-500/20 border-sky-400 text-sky-300'
                    : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-sky-300'
                }`}
                title={isEn ? 'Compare' : 'إضافة للمقارنة'}
              >
                <GitCompareArrows className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 1-Click Add to Schematic for EVERY SINGLE COMPONENT in all 20 categories! */}
          <button
            type="button"
            onClick={() =>
              onAddToLab(activeRecord, {
                voltage: selectedVoltageOpt || activeRecord.ratedVoltage,
                model: activeManufacturer?.model,
              })
            }
            className="w-full py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer shadow"
          >
            <PlusCircle className="w-4 h-4" />
            <span>
              {isEn
                ? 'Insert 2D Symbol into Active Schematic'
                : 'إدراج الرمز الكهربائي 2D في المخطط'}
            </span>
          </button>

          {/* Detail Sub-Tabs */}
          <div className="grid grid-cols-4 gap-1 bg-[#090f1b] p-1 rounded-lg border border-slate-800">
            {(
              [
                { id: 'overview', label: isEn ? 'Overview' : 'نظرة عامة' },
                { id: 'terminals', label: isEn ? 'Terminals' : 'الأطراف' },
                { id: 'specs', label: isEn ? 'Specs' : 'المواصفات' },
                { id: 'faults', label: isEn ? 'Faults' : 'الأعطال' },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setDetailTab(t.id)}
                className={`py-1.5 rounded text-[11px] font-bold transition-colors cursor-pointer ${
                  detailTab === t.id
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Technical Datasheet Body */}
        <div className="flex-1 overflow-y-auto p-3.5 space-y-4 text-xs leading-relaxed">
          {detailTab === 'overview' && (
            <>
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded-lg bg-[#111b2e] border border-slate-800">
                  <div className="text-[10px] text-slate-400">{isEn ? 'Voltage' : 'الجهد المقنن'}</div>
                  <div className="font-mono-num text-[11px] font-bold text-sky-300 mt-0.5">
                    {activeRecord.ratedVoltage}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#111b2e] border border-slate-800">
                  <div className="text-[10px] text-slate-400">{isEn ? 'Current' : 'التيار المقنن'}</div>
                  <div className="font-mono-num text-[11px] font-bold text-emerald-300 mt-0.5">
                    {activeRecord.ratedCurrent}
                  </div>
                </div>
                <div className="p-2.5 rounded-lg bg-[#111b2e] border border-slate-800">
                  <div className="text-[10px] text-slate-400">{isEn ? 'Frequency' : 'التردد'}</div>
                  <div className="font-mono-num text-[11px] font-bold text-amber-300 mt-0.5">
                    {activeRecord.ratedFrequency}
                  </div>
                </div>
              </div>

              <section className="space-y-1">
                <h4 className="font-bold text-slate-200">
                  {isEn ? 'Engineering Function' : 'الوظيفة الهندسية'}
                </h4>
                <p className="text-slate-300">{activeRecord.functionAr}</p>
              </section>

              <section className="space-y-1">
                <h4 className="font-bold text-slate-200">
                  {isEn ? 'Operating Principle' : 'مبدأ العمل الكهربائي'}
                </h4>
                <p className="text-slate-300">{activeRecord.operatingPrincipleAr}</p>
              </section>

              <section className="space-y-1.5">
                <h4 className="font-bold text-slate-200">
                  {isEn ? 'Industrial Applications' : 'أمثلة التطبيق العملي'}
                </h4>
                <ul className="space-y-1 text-slate-300 list-disc list-inside">
                  {activeRecord.practicalExamplesAr.map((ex, i) => (
                    <li key={i}>{ex}</li>
                  ))}
                </ul>
              </section>

              {/* Datasheet-Only Real Component Reference Photo (strictly never placed on 2D schematic canvas) */}
              <section className="p-2.5 rounded-xl bg-[#101828] border border-slate-800 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-bold text-slate-200 text-[11.5px]">
                    <ImageIcon className="w-3.5 h-3.5 text-sky-400" />
                    <span>
                      {isEn ? 'Real Device Reference Photo' : 'صورة مرجعية حقيقية للقطعة'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1">
                    <label className="px-2 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-[10.5px] font-bold text-sky-300 flex items-center gap-1 cursor-pointer">
                      <Upload className="w-3 h-3" />
                      <span>{activeRecord.referencePhotoUrl ? (isEn ? 'Replace' : 'استبدال') : (isEn ? 'Upload' : 'رفع صورة')}</span>
                      <input
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0];
                          if (f) handleUploadReferencePhoto(f);
                          e.currentTarget.value = '';
                        }}
                      />
                    </label>
                    {activeRecord.referencePhotoUrl && (
                      <button
                        type="button"
                        onClick={() => saveComponentReferencePhoto(activeRecord.id, null)}
                        className="p-1 rounded-md bg-red-950/50 hover:bg-red-900/60 border border-red-800/50 text-red-300 cursor-pointer"
                        title={isEn ? 'Remove photo' : 'إزالة الصورة'}
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
                {activeRecord.referencePhotoUrl ? (
                  <img
                    src={activeRecord.referencePhotoUrl}
                    alt={activeRecord.nameEn}
                    className="w-full max-h-44 object-contain rounded-lg bg-[#080d17] border border-slate-800 p-1.5"
                  />
                ) : (
                  <div className="p-3 rounded-lg border border-dashed border-slate-700/80 bg-[#080d17]/70 text-center text-[11px] text-slate-400">
                    {isEn
                      ? 'Optional real-world photo for field identification & training.'
                      : 'يمكنك إرفاق صورة حقيقية للقطعة للتعرف العملي داخل صفحة التفاصيل فقط.'}
                  </div>
                )}
                <div className="text-[10px] text-amber-300/80">
                  {isEn
                    ? 'Educational reference only — never placed onto the 2D IEC/ANSI drawing sheet.'
                    : 'صورة مرجعية تعليمية فقط — لا تُوضع مطلقاً على مخطط الرسم الكهربائي 2D.'}
                </div>
              </section>
            </>
          )}

          {detailTab === 'terminals' && (
            <>
              <section className="space-y-2">
                <h4 className="font-bold text-slate-200">
                  {isEn ? 'Standard Terminal Map (Editable on Sheet)' : 'جدول أطراف التوصيل القياسية (قابلة للتعديل في المخطط)'}
                </h4>
                <div className="rounded-lg border border-slate-800 overflow-hidden">
                  {activeRecord.terminals.map((term, idx) => (
                    <div
                      key={`${term.id}-${idx}`}
                      className="flex items-center justify-between gap-2 px-3 py-2 bg-[#111b2e] border-b last:border-b-0 border-slate-800/80"
                    >
                      <div className="flex items-center gap-2">
                        <span className="font-mono-num text-[11px] font-bold px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-sky-300">
                          {term.label}
                        </span>
                        <span className="text-slate-200">{term.roleAr}</span>
                      </div>
                      <span className="font-mono-num text-[10px] uppercase text-slate-400">
                        {term.kind}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="space-y-1">
                <h4 className="font-bold text-slate-200">
                  {isEn ? 'Standard Wiring Notes' : 'إرشادات التوصيل في المخططات'}
                </h4>
                <p className="text-slate-300 bg-[#111b2e] p-2.5 rounded-lg border border-slate-800">
                  {activeRecord.wiringDiagramAr}
                </p>
              </section>

              <section className="space-y-1">
                <h4 className="font-bold text-emerald-300">
                  {isEn ? 'Simulation Verification' : 'طريقة الاختبار داخل المحاكي'}
                </h4>
                <p className="text-slate-300 bg-emerald-950/20 p-2.5 rounded-lg border border-emerald-800/40">
                  {activeRecord.simulatorTestGuideAr}
                </p>
              </section>
            </>
          )}

          {detailTab === 'specs' && (
            <>
              <section className="space-y-2">
                <h4 className="font-bold text-slate-200">
                  {isEn ? 'Manufacturer Series & Configurable Ratings' : 'سلاسل الشركات والموديلات القياسية'}
                </h4>
                <div className="grid grid-cols-1 gap-1.5">
                  {activeRecord.manufacturers.map((m, idx) => (
                    <button
                      key={`${m.brand}-${m.model}`}
                      type="button"
                      onClick={() => {
                        setSelectedBrandIdx(idx);
                        setSelectedVoltageOpt(m.voltageOptions[0] ?? activeRecord.ratedVoltage);
                      }}
                      className={`text-start p-2.5 rounded-lg border transition-colors cursor-pointer ${
                        selectedBrandIdx === idx
                          ? 'bg-sky-950/50 border-sky-500/80 text-white'
                          : 'bg-[#111b2e] border-slate-800 text-slate-300 hover:border-slate-700'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-xs">{m.brand}</span>
                        <span className="font-mono-num text-[11px] text-sky-300">{m.model}</span>
                      </div>
                      <div className="text-[11px] text-slate-400 mt-0.5">
                        Series: {m.series}
                      </div>
                    </button>
                  ))}
                </div>

                {activeManufacturer && (
                  <div className="p-2.5 rounded-lg bg-[#090f1b] border border-slate-800 space-y-2">
                    <div className="text-[11px] text-slate-400 font-semibold">
                      {isEn ? 'Select Rating Before Inserting:' : 'اختر جهد التشغيل عند الإدراج:'}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {activeManufacturer.voltageOptions.map((v) => (
                        <button
                          key={v}
                          type="button"
                          onClick={() => setSelectedVoltageOpt(v)}
                          className={`px-2 py-1 rounded text-[11px] font-mono-num border cursor-pointer ${
                            (selectedVoltageOpt || activeManufacturer.voltageOptions[0]) === v
                              ? 'bg-sky-600 border-sky-400 text-white font-bold'
                              : 'bg-slate-900 border-slate-700 text-slate-300'
                          }`}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </section>

              <section className="space-y-1.5">
                <h4 className="font-bold text-slate-200">
                  {isEn ? 'Technical Specifications' : 'البيانات الفنية القياسية'}
                </h4>
                <div className="rounded-lg border border-slate-800 overflow-hidden">
                  {activeRecord.technicalSpecs.map((sp, i) => (
                    <div
                      key={i}
                      className="flex items-center justify-between gap-2 px-3 py-2 bg-[#111b2e] border-b last:border-b-0 border-slate-800/80"
                    >
                      <span className="text-slate-400">{sp.labelAr}</span>
                      <span className="font-mono-num text-slate-100 font-semibold text-left" dir="ltr">
                        {sp.value}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {detailTab === 'faults' && (
            <>
              <section className="space-y-1.5">
                <h4 className="font-bold text-red-300">
                  {isEn ? 'Common Industrial Faults' : 'الأعطال الشائعة في الموقع'}
                </h4>
                <ul className="space-y-1.5">
                  {activeRecord.commonFaultsAr.map((f, i) => (
                    <li
                      key={i}
                      className="p-2.5 rounded-lg bg-red-950/25 border border-red-900/50 text-slate-200"
                    >
                      {f}
                    </li>
                  ))}
                </ul>
              </section>

              <section className="space-y-1.5">
                <h4 className="font-bold text-sky-300">
                  {isEn ? 'Field Diagnostics & Testing' : 'طريقة الفحص والصيانة'}
                </h4>
                <p className="p-2.5 rounded-lg bg-[#111b2e] border border-slate-800 text-slate-200">
                  {activeRecord.inspectionMethodAr}
                </p>
              </section>
            </>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className="w-full h-dvh flex flex-col bg-[#080d17] text-slate-100 overflow-hidden"
      dir={isEn ? 'ltr' : 'rtl'}
    >
      {/* Top Bar */}
      <header className="h-14 shrink-0 bg-[#0e1626] border-b border-slate-800 px-3 sm:px-4 flex items-center justify-between gap-2 z-20">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToLab}
            className="h-9 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-bold text-slate-100 flex items-center gap-1.5 shrink-0 cursor-pointer"
          >
            <ArrowRight className={`w-4 h-4 ${isEn ? 'rotate-180' : ''}`} />
            <span>{isEn ? 'Back to Editor' : 'العودة للمحرر'}</span>
          </button>
          <div className="min-w-0 flex items-center gap-2">
            <ElapproLogoMark size={28} className="shrink-0 hidden sm:block" />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-bold text-white truncate flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-sky-400 shrink-0 sm:hidden" />
                <span>
                  {isEn
                    ? 'ELAPPRO — 2D Electrical Symbols Library'
                    : 'ELAPPRO — مكتبة الرموز الكهربائية 2D'}
                </span>
              </h1>
              <div className="text-[11px] text-slate-400 hidden sm:block font-mono-num">
                {allComponents.length} {isEn ? '2D Symbols' : 'رمز 2D'} · 20 {isEn ? 'Categories' : 'تصنيفاً صناعياً'} · IEC 60617 &amp; ANSI/IEEE
              </div>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {onOpenComponentEditor && (
            <button
              type="button"
              onClick={() => onOpenComponentEditor(null)}
              className="h-9 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">
                {isEn ? 'New 2D Symbol' : 'إنشاء مكون 2D'}
              </span>
            </button>
          )}
          {/* Drawing Standard Switch (IEC vs ANSI) */}
          <div className="flex items-center p-0.5 rounded-lg bg-[#090e19] border border-slate-700">
            {(['IEC', 'ANSI'] as const).map((std) => (
              <button
                key={std}
                type="button"
                onClick={() => onChangeStandard(std)}
                className={`px-2.5 py-1 rounded text-[11px] font-mono-num font-bold transition-colors cursor-pointer ${
                  standard === std
                    ? 'bg-sky-600 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {std}
              </button>
            ))}
          </div>

          {/* White Paper vs Dark Grid Preview Toggle */}
          <button
            type="button"
            onClick={() => onChangeCanvasTheme(canvasTheme === 'light' ? 'dark' : 'light')}
            className="h-9 px-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-xs font-bold text-slate-200 flex items-center gap-1.5 cursor-pointer"
            title={isEn ? 'Toggle White/Dark Symbol Sheet' : 'تبديل خلفية الرموز (بيضاء / داكنة)'}
          >
            {canvasTheme === 'light' ? <Moon className="w-3.5 h-3.5 text-sky-400" /> : <Sun className="w-3.5 h-3.5 text-amber-400" />}
            <span className="hidden md:inline">
              {canvasTheme === 'light' ? (isEn ? 'White Sheet' : 'ورقة بيضاء') : (isEn ? 'Dark Grid' : 'شبكة داكنة')}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setOnlyFavorites((v) => !v)}
            className={`h-9 px-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 cursor-pointer ${
              onlyFavorites
                ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                : 'bg-slate-900 border-slate-700 text-slate-300 hover:text-white'
            }`}
          >
            <Star className={`w-3.5 h-3.5 ${onlyFavorites ? 'fill-amber-400' : ''}`} />
            <span className="hidden sm:inline">{isEn ? 'Favorites' : 'المفضلة'}</span>
            <span className="font-mono-num text-[11px]">({favoriteIds.size})</span>
          </button>

          <button
            type="button"
            onClick={() => setCompareOpen(true)}
            disabled={compareIds.length < 2}
            className={`h-9 px-2.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${
              compareIds.length >= 2
                ? 'bg-sky-600 hover:bg-sky-500 border-sky-400 text-white cursor-pointer'
                : 'bg-slate-900 border-slate-800 text-slate-500 cursor-not-allowed'
            }`}
          >
            <GitCompareArrows className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">{isEn ? 'Compare' : 'مقارنة'}</span>
            <span className="font-mono-num text-[11px]">({compareIds.length}/4)</span>
          </button>
        </div>
      </header>

      {/* Main 3-Column Layout */}
      <div className="flex-1 flex min-h-0">
        {/* Column 1: 20 Industrial Categories */}
        <aside className="hidden lg:flex w-64 shrink-0 flex-col bg-[#0c1322] border-l border-slate-800/90 overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-slate-800 text-xs font-bold text-slate-300 flex items-center gap-2">
            <Layers className="w-4 h-4 text-sky-400" />
            <span>{isEn ? 'All 20 Categories' : 'التصنيفات الهندسية (20 مجموعة)'}</span>
          </div>
          <div className="flex-1 overflow-y-auto p-2 space-y-1">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                selectedCategory === 'all'
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-300 hover:bg-slate-800/70'
              }`}
            >
              <span>{isEn ? 'All 2D Symbols' : 'جميع الرموز الكهربائية 2D'}</span>
              <span className="font-mono-num text-[11px] opacity-80">{categoryCounts.all}</span>
            </button>
            {LIBRARY_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs transition-colors text-start cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-sky-600/20 border border-sky-500/70 text-sky-200 font-bold'
                    : 'text-slate-300 hover:bg-slate-800/60 border border-transparent'
                }`}
              >
                <span className="truncate">
                  {cat.order}. {isEn ? cat.nameEn : cat.nameAr}
                </span>
                <span className="font-mono-num text-[10.5px] text-slate-400 shrink-0">
                  {categoryCounts[cat.id]}
                </span>
              </button>
            ))}
          </div>
        </aside>

        {/* Column 2: Search, Filters & 2D Symbol Cards */}
        <section className="flex-1 flex flex-col min-w-0 bg-[#090f1b]">
          <div className="p-3 border-b border-slate-800/90 space-y-2.5 bg-[#0c1424]">
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Search by name, IEC/ANSI code (KM, QF, KA, PLC, M)...'
                      : 'ابحث بالاسم العربي أو الإنجليزي أو الرمز القياسي (KM, QF, PLC, PT100)...'
                  }
                  className="w-full bg-[#080d17] border border-slate-700/90 rounded-xl pr-9 pl-3 py-2 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-sky-500"
                />
              </div>
              <button
                type="button"
                onClick={() => setShowFilters((v) => !v)}
                className={`h-9 px-3 rounded-xl border text-xs font-bold flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  showFilters || voltageFilter !== 'all' || currentFilter !== 'all'
                    ? 'bg-sky-600/20 border-sky-500 text-sky-300'
                    : 'bg-slate-900 border-slate-700 text-slate-300'
                }`}
              >
                <Filter className="w-3.5 h-3.5" />
                <span>{isEn ? 'Filter' : 'تصفية'}</span>
              </button>
            </div>

            {/* Mobile horizontal category strip */}
            <div className="flex lg:hidden items-center gap-1.5 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setSelectedCategory('all')}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shrink-0 border ${
                  selectedCategory === 'all'
                    ? 'bg-sky-600 border-sky-400 text-white'
                    : 'bg-slate-900 border-slate-800 text-slate-300'
                }`}
              >
                {isEn ? `All (${categoryCounts.all})` : `الكل (${categoryCounts.all})`}
              </button>
              {LIBRARY_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 border ${
                    selectedCategory === cat.id
                      ? 'bg-sky-600/25 border-sky-500 text-sky-200'
                      : 'bg-slate-900 border-slate-800 text-slate-400'
                  }`}
                >
                  {isEn ? cat.nameEn : cat.shortAr} ({categoryCounts[cat.id]})
                </button>
              ))}
            </div>

            {showFilters && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                <select
                  value={voltageFilter}
                  onChange={(e) => setVoltageFilter(e.target.value as VoltageFilterGroup | 'all')}
                  className="bg-[#080d17] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                >
                  {VOLTAGE_OPTIONS.map((v) => (
                    <option key={v.id} value={v.id}>
                      {isEn ? v.labelEn : v.labelAr}
                    </option>
                  ))}
                </select>
                <select
                  value={currentFilter}
                  onChange={(e) => setCurrentFilter(e.target.value as CurrentFilterGroup | 'all')}
                  className="bg-[#080d17] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                >
                  {CURRENT_OPTIONS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isEn ? c.labelEn : c.labelAr}
                    </option>
                  ))}
                </select>
                <select
                  value={simFilter}
                  onChange={(e) => setSimFilter(e.target.value as SimulationSupportLevel | 'all')}
                  className="bg-[#080d17] border border-slate-700 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
                >
                  <option value="all">{isEn ? 'All Support Levels' : 'كل مستويات الدعم'}</option>
                  <option value="full_interactive">{isEn ? 'Full Interactive Sim' : 'محاكاة تفاعلية كاملة'}</option>
                  <option value="behavioral_model">{isEn ? '2D Schematic Symbol' : 'رمز مخطط 2D تفاعلي'}</option>
                </select>
              </div>
            )}

            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>
                {isEn
                  ? `Showing ${filteredItems.length} pure 2D ${standard} electrical symbols`
                  : `عرض ${filteredItems.length} رمز كهربائي 2D وفق معيار ${standard}`}
              </span>
              {(query || selectedCategory !== 'all' || voltageFilter !== 'all' || currentFilter !== 'all' || onlyFavorites) && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSelectedCategory('all');
                    setVoltageFilter('all');
                    setCurrentFilter('all');
                    setSimFilter('all');
                    setOnlyFavorites(false);
                  }}
                  className="text-sky-400 hover:text-sky-300 font-semibold cursor-pointer"
                >
                  {isEn ? 'Reset Filters' : 'إعادة ضبط البحث'}
                </button>
              )}
            </div>
          </div>

          {/* 2D Symbol Cards Grid */}
          <div className="flex-1 overflow-y-auto p-3">
            {filteredItems.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-slate-400 gap-2 py-12">
                <Cpu className="w-8 h-8 opacity-40" />
                <div className="text-sm font-bold">
                  {isEn ? 'No matching symbols found' : 'لا توجد رموز مطابقة للبحث'}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-2.5">
                {filteredItems.map((item) => {
                  const isActive = item.id === activeRecord.id;
                  const isFav = favoriteIds.has(item.id);
                  const isCmp = compareIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      onClick={() => handleSelectRecord(item)}
                      className={`group rounded-xl p-2.5 border transition-all cursor-pointer flex items-center gap-3 ${
                        isActive
                          ? 'bg-sky-950/40 border-sky-500 shadow-lg'
                          : 'bg-[#0e1626] border-slate-800/90 hover:border-slate-600'
                      }`}
                    >
                      <LibraryThumbnail
                        record={item}
                        standard={standard}
                        theme={canvasTheme}
                        className="w-14 h-14 shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono-num text-[10px] font-bold text-sky-400">
                            {item.iecCode}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onAddToLab(item);
                              }}
                              className="p-1 rounded bg-emerald-600/20 hover:bg-emerald-600 text-emerald-300 hover:text-white transition-colors cursor-pointer"
                              title={isEn ? 'Insert into Schematic' : 'إدراج في المخطط'}
                            >
                              <PlusCircle className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => toggleFavorite(item.id, e)}
                              className="p-0.5 text-slate-500 hover:text-amber-400 cursor-pointer"
                            >
                              <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-amber-400 text-amber-400' : ''}`} />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => toggleCompare(item.id, e)}
                              className={`p-0.5 cursor-pointer ${
                                isCmp ? 'text-sky-400' : 'text-slate-500 hover:text-sky-300'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                        <div className="text-xs font-bold text-slate-100 truncate mt-0.5">
                          {isEn ? item.nameEn : item.nameAr}
                        </div>
                        <div className="text-[10.5px] font-mono-num text-slate-400 truncate">
                          {isEn ? item.nameAr : item.nameEn}
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono-num mt-1 truncate">
                          {item.ratedVoltage} · {item.terminals.length} {isEn ? 'pins' : 'أطراف'}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Column 3: Pure 2D Engineering Detail Panel (Desktop) */}
        <aside className="hidden md:flex w-[370px] xl:w-[410px] shrink-0 border-r border-slate-800/90 flex-col overflow-hidden">
          {renderDetailContent()}
        </aside>
      </div>

      {/* Mobile Full Detail Modal */}
      {mobileDetailOpen && (
        <div className="md:hidden fixed inset-0 z-40 bg-[#080d17] flex flex-col">
          <div className="h-12 px-3 bg-[#0e1626] border-b border-slate-800 flex items-center justify-between shrink-0">
            <span className="text-xs font-bold text-slate-200 truncate flex items-center gap-1.5">
              <Wrench className="w-3.5 h-3.5 text-sky-400" />
              {isEn ? activeRecord.nameEn : activeRecord.nameAr}
            </span>
            <button
              type="button"
              onClick={() => setMobileDetailOpen(false)}
              className="p-1.5 rounded-lg bg-slate-800 text-slate-300"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex-1 min-h-0 overflow-hidden">{renderDetailContent()}</div>
        </div>
      )}

      {/* Side-by-Side Comparison Modal */}
      {compareOpen && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-3">
          <div className="w-full max-w-5xl max-h-[88dvh] bg-[#0e1626] border border-slate-700 rounded-2xl flex flex-col overflow-hidden shadow-2xl">
            <div className="px-4 py-3 border-b border-slate-800 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <GitCompareArrows className="w-4 h-4 text-sky-400" />
                <span>{isEn ? 'Side-by-Side 2D Symbol Comparison' : 'مقارنة الرموز الكهربائية 2D'}</span>
              </h3>
              <button
                type="button"
                onClick={() => setCompareOpen(false)}
                className="p-1.5 rounded-lg bg-slate-800 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 overflow-auto p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                {compareIds
                  .map((id) => libraryById[id])
                  .filter(Boolean)
                  .map((rec) => (
                    <div
                      key={rec.id}
                      className="rounded-xl bg-[#090f1b] border border-slate-800 p-3 space-y-2.5 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono-num text-[11px] font-bold text-sky-400">
                          {rec.iecCode}
                        </span>
                        <button
                          type="button"
                          onClick={() => toggleCompare(rec.id)}
                          className="text-slate-500 hover:text-red-400 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="flex justify-center">
                        <LibraryThumbnail
                          record={rec}
                          standard={standard}
                          theme={canvasTheme}
                          className="w-20 h-20"
                        />
                      </div>
                      <div>
                        <div className="font-bold text-white">{isEn ? rec.nameEn : rec.nameAr}</div>
                        <div className="font-mono-num text-[10.5px] text-slate-400">
                          {isEn ? rec.nameAr : rec.nameEn}
                        </div>
                      </div>
                      <div className="space-y-1 pt-2 border-t border-slate-800 text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-slate-400">{isEn ? 'Voltage:' : 'الجهد:'}</span>
                          <span className="font-mono-num text-sky-300">{rec.ratedVoltage}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">{isEn ? 'Current:' : 'التيار:'}</span>
                          <span className="font-mono-num text-emerald-300">{rec.ratedCurrent}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400">{isEn ? 'Terminals:' : 'الأطراف:'}</span>
                          <span className="font-mono-num text-slate-200">{rec.terminals.length}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setCompareOpen(false);
                          onAddToLab(rec);
                        }}
                        className="w-full py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold cursor-pointer"
                      >
                        {isEn ? 'Add to Schematic' : 'إدراج في المخطط'}
                      </button>
                    </div>
                  ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
