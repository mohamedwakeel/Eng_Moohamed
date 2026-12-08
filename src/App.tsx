import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Cable,
  Focus,
  Hand,
  Lock,
  Maximize2,
  MousePointer2,
  Redo2,
  RotateCcw,
  RotateCw,
  SlidersHorizontal,
  Trash2,
  Type,
  Undo2,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { AboutModal } from './components/AboutModal';
import { ComponentEditorModal } from './components/ComponentEditorModal';
import { ComponentLibrary } from './components/ComponentLibrary';
import { ElectricalLibraryPage } from './components/ElectricalLibraryPage';
import { EventLogDrawer } from './components/EventLogDrawer';
import { AlignAction, InspectorPanel } from './components/InspectorPanel';
import { InstallAndPlayModal } from './components/InstallAndPlayModal';
import { PdfExportModal } from './components/PdfExportModal';
import { ProUpgradeModal } from './components/ProUpgradeModal';
import { ProjectInfoModal } from './components/ProjectInfoModal';
import { ProjectManagerModal } from './components/ProjectManagerModal';
import { ProjectsExportModal } from './components/ProjectsExportModal';
import { CanvasTool, SchematicCanvas } from './components/SchematicCanvas';
import { SolarPVSimulatorModal } from './components/SolarPVSimulatorModal';
import { TopBar } from './components/TopBar';
import { useOnlineStatus, usePWAInstall } from './hooks/usePWAInstall';
import { deleteCustomComponent, saveCustomComponent } from './library/customComponents';
import {
  findLibraryRecordBySimType,
  getAllLibraryComponentsWithCustom,
} from './library/database';
import { LibraryComponentRecord } from './library/types';
import {
  buildGenericPinsFromLibrary,
  COMPONENT_CATALOG,
  getComponentPins,
  getNextTag,
  getPinWorldPos,
  GRID_SIZE,
  inferGenericBehavior,
} from './sim/catalog';
import {
  createInitialMemory,
  solveCircuitStep,
  SolverMemory,
} from './sim/solver';
import {
  AppLanguage,
  AutoSaveStatus,
  CanvasTheme,
  CircuitDocument,
  ComponentType,
  DiagramType,
  DrawingStandard,
  LogEntry,
  ProjectTitleBlock,
  SchematicComponent,
  SchematicNote,
  SchematicSheet,
  SchematicWire,
  SimulationState,
  WirePoint,
} from './sim/types';
import { soundEngine } from './simulation/soundEngine';
import {
  exportSchematicPng,
  exportSchematicSvg,
  parseProjectFromSvgText,
} from './utils/exportSchematic';
import {
  analyzeComponentConversion,
  applyAlignAndDistribute,
  applyComponentConversion,
  ConversionAnalysis,
  regroupThreePhaseComponents,
  ungroupThreePhaseComponent,
} from './utils/cadOperations';
import { getAndroidBridge, saveOrDownloadBlob } from './utils/androidBridge';
import {
  createDefaultTitleBlock,
  createNewBlankProject,
  deleteProjectFromDb,
  duplicateProjectInDb,
  generateUniqueProjectId,
  getAllProjectsFromDb,
  getLastOpenedProjectId,
  migrateLegacyProjectsToDb,
  putProjectInDb,
  readEmergencySyncBackup,
  renameProjectInDb,
  resolveTitleBlock,
  setLastOpenedProjectId,
  StoredProjectRecord,
  writeEmergencySyncBackup,
} from './utils/projectDb';
import {
  formatGooglePlayStatus,
  isCoreComponentPro,
  isLibraryRecordPro,
  loadSubscriptionState,
  PRO_TOOL_META,
  ProLockPrompt,
  ProSubscriptionState,
  ProToolFeatureId,
  saveSubscriptionState,
} from './utils/subscription';

function normalizeDoc(raw: CircuitDocument): CircuitDocument {
  const cloned = JSON.parse(JSON.stringify(raw)) as CircuitDocument;
  if (cloned.sheets && cloned.sheets.length > 0) {
    const activeId = cloned.activeSheetId && cloned.sheets.some((s) => s.id === cloned.activeSheetId)
      ? cloned.activeSheetId
      : cloned.sheets[0].id;
    const active = cloned.sheets.find((s) => s.id === activeId) ?? cloned.sheets[0];
    return {
      ...cloned,
      activeSheetId: active.id,
      components: active.components,
      wires: active.wires,
      notes: active.notes ?? [],
      diagramType: active.diagramType,
    };
  }
  const inferredDiagram: DiagramType =
    cloned.diagramType ??
    (cloned.id.includes('star')
      ? 'star_delta'
      : cloned.id.includes('rev')
        ? 'forward_reverse'
        : cloned.id.includes('plc')
          ? 'plc_io'
          : cloned.id.includes('vfd')
            ? 'motor_control'
            : 'control');
  const firstSheet: SchematicSheet = {
    id: 'sheet_1',
    name: 'صفحة 1 — المخطط الرئيسي',
    diagramType: inferredDiagram,
    components: cloned.components ?? [],
    wires: cloned.wires ?? [],
    notes: cloned.notes ?? [],
  };
  return {
    ...cloned,
    diagramType: inferredDiagram,
    sheets: [firstSheet],
    activeSheetId: firstSheet.id,
    components: firstSheet.components,
    wires: firstSheet.wires,
    notes: firstSheet.notes,
  };
}

function getActiveSheet(doc: CircuitDocument): SchematicSheet {
  const sheets = doc.sheets ?? [];
  const found = sheets.find((s) => s.id === doc.activeSheetId) ?? sheets[0];
  if (found) return found;
  return {
    id: 'sheet_1',
    name: 'Sheet 1',
    diagramType: doc.diagramType ?? 'control',
    components: doc.components,
    wires: doc.wires,
    notes: doc.notes ?? [],
  };
}

function updateActiveSheetInDoc(
  doc: CircuitDocument,
  updater: (sheet: SchematicSheet) => SchematicSheet
): CircuitDocument {
  const sheets = doc.sheets && doc.sheets.length > 0 ? doc.sheets : [getActiveSheet(doc)];
  const activeId = doc.activeSheetId ?? sheets[0].id;
  let updatedActive = sheets[0];
  const nextSheets = sheets.map((s) => {
    if (s.id === activeId) {
      updatedActive = updater(s);
      return updatedActive;
    }
    return s;
  });
  return {
    ...doc,
    sheets: nextSheets,
    activeSheetId: activeId,
    components: updatedActive.components,
    wires: updatedActive.wires,
    notes: updatedActive.notes,
    diagramType: updatedActive.diagramType,
  };
}

function loadInitialDocument(): CircuitDocument {
  const backup = readEmergencySyncBackup();
  if (backup) {
    return normalizeDoc(backup);
  }
  return createNewBlankProject([], 'ar');
}

function nowTime(): string {
  return new Date().toLocaleTimeString('en-GB', { hour12: false });
}

export default function App() {
  const [doc, setDoc] = useState<CircuitDocument>(() => loadInitialDocument());
  const [savedProjects, setSavedProjects] = useState<StoredProjectRecord[]>([]);
  const [saveStatus, setSaveStatus] = useState<AutoSaveStatus>('saved');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(() => nowTime());
  const [dbReady, setDbReady] = useState(false);

  const [undoStack, setUndoStack] = useState<CircuitDocument[]>([]);
  const [redoStack, setRedoStack] = useState<CircuitDocument[]>([]);

  // Clipboard for Copy / Paste (single or multi-selected symbols + internal wires)
  const [clipboard, setClipboard] = useState<{
    components: SchematicComponent[];
    wires: SchematicWire[];
  } | null>(null);

  const [activeView, setActiveView] = useState<'lab' | 'library'>('lab');
  const [libraryFocusId, setLibraryFocusId] = useState<string | null>(null);
  const [projectsModalOpen, setProjectsModalOpen] = useState(false);
  const [projectManagerOpen, setProjectManagerOpen] = useState(false);
  const [isStartupManager, setIsStartupManager] = useState(false);
  const [projectInfoOpen, setProjectInfoOpen] = useState(false);
  const [pdfExportOpen, setPdfExportOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [installHubOpen, setInstallHubOpen] = useState(false);
  const [solarSimOpen, setSolarSimOpen] = useState(false);

  const { isInstallable, isInstalled, isNativeAndroid, isIOS, promptInstall } = usePWAInstall();
  const isOnline = useOnlineStatus();

  // ELAPPRO PRO ($9.90 Full Version) — 50% Free / 50% PRO Entitlement State
  const [subscription, setSubscription] = useState<ProSubscriptionState>(() =>
    loadSubscriptionState()
  );
  const [proModalOpen, setProModalOpen] = useState(false);
  const [proPrompt, setProPrompt] = useState<ProLockPrompt | null>(null);
  const [billingNotice, setBillingNotice] = useState<string | null>(null);
  const [pendingConversion, setPendingConversion] = useState<{
    compId: string;
    newType: ComponentType;
    analysis: ConversionAnalysis;
  } | null>(null);
  const isPro = subscription.isPro;

  const openProModal = useCallback((prompt: ProLockPrompt | null = null) => {
    setProPrompt(prompt);
    setBillingNotice(null);
    setProModalOpen(true);
  }, []);

  const requireProTool = useCallback(
    (feature: ProToolFeatureId, action: () => void) => {
      if (isPro) {
        action();
        return;
      }
      const meta = PRO_TOOL_META[feature];
      openProModal({
        kind: 'tool',
        titleAr: `${meta.nameAr} — ميزة PRO`,
        titleEn: `${meta.nameEn} — ELAPPRO PRO`,
        detailAr: meta.descAr,
        detailEn: meta.descEn,
      });
    },
    [isPro, openProModal]
  );

  const handleActivatePro = useCallback(
    (source: 'google_play' | 'web_checkout' | 'preview') => {
      const next: ProSubscriptionState = {
        isPro: true,
        plan: 'pro',
        activatedAt: new Date().toISOString(),
        source,
      };
      setSubscription(next);
      saveSubscriptionState(next);
      setProModalOpen(false);
      setProPrompt(null);
      soundEngine.playButtonClick();
    },
    []
  );

  const handleRevertToFree = useCallback(() => {
    const next: ProSubscriptionState = { isPro: false, plan: 'free' };
    setSubscription(next);
    saveSubscriptionState(next);
    setProPrompt(null);
  }, []);

  const [mode, setMode] = useState<'sim' | 'edit'>(() =>
    getActiveSheet(doc).components.length === 0 ? 'edit' : 'sim'
  );
  const [tool, setTool] = useState<CanvasTool>('select');
  const [simRunning, setSimRunning] = useState<boolean>(
    () => getActiveSheet(doc).components.length > 0
  );

  // CAD Preferences: IEC 60617 vs ANSI/IEEE, Matte Charcoal Dark CAD Canvas by default (Simurelay style), Arabic RTL vs English LTR
  const [standard, setStandard] = useState<DrawingStandard>('IEC');
  const [canvasTheme, setCanvasTheme] = useState<CanvasTheme>('dark');
  const [showGrid, setShowGrid] = useState<boolean>(true);
  const [showRulers, setShowRulers] = useState<boolean>(true);
  const [lang, setLang] = useState<AppLanguage>('ar');

  const [selectedCompIds, setSelectedCompIds] = useState<string[]>([]);
  const [selectedWireId, setSelectedWireId] = useState<string | null>(null);
  const [selectedNoteId, setSelectedNoteId] = useState<string | null>(null);

  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 80, y: 20 });

  const [showTerminals, setShowTerminals] = useState(true);
  const [showUnusedTerminals, setShowUnusedTerminals] = useState(false);
  const [showFlowParticles, setShowFlowParticles] = useState(true);
  const [realisticHardware, setRealisticHardware] = useState(true);
  const [muted, setMuted] = useState(false);
  const [componentEditorOpen, setComponentEditorOpen] = useState(false);
  const [editingLibraryRecord, setEditingLibraryRecord] = useState<LibraryComponentRecord | null>(null);

  const [logOpen, setLogOpen] = useState(false);
  const [logs, setLogs] = useState<LogEntry[]>([
    {
      id: 'init-1',
      timestamp: nowTime(),
      severity: 'info',
      title: 'ELAPPRO جاهز — Electrical Design & Simulation',
      detail:
        'مساحة رسم هندسية فارغة وجاهزة لإنشاء مخططاتك الكهربائية يدوياً باستخدام مكتبة الرموز ثنائية الأبعاد (2D IEC/ANSI) — Powered by Eng Mohammad.',
    },
  ]);
  const [unreadFaults, setUnreadFaults] = useState(0);

  const [showLibrary, setShowLibrary] = useState(true);
  const [showInspector, setShowInspector] = useState(false);
  const [mobilePanel, setMobilePanel] = useState<'none' | 'library' | 'inspector'>('none');
  const [mobileZoomOpen, setMobileZoomOpen] = useState(false);

  const memoryRef = useRef<SolverMemory>(createInitialMemory());
  const prevStateRef = useRef<SimulationState | null>(null);
  const canvasWrapRef = useRef<HTMLElement | null>(null);
  const svgRef = useRef<SVGSVGElement | null>(null);
  const prevViewportRef = useRef<{ w: number; h: number } | null>(null);

  const activeSheet = useMemo(() => getActiveSheet(doc), [doc]);
  const docRef = useRef(doc);
  docRef.current = doc;
  const activeSheetRef = useRef(activeSheet);
  activeSheetRef.current = activeSheet;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;
  const panRef = useRef(pan);
  panRef.current = pan;

  const [simState, setSimState] = useState<SimulationState>(() => {
    const initialSheet = getActiveSheet(doc);
    const initial = solveCircuitStep(
      initialSheet.components,
      initialSheet.wires,
      memoryRef.current,
      initialSheet.components.length > 0,
      0.05
    );
    memoryRef.current = initial.memory;
    return initial.state;
  });

  const appendLog = useCallback(
    (severity: LogEntry['severity'], title: string, detail: string) => {
      setLogs((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowTime(),
          severity,
          title,
          detail,
        },
        ...prev.slice(0, 99),
      ]);
      if (severity === 'error' || severity === 'warning') {
        setUnreadFaults((n) => n + 1);
      }
    },
    []
  );

  // Sync HTML dir/lang with bilingual switcher
  useEffect(() => {
    document.documentElement.dir = lang === 'en' ? 'ltr' : 'rtl';
    document.documentElement.lang = lang;
  }, [lang]);

  // Ref to skip redundant save right after loading a project from DB
  const skipNextAutoSaveRef = useRef(true);

  const persistProjectNow = useCallback(async (targetDoc?: CircuitDocument) => {
    const current = targetDoc ?? docRef.current;
    const withViewport: CircuitDocument = {
      ...current,
      viewport: {
        zoom: zoomRef.current,
        pan: panRef.current,
      },
    };
    setSaveStatus('saving');
    try {
      const stored = await putProjectInDb(withViewport);
      setSavedProjects((prev) =>
        [stored, ...prev.filter((p) => p.id !== stored.id)].sort(
          (a, b) => Date.parse(b.updatedAt || '0') - Date.parse(a.updatedAt || '0')
        )
      );
      setSaveStatus('saved');
      setLastSavedAt(nowTime());
      return stored;
    } catch {
      setSaveStatus('error');
      return null;
    }
  }, []);

  // Hydrate permanent IndexedDB projects on app startup and show Project Manager when previous projects exist
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const list = await migrateLegacyProjectsToDb();
        if (cancelled) return;

        if (list.length > 0) {
          setSavedProjects(list);
          const lastId = await getLastOpenedProjectId();
          const lastRec =
            (lastId ? list.find((p) => p.id === lastId) : null) ?? list[0];
          if (lastRec && !cancelled) {
            skipNextAutoSaveRef.current = true;
            const restored = normalizeDoc(lastRec.doc);
            const restoredSheet = getActiveSheet(restored);
            const restoredEmpty = restoredSheet.components.length === 0;
            setDoc(restored);
            setMode(restoredEmpty ? 'edit' : 'sim');
            setSimRunning(!restoredEmpty);
            if (restored.viewport) {
              setZoom(restored.viewport.zoom);
              setPan(restored.viewport.pan);
            }
            const hasSubstantialUserProjects =
              list.length > 1 ||
              list.some((p) => p.componentCount > 0 || p.wireCount > 0);
            if (hasSubstantialUserProjects) {
              setIsStartupManager(true);
              setProjectManagerOpen(true);
            }
          }
        } else {
          // Clean blank launch: persist the user's fresh blank project into IndexedDB and start directly on the empty sheet
          const stored = await putProjectInDb(docRef.current);
          if (!cancelled) {
            setSavedProjects([stored]);
          }
        }
      } catch {
        // Fallback already active
      } finally {
        if (!cancelled) {
          setDbReady(true);
          setSaveStatus('saved');
          setLastSavedAt(nowTime());
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced Continuous Auto-Save to IndexedDB on every schematic, metadata, or viewport change
  useEffect(() => {
    if (!dbReady) return;
    if (skipNextAutoSaveRef.current) {
      skipNextAutoSaveRef.current = false;
      return;
    }
    setSaveStatus('saving');
    const timer = window.setTimeout(() => {
      void persistProjectNow();
    }, 550);
    return () => window.clearTimeout(timer);
  }, [doc, zoom, pan, dbReady, persistProjectNow]);

  // Additional resilience hooks: visibilitychange, pagehide, beforeunload (offline & abrupt close protection)
  useEffect(() => {
    const flushEmergency = () => {
      const snapshot: CircuitDocument = {
        ...docRef.current,
        viewport: { zoom: zoomRef.current, pan: panRef.current },
      };
      writeEmergencySyncBackup(snapshot);
      void putProjectInDb(snapshot);
    };

    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        flushEmergency();
      }
    };

    window.__engMohammadFlushAutoSave = flushEmergency;
    window.__engMohammadReloadProjectsFromNative = () => {
      void getAllProjectsFromDb().then((list) => {
        setSavedProjects(list);
      });
    };

    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('pagehide', flushEmergency);
    window.addEventListener('beforeunload', flushEmergency);
    return () => {
      delete window.__engMohammadFlushAutoSave;
      delete window.__engMohammadReloadProjectsFromNative;
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('pagehide', flushEmergency);
      window.removeEventListener('beforeunload', flushEmergency);
    };
  }, []);

  // Native Android back gesture & toolbar status sync
  useEffect(() => {
    const bridge = getAndroidBridge();
    if (bridge) {
      const sheet = activeSheetRef.current;
      bridge.notifyProjectState(
        doc.name,
        sheet.components.length,
        sheet.wires.length,
        saveStatus === 'saving'
      );
    }
  }, [doc, saveStatus]);

  useEffect(() => {
    window.__engMohammadHandleBackPress = () => {
      if (solarSimOpen) {
        setSolarSimOpen(false);
        return true;
      }
      if (componentEditorOpen) {
        setComponentEditorOpen(false);
        return true;
      }
      if (aboutOpen) {
        setAboutOpen(false);
        return true;
      }
      if (pdfExportOpen) {
        setPdfExportOpen(false);
        return true;
      }
      if (projectInfoOpen) {
        setProjectInfoOpen(false);
        return true;
      }
      if (projectsModalOpen) {
        setProjectsModalOpen(false);
        return true;
      }
      if (projectManagerOpen) {
        setProjectManagerOpen(false);
        setIsStartupManager(false);
        return true;
      }
      if (logOpen) {
        setLogOpen(false);
        return true;
      }
      if (mobilePanel !== 'none') {
        setMobilePanel('none');
        return true;
      }
      if (mobileZoomOpen) {
        setMobileZoomOpen(false);
        return true;
      }
      if (installHubOpen) {
        setInstallHubOpen(false);
        return true;
      }
      if (proModalOpen) {
        setProModalOpen(false);
        return true;
      }
      if (activeView === 'library') {
        setActiveView('lab');
        return true;
      }
      return false;
    };
    window.__elapproOnBillingResult = (unlocked: boolean, _sku?: string, statusCode?: string) => {
      const msg = formatGooglePlayStatus(statusCode, lang);
      if (typeof unlocked === 'boolean' && unlocked) {
        handleActivatePro('google_play');
        setBillingNotice(null);
      } else if (typeof unlocked === 'boolean') {
        const next: ProSubscriptionState = { isPro: false, plan: 'free' };
        setSubscription(next);
        saveSubscriptionState(next);
        if (msg) setBillingNotice(msg);
      } else if (msg) {
        setBillingNotice(msg);
      }
    };
    return () => {
      delete window.__engMohammadHandleBackPress;
      delete window.__elapproOnBillingResult;
    };
  }, [
    installHubOpen,
    solarSimOpen,
    proModalOpen,
    componentEditorOpen,
    aboutOpen,
    pdfExportOpen,
    projectInfoOpen,
    projectsModalOpen,
    projectManagerOpen,
    logOpen,
    mobilePanel,
    mobileZoomOpen,
    activeView,
    handleActivatePro,
    lang,
  ]);

  // Fixed-timestep simulation loop (50ms)
  useEffect(() => {
    const interval = window.setInterval(() => {
      const sheet = activeSheetRef.current;
      const shouldRun = mode === 'sim' && simRunning;
      const { state, memory } = solveCircuitStep(
        sheet.components,
        sheet.wires,
        memoryRef.current,
        shouldRun,
        0.05
      );
      memoryRef.current = memory;

      const prev = prevStateRef.current;
      if (shouldRun && prev && prev.running) {
        if (state.shortCircuitActive && !prev.shortCircuitActive) {
          soundEngine.playTripAlarm();
          appendLog(
            'error',
            'قصر كهربائي خطير (Short Circuit)',
            state.shortCircuitMessage ?? 'حدث تلامس مباشر بين خطوط التغذية!'
          );
        }

        let anyMotorRunning = false;
        for (const c of sheet.components) {
          const curSt = state.compState[c.id];
          const prevSt = prev.compState[c.id];
          if (!curSt || !prevSt) continue;

          if (c.type === 'coil_km' || c.type === 'coil_ka') {
            if (curSt.energized !== prevSt.energized) {
              soundEngine.playContactorClack(curSt.energized);
              appendLog(
                curSt.energized ? 'success' : 'info',
                curSt.energized ? `تفعيل ملف ${c.tag}` : `فصل ملف ${c.tag}`,
                curSt.energized
                  ? `تم تغذية الملف ${c.tag} وإغلاق ملامساته المساعدة والرئيسية.`
                  : `انقطعت التغذية عن الملف ${c.tag} وعادت الملامسات للوضع الطبيعي.`
              );
            }
          }

          if (c.type === 'overload_3p') {
            if (curSt.tripped && !prevSt.tripped) {
              soundEngine.playTripAlarm();
              appendLog(
                'error',
                `فصل الأوفرلود الحراري ${c.tag}`,
                curSt.testTripped
                  ? `تم تفعيل اختبار الفصل اليدوي (TEST) على ${c.tag}.`
                  : `تجاوز التيار الحد المسموح (${curSt.currentAmps?.toFixed(2)}A).`
              );
            }
          }

          if (c.type === 'motor_3p' || c.type === 'motor_3p_6' || c.type === 'motor_1p') {
            if (curSt.motorRunning) anyMotorRunning = true;
            if (curSt.motorRunning && !prevSt.motorRunning) {
              appendLog(
                'success',
                `بدء دوران المحرك ${c.tag}`,
                `يعمل المحرك باتجاه ${curSt.motorDirection === 'CCW' ? 'عكسي (CCW)' : 'أمامي (CW)'} بتيار ${curSt.currentAmps?.toFixed(2)} A.`
              );
            } else if (curSt.fault && !prevSt.fault) {
              soundEngine.playTripAlarm();
              appendLog(
                'warning',
                `عطل تغذية المحرك ${c.tag}`,
                curSt.faultMessage ?? 'فقدان أحد الفازات على أطراف المحرك.'
              );
            }
          }
        }

        soundEngine.updateMotorHum(anyMotorRunning ? 1450 : 0);
      } else if (!shouldRun) {
        soundEngine.updateMotorHum(0);
      }

      prevStateRef.current = state;
      setSimState(state);
    }, 50);

    return () => {
      window.clearInterval(interval);
      soundEngine.updateMotorHum(0);
    };
  }, [mode, simRunning, appendLog]);

  const fitCircuitInView = useCallback((sheet: SchematicSheet) => {
    if (sheet.components.length === 0) {
      setZoom(1);
      setPan({ x: 40, y: 40 });
      return;
    }
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (const c of sheet.components) {
      minX = Math.min(minX, c.x - 85);
      maxX = Math.max(maxX, c.x + 85);
      minY = Math.min(minY, c.y - 60);
      maxY = Math.max(maxY, c.y + 85);
    }
    const cw = Math.max(320, maxX - minX);
    const ch = Math.max(360, maxY - minY);

    const rect = canvasWrapRef.current?.getBoundingClientRect();
    const isMobile = window.innerWidth < 768;
    const availW =
      rect && rect.width > 100
        ? rect.width - (isMobile ? 20 : 40)
        : isMobile
          ? window.innerWidth - 20
          : Math.max(360, window.innerWidth - 360);
    const availH =
      rect && rect.height > 100
        ? rect.height - (isMobile ? 56 : 56)
        : Math.max(320, window.innerHeight - (isMobile ? 160 : 120));

    const nextZoom = Math.min(
      isMobile ? 1.05 : 1.15,
      Math.max(0.28, Math.min(availW / cw, availH / ch))
    );
    setZoom(Number(nextZoom.toFixed(3)));
    setPan({
      x: Math.round((availW - cw * nextZoom) / 2 - minX * nextZoom + (isMobile ? 10 : 20)),
      y: Math.round((availH - ch * nextZoom) / 2 - minY * nextZoom + 14),
    });
  }, []);

  // Zoom smoothly around the viewport center (used by +, -, and Reset 100% buttons)
  const zoomAroundCenter = useCallback((targetZoom: number) => {
    const clamped = Number(Math.max(0.25, Math.min(4.0, targetZoom)).toFixed(3));
    const oldZoom = zoomRef.current;
    const oldPan = panRef.current;
    const rect = svgRef.current?.getBoundingClientRect() ?? canvasWrapRef.current?.getBoundingClientRect();
    if (!rect || rect.width < 40 || rect.height < 40) {
      setZoom(clamped);
      return;
    }
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    const worldX = (cx - oldPan.x) / oldZoom;
    const worldY = (cy - oldPan.y) / oldZoom;
    setZoom(clamped);
    setPan({
      x: Math.round(cx - worldX * clamped),
      y: Math.round(cy - worldY * clamped),
    });
  }, []);

  const handleZoomIn = useCallback(() => {
    zoomAroundCenter(zoomRef.current * 1.2);
  }, [zoomAroundCenter]);

  const handleZoomOut = useCallback(() => {
    zoomAroundCenter(zoomRef.current / 1.2);
  }, [zoomAroundCenter]);

  const handleResetZoom = useCallback(() => {
    zoomAroundCenter(1);
  }, [zoomAroundCenter]);

  const handleZoomToSelection = useCallback(() => {
    const sheet = activeSheetRef.current;
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    if (selectedCompIds.length > 0) {
      const selSet = new Set(selectedCompIds);
      for (const c of sheet.components) {
        if (!selSet.has(c.id)) continue;
        minX = Math.min(minX, c.x - 75);
        maxX = Math.max(maxX, c.x + 75);
        minY = Math.min(minY, c.y - 65);
        maxY = Math.max(maxY, c.y + 75);
      }
    } else if (selectedWireId) {
      const w = sheet.wires.find((x) => x.id === selectedWireId);
      if (w) {
        const c1 = sheet.components.find((c) => c.id === w.fromCompId);
        const c2 = sheet.components.find((c) => c.id === w.toCompId);
        const pts: WirePoint[] = [];
        if (c1) {
          const p1 = getPinWorldPos(c1, w.fromPinId);
          if (p1) pts.push(p1);
        }
        pts.push(...w.waypoints);
        if (c2) {
          const p2 = getPinWorldPos(c2, w.toPinId);
          if (p2) pts.push(p2);
        }
        for (const p of pts) {
          minX = Math.min(minX, p.x - 50);
          maxX = Math.max(maxX, p.x + 50);
          minY = Math.min(minY, p.y - 50);
          maxY = Math.max(maxY, p.y + 50);
        }
      }
    } else if (selectedNoteId) {
      const n = sheet.notes.find((x) => x.id === selectedNoteId);
      if (n) {
        minX = n.x - 80;
        maxX = n.x + 120;
        minY = n.y - 40;
        maxY = n.y + 60;
      }
    }

    if (!Number.isFinite(minX)) {
      fitCircuitInView(sheet);
      return;
    }

    const rect = svgRef.current?.getBoundingClientRect() ?? canvasWrapRef.current?.getBoundingClientRect();
    const availW = Math.max(200, (rect?.width ?? window.innerWidth) - 48);
    const availH = Math.max(200, (rect?.height ?? window.innerHeight) - 64);
    const bw = Math.max(140, maxX - minX);
    const bh = Math.max(140, maxY - minY);
    const targetZoom = Math.min(2.2, Math.max(0.55, Math.min(availW / bw, availH / bh)));
    const midX = (minX + maxX) / 2;
    const midY = (minY + maxY) / 2;

    setZoom(Number(targetZoom.toFixed(3)));
    setPan({
      x: Math.round((rect?.width ?? availW) / 2 - midX * targetZoom),
      y: Math.round((rect?.height ?? availH) / 2 - midY * targetZoom),
    });
  }, [selectedCompIds, selectedWireId, selectedNoteId, fitCircuitInView]);

  // Fit only once on initial mount; preserve zoom & world center cleanly across phone orientation/resizes
  useEffect(() => {
    fitCircuitInView(activeSheet);
    const rect = canvasWrapRef.current?.getBoundingClientRect();
    if (rect) {
      prevViewportRef.current = { w: rect.width, h: rect.height };
    }

    const handleResizePreserveCenter = () => {
      const nextRect = canvasWrapRef.current?.getBoundingClientRect();
      if (!nextRect || nextRect.width < 50 || nextRect.height < 50) return;
      const prev = prevViewportRef.current;
      prevViewportRef.current = { w: nextRect.width, h: nextRect.height };
      if (!prev) return;
      const dw = nextRect.width - prev.w;
      const dh = nextRect.height - prev.h;
      if (Math.abs(dw) > 1 || Math.abs(dh) > 1) {
        setPan((p) => ({
          x: Math.round(p.x + dw / 2),
          y: Math.round(p.y + dh / 2),
        }));
      }
    };

    window.addEventListener('resize', handleResizePreserveCenter);
    window.addEventListener('orientationchange', handleResizePreserveCenter);
    return () => {
      window.removeEventListener('resize', handleResizePreserveCenter);
      window.removeEventListener('orientationchange', handleResizePreserveCenter);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pushUndo = useCallback((current: CircuitDocument) => {
    setUndoStack((prev) => [...prev.slice(-29), JSON.parse(JSON.stringify(current))]);
    setRedoStack([]);
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setRedoStack((r) => [...r.slice(-29), JSON.parse(JSON.stringify(docRef.current))]);
      setDoc(last);
      return prev.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((prev) => {
      if (prev.length === 0) return prev;
      const next = prev[prev.length - 1];
      setUndoStack((u) => [...u.slice(-29), JSON.parse(JSON.stringify(docRef.current))]);
      setDoc(next);
      return prev.slice(0, -1);
    });
  }, []);

  const activateProjectDocument = useCallback(
    (nextDoc: CircuitDocument, options?: { isEmpty?: boolean; restoreViewport?: boolean }) => {
      const fresh = normalizeDoc(nextDoc);
      skipNextAutoSaveRef.current = true;
      memoryRef.current = createInitialMemory();
      prevStateRef.current = null;
      setDoc(fresh);
      setUndoStack([]);
      setRedoStack([]);
      setSelectedCompIds([]);
      setSelectedWireId(null);
      setSelectedNoteId(null);
      const active = getActiveSheet(fresh);
      const isBlank = options?.isEmpty ?? active.components.length === 0;
      setMode(isBlank ? 'edit' : 'sim');
      setSimRunning(!isBlank);
      setTool('select');
      if (options?.restoreViewport && fresh.viewport) {
        setZoom(fresh.viewport.zoom);
        setPan(fresh.viewport.pan);
      } else {
        fitCircuitInView(active);
      }
      void setLastOpenedProjectId(fresh.id);
    },
    [fitCircuitInView]
  );

  // Create a brand-new independent blank project without deleting or overwriting previous projects
  const handleCreateNewProject = useCallback(async () => {
    await persistProjectNow();
    const blankDoc = createNewBlankProject(savedProjects, lang);
    const stored = await persistProjectNow(blankDoc);
    activateProjectDocument(stored?.doc ?? blankDoc, { isEmpty: true });
    setProjectManagerOpen(false);
    setIsStartupManager(false);
    appendLog(
      'success',
      lang === 'en' ? `Created: ${blankDoc.name}` : `تم إنشاء مشروع جديد: ${blankDoc.name}`,
      lang === 'en'
        ? 'Independent blank project initialized and saved automatically.'
        : 'تم فتح صفحة رسم فارغة ومستقلة وحفظ المشروع تلقائياً.'
    );
  }, [persistProjectNow, savedProjects, lang, activateProjectDocument, appendLog]);

  // Open an existing saved project from Project Manager (auto-saves current project first)
  const handleOpenStoredProject = useCallback(
    async (record: StoredProjectRecord) => {
      if (record.id !== docRef.current.id) {
        await persistProjectNow();
      }
      activateProjectDocument(record.doc, { restoreViewport: true });
      setProjectManagerOpen(false);
      setIsStartupManager(false);
      appendLog(
        'info',
        lang === 'en' ? `Opened: ${record.name}` : `تم فتح المشروع: ${record.name}`,
        `${record.sheetCount} ${lang === 'en' ? 'sheet(s)' : 'صفحة'}`
      );
    },
    [persistProjectNow, activateProjectDocument, lang, appendLog]
  );

  // Import a user JSON/SVG schematic file as a new independent project (never overwrites existing projects)
  const handleImportDocument = useCallback(
    async (importedDoc: CircuitDocument) => {
      await persistProjectNow();
      const nowIso = new Date().toISOString();
      const cloned: CircuitDocument = normalizeDoc(JSON.parse(JSON.stringify(importedDoc)));
      cloned.id = generateUniqueProjectId();
      cloned.createdAt = nowIso;
      cloned.updatedAt = nowIso;
      cloned.showTitleBlock = cloned.showTitleBlock !== false;
      cloned.titleBlock = cloned.titleBlock ?? createDefaultTitleBlock(cloned.name, lang);
      const stored = await persistProjectNow(cloned);
      const active = getActiveSheet(cloned);
      activateProjectDocument(stored?.doc ?? cloned, { isEmpty: active.components.length === 0 });
      setProjectManagerOpen(false);
      setIsStartupManager(false);
      appendLog('info', `تم فتح المشروع: ${cloned.name}`, cloned.description || '');
    },
    [persistProjectNow, lang, activateProjectDocument, appendLog]
  );

  const handleOpenProjectManager = useCallback(async () => {
    await persistProjectNow();
    setIsStartupManager(false);
    setProjectManagerOpen(true);
  }, [persistProjectNow]);

  const handleRenameStoredProject = useCallback(
    async (id: string, newName: string) => {
      const updated = await renameProjectInDb(id, newName);
      if (!updated) return;
      setSavedProjects((prev) =>
        [updated, ...prev.filter((p) => p.id !== updated.id)].sort(
          (a, b) => Date.parse(b.updatedAt || '0') - Date.parse(a.updatedAt || '0')
        )
      );
      if (id === docRef.current.id) {
        setDoc((prev) => ({
          ...prev,
          name: updated.name,
          titleBlock: { ...(prev.titleBlock ?? {}), projectName: updated.name },
        }));
      }
    },
    []
  );

  const handleDuplicateStoredProject = useCallback(
    async (id: string) => {
      const copy = await duplicateProjectInDb(id, lang);
      if (!copy) return;
      setSavedProjects((prev) =>
        [copy, ...prev.filter((p) => p.id !== copy.id)].sort(
          (a, b) => Date.parse(b.updatedAt || '0') - Date.parse(a.updatedAt || '0')
        )
      );
      appendLog(
        'success',
        lang === 'en' ? `Duplicated: ${copy.name}` : `تم نسخ المشروع: ${copy.name}`,
        lang === 'en' ? 'Independent copy saved.' : 'تم إنشاء نسخة مستقلة وحفظها.'
      );
    },
    [lang, appendLog]
  );

  const handleDeleteStoredProject = useCallback(
    async (id: string) => {
      const remaining = await deleteProjectFromDb(id);
      setSavedProjects(remaining);
      if (id === docRef.current.id) {
        if (remaining.length > 0) {
          activateProjectDocument(remaining[0].doc, { restoreViewport: true });
        } else {
          const blankDoc = createNewBlankProject([], lang);
          const stored = await persistProjectNow(blankDoc);
          activateProjectDocument(stored?.doc ?? blankDoc, { isEmpty: true });
        }
      }
      appendLog(
        'info',
        lang === 'en' ? 'Project Deleted' : 'تم حذف المشروع',
        lang === 'en' ? 'Removed from local project database.' : 'تمت إزالة المشروع من قاعدة البيانات المحلية.'
      );
    },
    [activateProjectDocument, lang, persistProjectNow, appendLog]
  );

  // Live Project Title Block & Per-Sheet Info Editing
  const handleUpdateProjectInfo = useCallback(
    (patch: {
      name?: string;
      showTitleBlock?: boolean;
      titleBlockPatch?: Partial<ProjectTitleBlock>;
    }) => {
      setDoc((prev) => ({
        ...prev,
        name: patch.name !== undefined ? patch.name : prev.name,
        showTitleBlock:
          patch.showTitleBlock !== undefined ? patch.showTitleBlock : prev.showTitleBlock,
        titleBlock: patch.titleBlockPatch
          ? { ...(prev.titleBlock ?? {}), ...patch.titleBlockPatch }
          : prev.titleBlock,
      }));
    },
    []
  );

  const handleUpdateSheetInfo = useCallback(
    (
      sheetId: string,
      patch: Partial<
        Pick<SchematicSheet, 'name' | 'drawingTitle' | 'drawingNumber' | 'pageNumber' | 'notesOverride'>
      >
    ) => {
      setDoc((prev) => {
        const currentSheets = prev.sheets && prev.sheets.length > 0 ? prev.sheets : [getActiveSheet(prev)];
        const nextSheets = currentSheets.map((s) => (s.id === sheetId ? { ...s, ...patch } : s));
        return {
          ...prev,
          sheets: nextSheets,
        };
      });
    },
    []
  );

  // Add built-in interactive 2D component (enforces 50% Free / 50% PRO)
  const handleAddComponent = useCallback(
    (type: ComponentType, dropX?: number, dropY?: number) => {
      const def = COMPONENT_CATALOG[type];
      if (!isPro && isCoreComponentPro(type)) {
        openProModal({
          kind: 'component',
          titleAr: `${def.nameAr} — متاح في النسخة الكاملة PRO`,
          titleEn: `${def.nameEn ?? def.shortAr} — ELAPPRO PRO Symbol`,
          detailAr:
            'هذا العنصر ضمن 50% من المكونات الاحترافية المدفوعة. اشترك في ELAPPRO PRO مقابل 9.90$ لفتح جميع المكونات والأدوات.',
          detailEn:
            'This component is part of the 50% PRO industrial catalog. Unlock ELAPPRO PRO for $9.90.',
        });
        return;
      }
      setMode('edit');
      setSimRunning(false);
      setTool('select');
      setDoc((prev) => {
        pushUndo(prev);
        return updateActiveSheetInDoc(prev, (sheet) => {
          const existingTags = sheet.components.map((c) => c.tag);
          const tag = getNextTag(def.defaultTagPrefix, existingTags);
          let x =
            dropX !== undefined
              ? dropX
              : Math.round((320 - pan.x) / zoom / GRID_SIZE) * GRID_SIZE;
          let y =
            dropY !== undefined
              ? dropY
              : Math.round((240 - pan.y) / zoom / GRID_SIZE) * GRID_SIZE;
          if (dropX === undefined && dropY === undefined) {
            const baseX = x;
            let step = 0;
            while (
              step < 24 &&
              sheet.components.some((c) => Math.abs(c.x - x) < 25 && Math.abs(c.y - y) < 25)
            ) {
              step += 1;
              x = baseX + (step % 4) * GRID_SIZE * 4;
              y =
                Math.round((240 - pan.y) / zoom / GRID_SIZE) * GRID_SIZE +
                Math.floor(step / 4) * GRID_SIZE * 4;
            }
          }
          const newComp: SchematicComponent = {
            id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            type,
            tag,
            x,
            y,
            rotation: 0,
            params: { ...def.defaultParams },
          };
          setSelectedCompIds([newComp.id]);
          setSelectedWireId(null);
          setSelectedNoteId(null);
          return { ...sheet, components: [...sheet.components, newComp] };
        });
      });
    },
    [pan.x, pan.y, zoom, pushUndo, isPro, openProModal]
  );

  // Add ANY of the 500+ 20-category library symbols (enforces 50% Free / 50% PRO)
  const handleAddFromLibrary = useCallback(
    (
      record: LibraryComponentRecord,
      customConfig?: { voltage?: string; model?: string },
      dropX?: number,
      dropY?: number
    ) => {
      if (!isPro && isLibraryRecordPro(record)) {
        openProModal({
          kind: 'component',
          titleAr: `${record.nameAr} — متاح في النسخة الكاملة PRO`,
          titleEn: `${record.nameEn} — ELAPPRO PRO Symbol`,
          detailAr:
            'هذا العنصر ضمن 50% من الرموز الاحترافية المدفوعة. اشترك في النسخة الكاملة ELAPPRO PRO مقابل 9.90$.',
          detailEn:
            'This library component is part of the 50% PRO catalog. Unlock the full ELAPPRO PRO version for $9.90.',
        });
        return;
      }
      const isCore = Boolean(record.simType && COMPONENT_CATALOG[record.simType]);
      const type: ComponentType = isCore && record.simType ? record.simType : 'generic_symbol';
      const def = COMPONENT_CATALOG[type];

      setActiveView('lab');
      setMode('edit');
      setSimRunning(false);
      setTool('select');

      setDoc((prev) => {
        pushUndo(prev);
        return updateActiveSheetInDoc(prev, (sheet) => {
          const existingTags = sheet.components.map((c) => c.tag);
          const prefix = isCore ? def.defaultTagPrefix : record.iecCode.replace(/[^A-Za-z]/g, '').slice(0, 3) || 'K';
          const tag = getNextTag(prefix, existingTags);
          let x =
            dropX !== undefined
              ? dropX
              : Math.round((320 - pan.x) / zoom / GRID_SIZE) * GRID_SIZE;
          let y =
            dropY !== undefined
              ? dropY
              : Math.round((240 - pan.y) / zoom / GRID_SIZE) * GRID_SIZE;
          if (dropX === undefined && dropY === undefined) {
            const baseX = x;
            const baseY = y;
            let step = 0;
            while (
              step < 24 &&
              sheet.components.some((c) => Math.abs(c.x - x) < 25 && Math.abs(c.y - y) < 25)
            ) {
              step += 1;
              x = baseX + (step % 4) * GRID_SIZE * 4;
              y = baseY + Math.floor(step / 4) * GRID_SIZE * 4;
            }
          }

          const customPins = isCore ? undefined : buildGenericPinsFromLibrary(record);
          const genericBehavior = isCore ? undefined : inferGenericBehavior(record);

          const newComp: SchematicComponent = {
            id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            type,
            tag,
            x,
            y,
            rotation: 0,
            params: {
              ...def.defaultParams,
              ...(isCore ? (record.simDefaultParams as Partial<SchematicComponent['params']>) : {}),
              libraryId: record.id,
              customLabelAr: record.nameAr,
              customLabelEn: record.nameEn,
              customIecCode: record.iecCode,
              customModel: customConfig?.model ?? record.manufacturers[0]?.model,
              customVoltage: customConfig?.voltage ?? record.ratedVoltage,
              customPins,
              customSvgMarkup: record.customSvgMarkup,
              referencePhotoUrl: record.referencePhotoUrl,
              symbolArchetype: record.model3d.archetype,
              symbolCategory: record.category,
              genericBehavior,
            },
          };
          setSelectedCompIds([newComp.id]);
          setSelectedWireId(null);
          setSelectedNoteId(null);
          return { ...sheet, components: [...sheet.components, newComp] };
        });
      });

      appendLog(
        'success',
        `تم إدراج رمز 2D: ${record.nameAr}`,
        `${record.nameEn} (${record.iecCode}) جاهز للتوصيل والتدوير داخل المخطط.`
      );
    },
    [pan.x, pan.y, zoom, pushUndo, appendLog]
  );

  const handleInspectInLibrary = useCallback((comp: SchematicComponent) => {
    const libId =
      comp.params.libraryId ?? findLibraryRecordBySimType(comp.type)?.id ?? null;
    setLibraryFocusId(libId);
    setMobilePanel('none');
    setActiveView('library');
  }, []);

  // Move component(s) and automatically keep attached orthogonal wires aligned & connected
  const handleMoveComps = useCallback((moves: Array<{ id: string; x: number; y: number }>) => {
    if (moves.length === 0) return;
    const moveMap = new Map(moves.map((m) => [m.id, m]));
    setDoc((prev) =>
      updateActiveSheetInDoc(prev, (sheet) => {
        const oldCompMap = new Map(sheet.components.map((c) => [c.id, c]));
        const nextComponents = sheet.components.map((c) => {
          const m = moveMap.get(c.id);
          return m ? { ...c, x: m.x, y: m.y } : c;
        });
        const newCompMap = new Map(nextComponents.map((c) => [c.id, c]));

        const nextWires = sheet.wires.map((w) => {
          const fromMoved = moveMap.has(w.fromCompId);
          const toMoved = moveMap.has(w.toCompId);
          if (!fromMoved && !toMoved) return w;

          const oldFrom = oldCompMap.get(w.fromCompId);
          const newFrom = newCompMap.get(w.fromCompId);
          const oldTo = oldCompMap.get(w.toCompId);
          const newTo = newCompMap.get(w.toCompId);
          if (!oldFrom || !newFrom || !oldTo || !newTo) return w;

          // If both endpoints moved together by the exact same delta, translate all waypoints rigidly
          if (fromMoved && toMoved) {
            const dx1 = newFrom.x - oldFrom.x;
            const dy1 = newFrom.y - oldFrom.y;
            const dx2 = newTo.x - oldTo.x;
            const dy2 = newTo.y - oldTo.y;
            if (dx1 === dx2 && dy1 === dy2) {
              if (dx1 === 0 && dy1 === 0) return w;
              return {
                ...w,
                waypoints: w.waypoints.map((pt) => ({ x: pt.x + dx1, y: pt.y + dy1 })),
              };
            }
          }

          const oldP1 = getPinWorldPos(oldFrom, w.fromPinId);
          const newP1 = getPinWorldPos(newFrom, w.fromPinId);
          const oldP2 = getPinWorldPos(oldTo, w.toPinId);
          const newP2 = getPinWorldPos(newTo, w.toPinId);
          if (!oldP1 || !newP1 || !oldP2 || !newP2) return w;

          const nextPts = w.waypoints.map((pt) => ({ ...pt }));

          if (fromMoved) {
            if (nextPts.length > 0) {
              const first = nextPts[0];
              if (Math.abs(oldP1.x - first.x) <= 2) {
                nextPts[0] = { x: newP1.x, y: first.y };
              } else if (Math.abs(oldP1.y - first.y) <= 2) {
                nextPts[0] = { x: first.x, y: newP1.y };
              } else {
                nextPts[0] = { x: newP1.x, y: first.y };
              }
            } else if (Math.abs(newP1.x - newP2.x) > 1 && Math.abs(newP1.y - newP2.y) > 1) {
              nextPts.push({ x: newP1.x, y: newP2.y });
            }
          }

          if (toMoved) {
            if (nextPts.length > 0) {
              const idx = nextPts.length - 1;
              const last = nextPts[idx];
              if (Math.abs(oldP2.x - last.x) <= 2) {
                nextPts[idx] = { x: newP2.x, y: last.y };
              } else if (Math.abs(oldP2.y - last.y) <= 2) {
                nextPts[idx] = { x: last.x, y: newP2.y };
              } else {
                nextPts[idx] = { x: newP2.x, y: last.y };
              }
            } else if (Math.abs(newP1.x - newP2.x) > 1 && Math.abs(newP1.y - newP2.y) > 1) {
              nextPts.push({ x: newP1.x, y: newP2.y });
            }
          }

          // Remove redundant zero-length consecutive waypoints
          const cleaned: WirePoint[] = [];
          for (const pt of nextPts) {
            const prevPt = cleaned[cleaned.length - 1];
            if (!prevPt || Math.abs(prevPt.x - pt.x) > 1 || Math.abs(prevPt.y - pt.y) > 1) {
              cleaned.push(pt);
            }
          }

          return { ...w, waypoints: cleaned };
        });

        return {
          ...sheet,
          components: nextComponents,
          wires: nextWires,
        };
      })
    );
  }, []);

  const handleUpdateComp = useCallback(
    (id: string, patch: Partial<SchematicComponent>) => {
      setDoc((prev) =>
        updateActiveSheetInDoc(prev, (sheet) => ({
          ...sheet,
          components: sheet.components.map((c) => (c.id === id ? { ...c, ...patch } : c)),
        }))
      );
    },
    []
  );

  const handleUpdateCompParams = useCallback(
    (id: string, paramsPatch: Partial<SchematicComponent['params']>) => {
      setDoc((prev) =>
        updateActiveSheetInDoc(prev, (sheet) => ({
          ...sheet,
          components: sheet.components.map((c) =>
            c.id === id ? { ...c, params: { ...c.params, ...paramsPatch } } : c
          ),
        }))
      );
    },
    []
  );

  const handleDeleteComps = useCallback(
    (ids: string[]) => {
      if (ids.length === 0) return;
      const idSet = new Set(ids);
      setDoc((prev) => {
        pushUndo(prev);
        return updateActiveSheetInDoc(prev, (sheet) => ({
          ...sheet,
          components: sheet.components.filter((c) => !idSet.has(c.id)),
          wires: sheet.wires.filter((w) => !idSet.has(w.fromCompId) && !idSet.has(w.toCompId)),
        }));
      });
      setSelectedCompIds([]);
    },
    [pushUndo]
  );

  const handleDuplicateComp = useCallback(
    (comp: SchematicComponent) => {
      setDoc((prev) => {
        pushUndo(prev);
        return updateActiveSheetInDoc(prev, (sheet) => {
          const def = COMPONENT_CATALOG[comp.type];
          const nextTag = def.linkableTag
            ? comp.tag
            : getNextTag(def.defaultTagPrefix, sheet.components.map((c) => c.tag));
          const copy: SchematicComponent = {
            ...JSON.parse(JSON.stringify(comp)),
            id: `c_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            tag: nextTag,
            x: comp.x + 80,
            y: comp.y,
          };
          setSelectedCompIds([copy.id]);
          return { ...sheet, components: [...sheet.components, copy] };
        });
      });
    },
    [pushUndo]
  );

  const handleCopySelected = useCallback(() => {
    if (selectedCompIds.length === 0) return;
    requireProTool('advanced_edit', () => {
      const set = new Set(selectedCompIds);
      const comps = activeSheet.components.filter((c) => set.has(c.id));
      const internalWires = activeSheet.wires.filter(
        (w) => set.has(w.fromCompId) && set.has(w.toCompId)
      );
      setClipboard({
        components: JSON.parse(JSON.stringify(comps)),
        wires: JSON.parse(JSON.stringify(internalWires)),
      });
    });
  }, [selectedCompIds, activeSheet, requireProTool]);

  const handlePaste = useCallback(() => {
    if (!clipboard || clipboard.components.length === 0) return;
    requireProTool('advanced_edit', () => {
      setDoc((prev) => {
        pushUndo(prev);
        return updateActiveSheetInDoc(prev, (sheet) => {
          const idMap = new Map<string, string>();
          const existingTags = sheet.components.map((c) => c.tag);
          const newComps: SchematicComponent[] = clipboard.components.map((c, i) => {
            const newId = `c_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`;
            idMap.set(c.id, newId);
            const def = COMPONENT_CATALOG[c.type];
            const nextTag = def.linkableTag
              ? c.tag
              : getNextTag(def.defaultTagPrefix, existingTags);
            existingTags.push(nextTag);
            return {
              ...JSON.parse(JSON.stringify(c)),
              id: newId,
              tag: nextTag,
              x: c.x + 60,
              y: c.y + 40,
            };
          });
          const newWires: SchematicWire[] = clipboard.wires.map((w, i) => ({
            ...JSON.parse(JSON.stringify(w)),
            id: `w_${Date.now()}_${i}_${Math.random().toString(36).slice(2, 5)}`,
            fromCompId: idMap.get(w.fromCompId) ?? w.fromCompId,
            toCompId: idMap.get(w.toCompId) ?? w.toCompId,
            waypoints: w.waypoints.map((pt) => ({ x: pt.x + 60, y: pt.y + 40 })),
          }));
          setSelectedCompIds(newComps.map((c) => c.id));
          return {
            ...sheet,
            components: [...sheet.components, ...newComps],
            wires: [...sheet.wires, ...newWires],
          };
        });
      });
    });
  }, [clipboard, pushUndo, requireProTool]);

  const handleAlignSelected = useCallback(
    (action: AlignAction) => {
      if (selectedCompIds.length < 2) return;
      setDoc((prev) => {
        pushUndo(prev);
        return updateActiveSheetInDoc(prev, (sheet) =>
          applyAlignAndDistribute(sheet, selectedCompIds, action)
        );
      });
    },
    [selectedCompIds, pushUndo]
  );

  // Feature 1: Separate Grouped 3-Phase Terminals into Individual L1, L2, L3 (+ N) while preserving all wires
  const handleUngroupTerminals = useCallback(
    (compId: string) => {
      let ungroupedIds: string[] = [];
      setDoc((prev) => {
        pushUndo(prev);
        return updateActiveSheetInDoc(prev, (sheet) => {
          const res = ungroupThreePhaseComponent(sheet, compId);
          if (!res) return sheet;
          ungroupedIds = res.newCompIds;
          return res.sheet;
        });
      });
      if (ungroupedIds.length > 0) {
        setSelectedCompIds(ungroupedIds);
        appendLog(
          'info',
          lang === 'en' ? 'Separated 3-Phase Terminals' : 'تم فصل الأطراف الثلاثية',
          lang === 'en'
            ? 'Converted grouped terminals into individual L1/L2/L3 phases with all wires intact.'
            : 'تم فصل المجموعة إلى أطراف مستقلة مع الحفاظ على جميع الأسلاك المتصلة.'
        );
      }
    },
    [pushUndo, appendLog, lang]
  );

  // Feature 1: Regroup selected Individual L1, L2, L3 (+ optional N) into Grouped 3-Phase Terminal while preserving all wires
  const handleRegroupTerminals = useCallback(
    (compIds: string[]) => {
      let groupedId: string | null = null;
      setDoc((prev) => {
        pushUndo(prev);
        return updateActiveSheetInDoc(prev, (sheet) => {
          const res = regroupThreePhaseComponents(sheet, compIds);
          if (!res) return sheet;
          groupedId = res.groupedCompId;
          return res.sheet;
        });
      });
      if (groupedId) {
        setSelectedCompIds([groupedId]);
        appendLog(
          'info',
          lang === 'en' ? 'Grouped 3-Phase Terminals' : 'تم تجميع الأطراف ثلاثية الطور',
          lang === 'en'
            ? 'Combined individual phases into an isolated 3-phase terminal group.'
            : 'تم دمج الأطراف الفردية في مجموعة واحدة مع عزل كل طور كهربائياً.'
        );
      }
    },
    [pushUndo, appendLog, lang]
  );

  // Wires & Notes Handlers
  const handleAddWire = useCallback(
    (
      fromCompId: string,
      fromPinId: string,
      toCompId: string,
      toPinId: string,
      waypoints: WirePoint[]
    ) => {
      soundEngine.playWireAttach();
      setDoc((prev) => {
        pushUndo(prev);
        return updateActiveSheetInDoc(prev, (sheet) => {
          const newWire: SchematicWire = {
            id: `w_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
            fromCompId,
            fromPinId,
            toCompId,
            toPinId,
            waypoints,
          };
          return { ...sheet, wires: [...sheet.wires, newWire] };
        });
      });
    },
    [pushUndo]
  );

  const handleUpdateWire = useCallback((id: string, patch: Partial<SchematicWire>) => {
    setDoc((prev) =>
      updateActiveSheetInDoc(prev, (sheet) => ({
        ...sheet,
        wires: sheet.wires.map((w) => (w.id === id ? { ...w, ...patch } : w)),
      }))
    );
  }, []);

  const handleDeleteWire = useCallback(
    (id: string) => {
      setDoc((prev) => {
        pushUndo(prev);
        return updateActiveSheetInDoc(prev, (sheet) => ({
          ...sheet,
          wires: sheet.wires.filter((w) => w.id !== id),
        }));
      });
      setSelectedWireId(null);
    },
    [pushUndo]
  );

  const executeComponentConversion = useCallback(
    (
      compId: string,
      newType: ComponentType,
      incompatibleMode: 'keep_flagged' | 'disconnect_incompatible'
    ) => {
      const def = COMPONENT_CATALOG[newType];
      if (!def) return;
      setDoc((prev) => {
        pushUndo(prev);
        return updateActiveSheetInDoc(prev, (sheet) => {
          const res = applyComponentConversion(sheet, compId, newType, incompatibleMode);
          return res ? res.sheet : sheet;
        });
      });
      appendLog(
        'info',
        lang === 'en' ? `Converted to ${def.nameEn ?? def.shortAr}` : `تم تحويل المكون إلى ${def.shortAr}`,
        incompatibleMode === 'keep_flagged'
          ? lang === 'en'
            ? 'Incompatible wires were preserved and flagged in diagnostics.'
            : 'تم الإبقاء على الأسلاك غير المتوافقة مع تنبيه في التشخيص.'
          : lang === 'en'
            ? 'Compatible wires were remapped to the new terminals.'
            : 'تمت إعادة ربط الأسلاك المتوافقة بالأطراف الجديدة.'
      );
    },
    [pushUndo, appendLog, lang]
  );

  // Feature 4: Safe Component Type Conversion — never silently deletes incompatible wires
  const handleReplaceComponent = useCallback(
    (compId: string, newType: ComponentType) => {
      const sheet = activeSheetRef.current;
      const oldComp = sheet.components.find((c) => c.id === compId);
      if (!oldComp || oldComp.type === newType) return;
      const analysis = analyzeComponentConversion(sheet, compId, newType);
      if (!analysis) return;

      if (analysis.incompatibleWires.length > 0) {
        setPendingConversion({ compId, newType, analysis });
        return;
      }

      executeComponentConversion(compId, newType, 'disconnect_incompatible');
    },
    [executeComponentConversion]
  );

  // Split a wire and insert a 4-way Junction Node snapped to grid
  const handleAddJunctionOnWire = useCallback(
    (wireId: string) => {
      if (!isPro) {
        requireProTool('advanced_edit', () => {});
        return;
      }
      setDoc((prev) => {
        pushUndo(prev);
        return updateActiveSheetInDoc(prev, (sheet) => {
          const w = sheet.wires.find((x) => x.id === wireId);
          if (!w) return sheet;
          const fc = sheet.components.find((c) => c.id === w.fromCompId);
          const tc = sheet.components.find((c) => c.id === w.toCompId);
          if (!fc || !tc) return sheet;
          const p1 = getPinWorldPos(fc, w.fromPinId);
          const p2 = getPinWorldPos(tc, w.toPinId);
          const pts = [p1, ...w.waypoints, p2];
          const midIdx = Math.floor((pts.length - 1) / 2);
          const a = pts[midIdx];
          const b = pts[midIdx + 1];
          const jx = Math.round(((a.x + b.x) / 2) / GRID_SIZE) * GRID_SIZE;
          const jy = Math.round(((a.y + b.y) / 2) / GRID_SIZE) * GRID_SIZE;
          const horiz = Math.abs(b.x - a.x) >= Math.abs(b.y - a.y);

          const juncId = `c_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`;
          const juncTag = getNextTag('X', sheet.components.map((c) => c.tag));
          const juncComp: SchematicComponent = {
            id: juncId,
            type: 'junction_node',
            tag: juncTag,
            x: jx,
            y: jy,
            rotation: 0,
            params: {},
          };

          const w1: SchematicWire = {
            ...w,
            id: `w_${Date.now()}_a`,
            toCompId: juncId,
            toPinId: horiz ? (b.x >= a.x ? 'L' : 'R') : b.y >= a.y ? 'T' : 'B',
            waypoints: w.waypoints.slice(0, midIdx),
          };
          const w2: SchematicWire = {
            ...w,
            id: `w_${Date.now()}_b`,
            fromCompId: juncId,
            fromPinId: horiz ? (b.x >= a.x ? 'R' : 'L') : b.y >= a.y ? 'B' : 'T',
            waypoints: w.waypoints.slice(midIdx),
          };

          setSelectedCompIds([juncId]);
          setSelectedWireId(null);
          return {
            ...sheet,
            components: [...sheet.components, juncComp],
            wires: [...sheet.wires.filter((x) => x.id !== wireId), w1, w2],
          };
        });
      });
    },
    [pushUndo]
  );

  // Reset a tripped circuit breaker (MCB / MCCB / RCCB)
  const handleResetBreaker = useCallback(
    (compId: string) => {
      if (!memoryRef.current.breakerTripped) memoryRef.current.breakerTripped = {};
      if (!memoryRef.current.breakerHeat) memoryRef.current.breakerHeat = {};
      memoryRef.current.breakerTripped[compId] = false;
      memoryRef.current.breakerHeat[compId] = 0;
      handleUpdateCompParams(compId, { closed: true });
      soundEngine.playBreakerSnap(true);
      appendLog(
        'info',
        lang === 'en' ? 'Breaker Reset' : 'إعادة توصيل القاطع',
        lang === 'en' ? 'Cleared overcurrent trip latch and closed breaker.' : 'تم تصفير حالة الفصل المغناطيسي/الحراري وإغلاق القاطع.'
      );
    },
    [handleUpdateCompParams, appendLog, lang]
  );

  const handleOpenComponentEditorFromComp = useCallback(
    (comp?: SchematicComponent) => {
      requireProTool('component_editor', () => {
        if (comp?.params.libraryId) {
          const all = getAllLibraryComponentsWithCustom();
          const found = all.find((r) => r.id === comp.params.libraryId) ?? null;
          setEditingLibraryRecord(found);
        } else {
          setEditingLibraryRecord(null);
        }
        setComponentEditorOpen(true);
      });
    },
    [requireProTool]
  );

  const handleOpenComponentEditorFromRecord = useCallback(
    (rec?: LibraryComponentRecord | null) => {
      requireProTool('component_editor', () => {
        setEditingLibraryRecord(rec ?? null);
        setComponentEditorOpen(true);
      });
    },
    [requireProTool]
  );

  const handleSaveCustomComponent = useCallback(
    (record: LibraryComponentRecord) => {
      saveCustomComponent(record);
      setComponentEditorOpen(false);
      appendLog(
        'success',
        lang === 'en' ? `Saved Custom 2D Symbol: ${record.nameEn}` : `تم حفظ المكون المخصص: ${record.nameAr}`,
        lang === 'en'
          ? 'Available immediately in the sidebar library and full catalog.'
          : 'أصبح جاهزاً للإدراج والتوصيل فوراً من القائمة الجانبية والمكتبة.'
      );
    },
    [appendLog, lang]
  );

  const handleDeleteCustomComponent = useCallback(
    (id: string) => {
      deleteCustomComponent(id);
      setComponentEditorOpen(false);
      appendLog(
        'info',
        lang === 'en' ? 'Deleted Custom Component' : 'تم حذف المكون المخصص',
        lang === 'en' ? 'Removed from custom library.' : 'تمت إزالته من مكتبة المكونات المخصصة.'
      );
    },
    [appendLog, lang]
  );

  const handleAddNoteAt = useCallback(
    (x: number, y: number) => {
      const note: SchematicNote = {
        id: `n_${Date.now()}`,
        x,
        y,
        text: lang === 'en' ? 'Engineering Note' : 'ملاحظة هندسية',
        fontSize: 12,
      };
      setDoc((prev) => {
        pushUndo(prev);
        return updateActiveSheetInDoc(prev, (sheet) => ({
          ...sheet,
          notes: [...sheet.notes, note],
        }));
      });
      setSelectedNoteId(note.id);
      setSelectedCompIds([]);
      setSelectedWireId(null);
      setTool('select');
    },
    [lang, pushUndo]
  );

  const handleMoveNote = useCallback((id: string, x: number, y: number) => {
    setDoc((prev) =>
      updateActiveSheetInDoc(prev, (sheet) => ({
        ...sheet,
        notes: sheet.notes.map((n) => (n.id === id ? { ...n, x, y } : n)),
      }))
    );
  }, []);

  const handleUpdateNote = useCallback((id: string, patch: Partial<SchematicNote>) => {
    setDoc((prev) =>
      updateActiveSheetInDoc(prev, (sheet) => ({
        ...sheet,
        notes: sheet.notes.map((n) => (n.id === id ? { ...n, ...patch } : n)),
      }))
    );
  }, []);

  const handleDeleteNote = useCallback(
    (id: string) => {
      setDoc((prev) => {
        pushUndo(prev);
        return updateActiveSheetInDoc(prev, (sheet) => ({
          ...sheet,
          notes: sheet.notes.filter((n) => n.id !== id),
        }));
      });
      setSelectedNoteId(null);
    },
    [pushUndo]
  );

  // Multi-Sheet Operations
  const sheets = doc.sheets ?? [activeSheet];

  const handleSwitchSheet = (sheetId: string) => {
    const target = sheets.find((s) => s.id === sheetId);
    if (!target) return;
    memoryRef.current = createInitialMemory();
    prevStateRef.current = null;
    setSelectedCompIds([]);
    setSelectedWireId(null);
    setSelectedNoteId(null);
    setDoc((prev) => ({
      ...prev,
      activeSheetId: target.id,
      components: target.components,
      wires: target.wires,
      notes: target.notes,
      diagramType: target.diagramType,
    }));
    fitCircuitInView(target);
  };

  const handleAddSheet = () => {
    requireProTool('multi_sheet', () => {
      const idx = sheets.length + 1;
      const newSheet: SchematicSheet = {
        id: `sheet_${Date.now()}`,
        name: lang === 'en' ? `Sheet ${idx}` : `صفحة ${idx}`,
        diagramType: 'control',
        components: [],
        wires: [],
        notes: [],
      };
      setDoc((prev) => {
        pushUndo(prev);
        return {
          ...prev,
          sheets: [...(prev.sheets ?? [activeSheet]), newSheet],
          activeSheetId: newSheet.id,
          components: [],
          wires: [],
          notes: [],
          diagramType: newSheet.diagramType,
        };
      });
      setMode('edit');
      setSimRunning(false);
      setSelectedCompIds([]);
    });
  };

  const handleDuplicateSheet = () => {
    requireProTool('multi_sheet', () => {
      const idx = sheets.length + 1;
      const copy: SchematicSheet = {
        ...JSON.parse(JSON.stringify(activeSheet)),
        id: `sheet_${Date.now()}`,
        name: `${activeSheet.name} (${idx})`,
      };
      setDoc((prev) => {
        pushUndo(prev);
        return {
          ...prev,
          sheets: [...(prev.sheets ?? [activeSheet]), copy],
          activeSheetId: copy.id,
          components: copy.components,
          wires: copy.wires,
          notes: copy.notes,
          diagramType: copy.diagramType,
        };
      });
    });
  };

  const handleDeleteSheet = (sheetId: string) => {
    if (sheets.length <= 1) return;
    const remaining = sheets.filter((s) => s.id !== sheetId);
    const nextActive = remaining[0];
    setDoc((prev) => {
      pushUndo(prev);
      return {
        ...prev,
        sheets: remaining,
        activeSheetId: nextActive.id,
        components: nextActive.components,
        wires: nextActive.wires,
        notes: nextActive.notes,
        diagramType: nextActive.diagramType,
      };
    });
  };

  const handleChangeSheetDiagramType = (diagramType: DiagramType) => {
    setDoc((prev) =>
      updateActiveSheetInDoc(prev, (sheet) => ({ ...sheet, diagramType }))
    );
  };

  // Overload TEST & RESET
  const handleTriggerOverloadTest = useCallback(
    (tag: string) => {
      memoryRef.current.overloadTestTripped[tag] = true;
      memoryRef.current.overloadTripped[tag] = true;
      memoryRef.current.thermalPercent[tag] = 100;
      if (!simRunning) setSimRunning(true);
    },
    [simRunning]
  );

  const handleResetOverload = useCallback(
    (tag: string) => {
      memoryRef.current.overloadTestTripped[tag] = false;
      memoryRef.current.overloadTripped[tag] = false;
      memoryRef.current.thermalPercent[tag] = 0;
      soundEngine.playButtonClick();
      appendLog('info', `إعادة ضبط الأوفرلود ${tag}`, `تم تصفير حماية ${tag} وعادت الملامسات 95-96 للإغلاق.`);
    },
    [appendLog]
  );

  // Direct Canvas Simulation Interactions
  const buttonPressTimeRef = useRef<Record<string, number>>({});

  const handleSimInteractDown = useCallback(
    (comp: SchematicComponent) => {
      if (!simRunning) return;
      if (comp.type === 'pb_no' || comp.type === 'pb_nc') {
        soundEngine.playButtonClick();
        buttonPressTimeRef.current[comp.id] = Date.now();
        handleUpdateCompParams(comp.id, { closed: true });
      }
    },
    [simRunning, handleUpdateCompParams]
  );

  const handleSimInteractUp = useCallback(
    (comp: SchematicComponent) => {
      if (comp.type === 'pb_no' || comp.type === 'pb_nc') {
        const pressedAt = buttonPressTimeRef.current[comp.id] ?? 0;
        const remaining = Math.max(0, 160 - (Date.now() - pressedAt));
        if (remaining > 0) {
          window.setTimeout(() => handleUpdateCompParams(comp.id, { closed: false }), remaining);
        } else {
          handleUpdateCompParams(comp.id, { closed: false });
        }
      }
    },
    [handleUpdateCompParams]
  );

  const handleSimInteractClick = useCallback(
    (comp: SchematicComponent) => {
      if (!simRunning) return;
      if (
        comp.type === 'mcb_3p' ||
        comp.type === 'mcb_1p' ||
        comp.type === 'mccb_3p' ||
        comp.type === 'rccb_4p' ||
        comp.type === 'fuse_1p' ||
        comp.type === 'battery_24v'
      ) {
        const wasTripped = Boolean(memoryRef.current.breakerTripped?.[comp.id]);
        if (wasTripped) {
          handleResetBreaker(comp.id);
          return;
        }
        const nextClosed = comp.params.closed === false;
        soundEngine.playBreakerSnap(nextClosed);
        handleUpdateCompParams(comp.id, { closed: nextClosed });
      } else if (comp.type === 'gen_3p') {
        const order: Array<'RUN' | 'AUTO' | 'STOP'> = ['RUN', 'AUTO', 'STOP'];
        const cur = comp.params.generatorMode ?? 'RUN';
        const next = order[(order.indexOf(cur) + 1) % order.length];
        soundEngine.playButtonClick();
        handleUpdateCompParams(comp.id, { generatorMode: next });
      } else if (comp.type === 'ats_switch') {
        const order: Array<'AUTO' | 'MAINS_ONLY' | 'GEN_ONLY'> = ['AUTO', 'MAINS_ONLY', 'GEN_ONLY'];
        const cur = comp.params.atsMode ?? 'AUTO';
        const next = order[(order.indexOf(cur) + 1) % order.length];
        soundEngine.playButtonClick();
        handleUpdateCompParams(comp.id, { atsMode: next });
      } else if (comp.type === 'estop_nc') {
        const nextLatched = !comp.params.latched;
        soundEngine.playBreakerSnap(!nextLatched);
        handleUpdateCompParams(comp.id, { latched: nextLatched });
      } else if (comp.type === 'selector_2p') {
        soundEngine.playButtonClick();
        handleUpdateCompParams(comp.id, { closed: !comp.params.closed });
      } else if (comp.type === 'selector_3p') {
        soundEngine.playButtonClick();
        handleUpdateCompParams(comp.id, { position: ((comp.params.position ?? 0) + 1) % 3 });
      } else if (
        comp.type === 'sensor_inductive' ||
        comp.type === 'sensor_capacitive' ||
        comp.type === 'sensor_photo' ||
        comp.type === 'limit_no' ||
        comp.type === 'limit_nc'
      ) {
        soundEngine.playButtonClick();
        handleUpdateCompParams(comp.id, { triggered: !comp.params.triggered });
      } else if (
        comp.type === 'overload_3p' ||
        comp.type === 'overload_nc' ||
        comp.type === 'overload_no'
      ) {
        if (memoryRef.current.overloadTripped[comp.tag]) {
          handleResetOverload(comp.tag);
        } else {
          handleTriggerOverloadTest(comp.tag);
        }
      } else if (comp.type === 'generic_symbol') {
        const beh = comp.params.genericBehavior ?? 'pass';
        if (beh === 'sensor') {
          soundEngine.playButtonClick();
          handleUpdateCompParams(comp.id, { triggered: !comp.params.triggered });
        } else if (beh === 'switch_no' || beh === 'switch_nc' || beh === 'pass') {
          soundEngine.playButtonClick();
          handleUpdateCompParams(comp.id, { closed: !(comp.params.closed ?? beh === 'pass') });
        }
      }
    },
    [simRunning, handleUpdateCompParams, handleResetBreaker, handleResetOverload, handleTriggerOverloadTest]
  );

  // Keyboard Shortcuts (Undo, Redo, Copy, Paste, Rotate R, Delete, Tools)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        document.activeElement?.tagName === 'SELECT'
      ) {
        return;
      }
      const key = e.key.toLowerCase();
      if ((e.key === 'Delete' || e.key === 'Backspace') && mode === 'edit') {
        if (selectedCompIds.length > 0) handleDeleteComps(selectedCompIds);
        else if (selectedWireId) handleDeleteWire(selectedWireId);
        else if (selectedNoteId) handleDeleteNote(selectedNoteId);
      } else if ((e.ctrlKey || e.metaKey) && key === 'z' && !e.shiftKey && mode === 'edit') {
        e.preventDefault();
        handleUndo();
      } else if (
        (e.ctrlKey || e.metaKey) &&
        (key === 'y' || (key === 'z' && e.shiftKey)) &&
        mode === 'edit'
      ) {
        e.preventDefault();
        handleRedo();
      } else if ((e.ctrlKey || e.metaKey) && key === 'c' && mode === 'edit') {
        e.preventDefault();
        handleCopySelected();
      } else if ((e.ctrlKey || e.metaKey) && key === 'v' && mode === 'edit') {
        e.preventDefault();
        handlePaste();
      } else if (key === 'r' && mode === 'edit' && selectedCompIds.length === 1) {
        const c = activeSheetRef.current.components.find((x) => x.id === selectedCompIds[0]);
        if (c) {
          const nextRot = (((c.rotation ?? 0) + 90) % 360) as 0 | 90 | 180 | 270;
          handleUpdateComp(c.id, { rotation: nextRot });
        }
      } else if (key === 'w' && mode === 'edit') {
        setTool('wire');
      } else if (key === 'v' && mode === 'edit') {
        setTool('select');
      } else if (key === 'b' && mode === 'edit') {
        setTool('box');
      } else if (key === 't' && mode === 'edit') {
        setTool('note');
      } else if (e.key === 'Escape') {
        setTool('select');
        setSelectedCompIds([]);
        setSelectedWireId(null);
        setSelectedNoteId(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    mode,
    selectedCompIds,
    selectedWireId,
    selectedNoteId,
    handleDeleteComps,
    handleDeleteWire,
    handleDeleteNote,
    handleUndo,
    handleRedo,
    handleCopySelected,
    handlePaste,
    handleUpdateComp,
  ]);

  // Export & Import (JSON, SVG, PNG, PDF, Print)
  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
    void saveOrDownloadBlob(blob, `${doc.id || 'circuit'}.json`, 'application/json', false);
  };

  const handleImportFile = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result);
      if (file.name.toLowerCase().endsWith('.svg') || content.trim().startsWith('<')) {
        const parsedSvg = parseProjectFromSvgText(content);
        if (parsedSvg) {
          void handleImportDocument(parsedSvg);
          appendLog('success', 'تم استيراد مخطط SVG', `تم استرجاع المشروع "${parsedSvg.name}" بنجاح.`);
          return;
        }
      }
      try {
        const parsed = JSON.parse(content) as CircuitDocument;
        if (Array.isArray(parsed.components) && Array.isArray(parsed.wires)) {
          void handleImportDocument(parsed);
          return;
        }
      } catch {
        // fall through
      }
      appendLog('error', 'فشل استيراد الملف', 'تأكد من اختيار ملف مشروع JSON أو SVG مُصدَّر من المحاكي.');
    };
    reader.readAsText(file);
  };

  const selectedWire = useMemo(
    () => activeSheet.wires.find((w) => w.id === selectedWireId) ?? null,
    [activeSheet.wires, selectedWireId]
  );

  const selectedNote = useMemo(
    () => activeSheet.notes.find((n) => n.id === selectedNoteId) ?? null,
    [activeSheet.notes, selectedNoteId]
  );

  const resolvedActiveTitleBlock = useMemo(
    () => resolveTitleBlock(doc, activeSheet, lang),
    [doc, activeSheet, lang]
  );

  if (activeView === 'library') {
    return (
      <>
        <ElectricalLibraryPage
          initialRecordId={libraryFocusId}
          standard={standard}
          canvasTheme={canvasTheme}
          lang={lang}
          onChangeStandard={setStandard}
          onChangeCanvasTheme={setCanvasTheme}
          onBackToLab={() => setActiveView('lab')}
          onOpenComponentEditor={handleOpenComponentEditorFromRecord}
          onAddToLab={(rec, cfg) => handleAddFromLibrary(rec, cfg)}
        />
        <ComponentEditorModal
          key={editingLibraryRecord?.id ?? (componentEditorOpen ? 'new-lib' : 'closed-lib')}
          open={componentEditorOpen}
          lang={lang}
          initialRecord={editingLibraryRecord}
          onClose={() => setComponentEditorOpen(false)}
          onSave={handleSaveCustomComponent}
          onDelete={handleDeleteCustomComponent}
        />
      </>
    );
  }

  const activeSheetIndex = Math.max(
    1,
    sheets.findIndex((s) => s.id === activeSheet.id) + 1
  );

  const canDeleteAny =
    selectedCompIds.length > 0 || Boolean(selectedWireId) || Boolean(selectedNoteId);

  const handleDeleteActiveSelection = () => {
    if (selectedCompIds.length > 0) {
      handleDeleteComps(selectedCompIds);
    } else if (selectedWireId) {
      handleDeleteWire(selectedWireId);
    } else if (selectedNoteId) {
      handleDeleteNote(selectedNoteId);
    }
  };

  const handleRotateSelected = () => {
    if (selectedCompIds.length === 0) return;
    pushUndo(docRef.current);
    const selectedSet = new Set(selectedCompIds);
    setDoc((prev) =>
      updateActiveSheetInDoc(prev, (sheet) => ({
        ...sheet,
        components: sheet.components.map((c) => {
          if (!selectedSet.has(c.id)) return c;
          const nextRot = ((((c.rotation ?? 0) + 90) % 360) as 0 | 90 | 180 | 270);
          return { ...c, rotation: nextRot };
        }),
      }))
    );
    soundEngine.playButtonClick();
  };

  const handleSelectCadTool = (t: CanvasTool) => {
    if (t === 'note') {
      requireProTool('tool_note', () => {
        setTool('note');
        if (mode !== 'edit') {
          setMode('edit');
          setSimRunning(false);
          memoryRef.current.energizedTags = {};
        }
      });
      return;
    }
    if (t === 'measure') {
      requireProTool('tool_measure', () => setTool('measure'));
      return;
    }
    if (t === 'box') {
      requireProTool('tool_box', () => {
        setTool('box');
        if (mode !== 'edit') {
          setMode('edit');
          setSimRunning(false);
          memoryRef.current.energizedTags = {};
        }
      });
      return;
    }
    setTool(t);
    if (t === 'select' || t === 'wire') {
      if (mode !== 'edit') {
        setMode('edit');
        setSimRunning(false);
        memoryRef.current.energizedTags = {};
      }
    }
  };

  const handleQuickSave = () => {
    void persistProjectNow();
    soundEngine.playButtonClick();
    appendLog(
      'success',
      lang === 'en' ? 'Project Saved' : 'تم حفظ المشروع بنجاح',
      lang === 'en'
        ? `Saved "${doc.name}" (${sheets.length} sheet(s)) in IndexedDB.`
        : `تم حفظ "${doc.name}" (${sheets.length} صفحة) داخل قاعدة البيانات الدائمة.`
    );
  };

  const handleToggleLibraryPanel = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setMobilePanel((p) => (p === 'library' ? 'none' : 'library'));
    } else {
      setShowLibrary((v) => !v);
    }
  };

  const handleToggleInspectorPanel = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      setMobilePanel((p) => (p === 'inspector' ? 'none' : 'inspector'));
    } else {
      setShowInspector((v) => !v);
    }
  };

  return (
    <div
      className="w-full h-dvh flex flex-col bg-[#141519] text-slate-100 overflow-hidden"
      dir={lang === 'en' ? 'ltr' : 'rtl'}
    >
      {/* Top Matte Charcoal CAD Toolbar */}
      <TopBar
        circuitName={doc.name}
        simRunning={simRunning && mode === 'sim'}
        mode={mode}
        tool={tool}
        standard={standard}
        canvasTheme={canvasTheme}
        lang={lang}
        libraryOpen={showLibrary || mobilePanel === 'library'}
        inspectorOpen={showInspector || mobilePanel === 'inspector'}
        showGrid={showGrid}
        showRulers={showRulers}
        showTitleBlock={doc.showTitleBlock !== false}
        saveStatus={saveStatus}
        lastSavedAt={lastSavedAt}
        logCount={logs.length}
        unreadFaults={unreadFaults}
        muted={muted}
        canUndo={undoStack.length > 0}
        canRedo={redoStack.length > 0}
        canDelete={canDeleteAny}
        canRotate={selectedCompIds.length > 0}
        canCopy={selectedCompIds.length > 0}
        canPaste={Boolean(clipboard && clipboard.components.length > 0)}
        canZoomToSelection={canDeleteAny}
        showTerminals={showTerminals}
        showFlowParticles={showFlowParticles}
        zoom={zoom}
        isPro={isPro}
        showInstallButton={!isInstalled}
        onInstallOrOpenHub={() => {
          if (isInstallable) {
            void promptInstall();
          } else {
            setInstallHubOpen(true);
          }
        }}
        onOpenPlayHub={() => setInstallHubOpen(true)}
        onOpenProModal={() => openProModal(null)}
        onToggleLibrary={handleToggleLibraryPanel}
        onToggleInspector={handleToggleInspectorPanel}
        solarSimOpen={solarSimOpen}
        onOpenSolarSim={() => setSolarSimOpen(true)}
        realisticHardware={realisticHardware}
        onToggleRealisticHardware={() => setRealisticHardware((v) => !v)}
        onStartSim={() => {
          setMode('sim');
          setTool('select');
          setSimRunning(true);
          soundEngine.playButtonClick();
        }}
        onStopSim={() => {
          setSimRunning(false);
          setMode('edit');
          memoryRef.current.energizedTags = {};
          soundEngine.playButtonClick();
        }}
        onOpenLog={() => {
          setLogOpen(true);
          setUnreadFaults(0);
        }}
        onSelectTool={handleSelectCadTool}
        onRotateSelected={handleRotateSelected}
        onDeleteSelected={handleDeleteActiveSelection}
        onQuickSave={handleQuickSave}
        onNewProject={() => void handleCreateNewProject()}
        onOpenProjectManager={() => void handleOpenProjectManager()}
        onOpenProjectInfo={() => setProjectInfoOpen(true)}
        onExportPdfQuick={() => requireProTool('pdf_export', () => setPdfExportOpen(true))}
        onStandardChange={(std) => {
          if (std === 'ANSI') {
            requireProTool('ansi_standard', () => setStandard('ANSI'));
          } else {
            setStandard(std);
          }
        }}
        onCanvasThemeChange={setCanvasTheme}
        onToggleGrid={() => setShowGrid((g) => !g)}
        onToggleRulers={() => setShowRulers((r) => !r)}
        onToggleTitleBlock={() =>
          handleUpdateProjectInfo({ showTitleBlock: doc.showTitleBlock === false })
        }
        onLangChange={setLang}
        onToggleMute={() => {
          const next = !muted;
          setMuted(next);
          soundEngine.setMuted(next);
        }}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onCopy={handleCopySelected}
        onPaste={handlePaste}
        onZoomIn={handleZoomIn}
        onZoomOut={handleZoomOut}
        onResetZoom={handleResetZoom}
        onZoomToSelection={handleZoomToSelection}
        onFitView={() => fitCircuitInView(activeSheet)}
        onToggleTerminals={() => setShowTerminals((s) => !s)}
        onToggleFlowParticles={() => setShowFlowParticles((s) => !s)}
        onOpenProjectsModal={() => requireProTool('export_pack', () => setProjectsModalOpen(true))}
        onOpenFullLibrary={() =>
          requireProTool('full_library', () => {
            setLibraryFocusId(null);
            setActiveView('library');
          })
        }
        onOpenAbout={() => setAboutOpen(true)}
      />

      {/* Main Workspace (Forced LTR Flex Row so Dark Library is ALWAYS on the LEFT & CAD Sheet is in CENTER) */}
      <div dir="ltr" className="flex-1 flex min-h-0 relative">
        {/* LEFT: Dark 3-Column 20-Category Component Library Sidebar (Desktop) */}
        {showLibrary && (
          <div className="hidden md:block h-full z-20 shrink-0">
            <ComponentLibrary
              onAddComponent={(type) => handleAddComponent(type)}
              onAddLibraryRecord={(rec) => handleAddFromLibrary(rec)}
              onOpenFullLibrary={() =>
                requireProTool('full_library', () => {
                  setLibraryFocusId(null);
                  setActiveView('library');
                })
              }
              onOpenComponentEditor={() => handleOpenComponentEditorFromRecord(null)}
              isPro={isPro}
              onRequestPro={(p) => openProModal(p)}
              mode={mode}
              standard={standard}
              lang={lang}
              onSwitchToEdit={() => {
                setMode('edit');
                setSimRunning(false);
              }}
            />
          </div>
        )}

        {/* RIGHT / CENTER: Large White 2D CAD Drawing Sheet + Rulers + Multi-Page Sheet Tabs */}
        <main ref={canvasWrapRef} className="flex-1 flex flex-col relative min-w-0 h-full">
          <div className="flex-1 relative min-h-0">
            <SchematicCanvas
              svgRef={svgRef}
              components={activeSheet.components}
              wires={activeSheet.wires}
              notes={activeSheet.notes}
              simState={simState}
              mode={mode}
              tool={tool}
              standard={standard}
              canvasTheme={canvasTheme}
              lang={lang}
              selectedCompIds={selectedCompIds}
              selectedWireId={selectedWireId}
              selectedNoteId={selectedNoteId}
              showTerminals={showTerminals}
              showUnusedTerminals={showUnusedTerminals}
              showFlowParticles={showFlowParticles}
              realisticHardware={realisticHardware}
              showGrid={showGrid}
              showRulers={showRulers}
              projectName={doc.name}
              sheetName={activeSheet.name}
              sheetIndex={activeSheetIndex}
              sheetCount={sheets.length}
              titleBlock={resolvedActiveTitleBlock}
              showTitleBlock={doc.showTitleBlock !== false}
              pageLabel={activeSheet.pageNumber?.trim() || `${activeSheetIndex} / ${sheets.length}`}
              onEditTitleBlock={() => setProjectInfoOpen(true)}
              zoom={zoom}
              pan={pan}
              onZoomChange={setZoom}
              onPanChange={setPan}
              onZoomIn={handleZoomIn}
              onZoomOut={handleZoomOut}
              onResetZoom={handleResetZoom}
              onFitView={() => fitCircuitInView(activeSheet)}
              onZoomToSelection={handleZoomToSelection}
              onSelectComps={(ids) => {
                setSelectedCompIds(ids);
                if (ids.length > 0 && typeof window !== 'undefined' && window.innerWidth >= 1024) {
                  setShowInspector(true);
                }
              }}
              onSelectWire={(id) => {
                setSelectedWireId(id);
                if (id && typeof window !== 'undefined' && window.innerWidth >= 1024) {
                  setShowInspector(true);
                }
              }}
              onSelectNote={(id) => {
                setSelectedNoteId(id);
                if (id && typeof window !== 'undefined' && window.innerWidth >= 1024) {
                  setShowInspector(true);
                }
              }}
              onBeginCompDrag={() => pushUndo(docRef.current)}
              onMoveComps={handleMoveComps}
              onMoveNote={handleMoveNote}
              onAddNoteAt={handleAddNoteAt}
              onAddWire={handleAddWire}
              onSimInteractDown={handleSimInteractDown}
              onSimInteractUp={handleSimInteractUp}
              onSimInteractClick={handleSimInteractClick}
              onCompDoubleOpenProps={(c) => {
                setSelectedCompIds([c.id]);
                if (typeof window !== 'undefined' && window.innerWidth < 768) {
                  setMobilePanel('inspector');
                } else {
                  setShowInspector(true);
                }
              }}
              onDropCatalogItem={(type, x, y) =>
                handleAddComponent(type as ComponentType, x, y)
              }
              onDropLibraryItem={(libId, x, y) => {
                const rec = getAllLibraryComponentsWithCustom().find((r) => r.id === libId);
                if (rec) handleAddFromLibrary(rec, undefined, x, y);
              }}
            />

          </div>
        </main>

        {/* RIGHT: Collapsible Inspector & Terminals Window (Desktop) */}
        {showInspector && (
          <div dir={lang === 'en' ? 'ltr' : 'rtl'} className="hidden md:block h-full z-20 shrink-0">
            <InspectorPanel
              mode={mode}
              lang={lang}
              standard={standard}
              components={activeSheet.components}
              wires={activeSheet.wires}
              selectedCompIds={selectedCompIds}
              selectedWire={selectedWire}
              selectedNote={selectedNote}
              simState={simState}
              showUnusedTerminals={showUnusedTerminals}
              onToggleShowUnusedTerminals={() => setShowUnusedTerminals((v) => !v)}
              onUpdateComp={handleUpdateComp}
              onUpdateCompParams={handleUpdateCompParams}
              onReplaceComponent={handleReplaceComponent}
              onUngroupTerminals={handleUngroupTerminals}
              onRegroupTerminals={handleRegroupTerminals}
              onDeleteComps={handleDeleteComps}
              onDuplicateComp={handleDuplicateComp}
              onCopySelected={handleCopySelected}
              onAlignSelected={handleAlignSelected}
              onUpdateWire={handleUpdateWire}
              onAddJunctionOnWire={handleAddJunctionOnWire}
              onDeleteWire={handleDeleteWire}
              onUpdateNote={handleUpdateNote}
              onDeleteNote={handleDeleteNote}
              onTriggerOverloadTest={handleTriggerOverloadTest}
              onResetOverload={handleResetOverload}
              onResetBreaker={handleResetBreaker}
              onSelectComp={(id) => setSelectedCompIds([id])}
              onInspectInLibrary={handleInspectInLibrary}
              onOpenComponentEditor={handleOpenComponentEditorFromComp}
            />
          </div>
        )}
      </div>

      {/* Mobile-First Fixed Bottom CAD Toolbar (Non-Overlapping Flex Flow) */}
      <nav
        dir="ltr"
        aria-label={lang === 'en' ? 'Mobile CAD Toolbar' : 'شريط أدوات الرسم للهاتف'}
        className="no-print md:hidden shrink-0 bg-[#141519] border-t border-[#262830] relative z-30 select-none pb-[env(safe-area-inset-bottom)]"
      >
        {/* Expandable Inline Zoom Popover */}
        {mobileZoomOpen && (
          <>
            <div
              className="fixed inset-0 z-30"
              onClick={() => setMobileZoomOpen(false)}
            />
            <div className="absolute bottom-full inset-x-2 mb-1.5 z-40 bg-[#16171d]/98 border border-[#2d303b] rounded-xl shadow-2xl p-1.5 flex items-center justify-between gap-1">
              <button
                type="button"
                onClick={handleZoomOut}
                className="h-10 flex-1 rounded-lg bg-[#20222a] active:bg-[#2a2d37] text-neutral-100 flex items-center justify-center gap-1 text-xs font-bold"
              >
                <ZoomOut className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={handleResetZoom}
                className="h-10 px-3 rounded-lg bg-[#20222a] active:bg-[#2a2d37] text-[#82cfa0] flex items-center justify-center gap-1 text-xs font-mono-num font-bold"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>100%</span>
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                className="h-10 flex-1 rounded-lg bg-[#20222a] active:bg-[#2a2d37] text-neutral-100 flex items-center justify-center gap-1 text-xs font-bold"
              >
                <ZoomIn className="w-4 h-4" />
              </button>
              <button
                type="button"
                disabled={!canDeleteAny}
                onClick={() => {
                  handleZoomToSelection();
                  setMobileZoomOpen(false);
                }}
                className={`h-10 px-2.5 rounded-lg flex items-center justify-center gap-1 text-[11px] font-bold ${
                  canDeleteAny
                    ? 'bg-sky-600/20 border border-sky-500/40 text-sky-300 active:bg-sky-600/35'
                    : 'bg-[#1a1c22] text-neutral-600'
                }`}
              >
                <Focus className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Sel' : 'المحدد'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  fitCircuitInView(activeSheet);
                  setMobileZoomOpen(false);
                }}
                className="h-10 px-2.5 rounded-lg bg-emerald-600/20 border border-emerald-500/40 text-emerald-300 active:bg-emerald-600/35 flex items-center justify-center gap-1 text-[11px] font-bold"
              >
                <Maximize2 className="w-3.5 h-3.5" />
                <span>{lang === 'en' ? 'Fit' : 'الكل'}</span>
              </button>
            </div>
          </>
        )}

        <div className="no-scrollbar flex items-center gap-1 px-1.5 py-1 overflow-x-auto">
          {/* 1. Select */}
          <button
            type="button"
            onClick={() => {
              setMobileZoomOpen(false);
              handleSelectCadTool('select');
            }}
            className={`min-w-[52px] h-11 px-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold shrink-0 ${
              mode === 'edit' && tool === 'select'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-300 active:bg-[#1e2636]'
            }`}
          >
            <MousePointer2 className="w-4 h-4 shrink-0" />
            <span>{lang === 'en' ? 'Select' : 'تحديد'}</span>
          </button>

          {/* 2. Pan / Hand */}
          <button
            type="button"
            onClick={() => {
              setMobileZoomOpen(false);
              handleSelectCadTool('pan');
            }}
            className={`min-w-[52px] h-11 px-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold shrink-0 ${
              tool === 'pan'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-300 active:bg-[#1e2636]'
            }`}
          >
            <Hand className="w-4 h-4 shrink-0" />
            <span>{lang === 'en' ? 'Pan' : 'تحريك'}</span>
          </button>

          {/* 3. Wire */}
          <button
            type="button"
            onClick={() => {
              setMobileZoomOpen(false);
              handleSelectCadTool('wire');
            }}
            className={`min-w-[52px] h-11 px-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold shrink-0 ${
              mode === 'edit' && tool === 'wire'
                ? 'bg-emerald-600 text-white'
                : 'text-slate-300 active:bg-[#1e2636]'
            }`}
          >
            <Cable className="w-4 h-4 shrink-0" />
            <span>{lang === 'en' ? 'Wire' : 'أسلاك'}</span>
          </button>

          {/* 4. Rotate 90° */}
          <button
            type="button"
            disabled={selectedCompIds.length === 0}
            onClick={() => {
              setMobileZoomOpen(false);
              handleRotateSelected();
            }}
            className={`min-w-[50px] h-11 px-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold shrink-0 ${
              selectedCompIds.length > 0
                ? 'text-neutral-200 active:bg-[#24262f]'
                : 'text-neutral-600'
            }`}
          >
            <RotateCw className="w-4 h-4 shrink-0" />
            <span>{lang === 'en' ? 'Rotate' : 'تدوير'}</span>
          </button>

          {/* 5. Text (PRO) */}
          <button
            type="button"
            onClick={() => {
              setMobileZoomOpen(false);
              handleSelectCadTool('note');
            }}
            className={`relative min-w-[50px] h-11 px-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold shrink-0 ${
              mode === 'edit' && tool === 'note'
                ? 'bg-emerald-600 text-white'
                : 'text-neutral-300 active:bg-[#24262f]'
            }`}
          >
            {!isPro && <Lock className="w-2.5 h-2.5 text-amber-400 absolute top-1 right-1" />}
            <Type className="w-4 h-4 shrink-0" />
            <span>{lang === 'en' ? 'Text' : 'نص'}</span>
          </button>

          {/* 6. Delete */}
          <button
            type="button"
            disabled={!canDeleteAny}
            onClick={() => {
              setMobileZoomOpen(false);
              handleDeleteActiveSelection();
            }}
            className={`min-w-[50px] h-11 px-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold shrink-0 ${
              canDeleteAny
                ? 'text-rose-400 active:bg-rose-950/50'
                : 'text-neutral-600'
            }`}
          >
            <Trash2 className="w-4 h-4 shrink-0" />
            <span>{lang === 'en' ? 'Delete' : 'حذف'}</span>
          </button>

          {/* 6. Undo */}
          <button
            type="button"
            disabled={undoStack.length === 0}
            onClick={() => {
              setMobileZoomOpen(false);
              handleUndo();
            }}
            className={`min-w-[50px] h-11 px-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold shrink-0 ${
              undoStack.length > 0
                ? 'text-slate-200 active:bg-[#1e2636]'
                : 'text-slate-600'
            }`}
          >
            <Undo2 className="w-4 h-4 shrink-0" />
            <span>{lang === 'en' ? 'Undo' : 'تراجع'}</span>
          </button>

          {/* 7. Redo */}
          <button
            type="button"
            disabled={redoStack.length === 0}
            onClick={() => {
              setMobileZoomOpen(false);
              handleRedo();
            }}
            className={`min-w-[50px] h-11 px-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold shrink-0 ${
              redoStack.length > 0
                ? 'text-slate-200 active:bg-[#1e2636]'
                : 'text-slate-600'
            }`}
          >
            <Redo2 className="w-4 h-4 shrink-0" />
            <span>{lang === 'en' ? 'Redo' : 'إعادة'}</span>
          </button>

          {/* 8. Properties */}
          <button
            type="button"
            onClick={() => {
              setMobileZoomOpen(false);
              setMobilePanel((p) => (p === 'inspector' ? 'none' : 'inspector'));
            }}
            className={`relative min-w-[56px] h-11 px-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold shrink-0 ${
              mobilePanel === 'inspector'
                ? 'bg-sky-600 text-white'
                : 'text-sky-300 active:bg-[#1e2636]'
            }`}
          >
            <SlidersHorizontal className="w-4 h-4 shrink-0" />
            <span>{lang === 'en' ? 'Props' : 'خصائص'}</span>
            {canDeleteAny && mobilePanel !== 'inspector' && (
              <span className="absolute top-1 right-2 w-2 h-2 rounded-full bg-emerald-400" />
            )}
          </button>

          {/* 9. Zoom Popover */}
          <button
            type="button"
            onClick={() => setMobileZoomOpen((v) => !v)}
            className={`min-w-[56px] h-11 px-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold shrink-0 ${
              mobileZoomOpen
                ? 'bg-emerald-600 text-white'
                : 'text-slate-200 active:bg-[#1e2636]'
            }`}
          >
            <ZoomIn className="w-4 h-4 shrink-0" />
            <span className="font-mono-num">{Math.round(zoom * 100)}%</span>
          </button>

          {/* 10. Fit to Screen */}
          <button
            type="button"
            onClick={() => {
              setMobileZoomOpen(false);
              fitCircuitInView(activeSheet);
            }}
            className="min-w-[54px] h-11 px-1.5 rounded-lg flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold text-slate-200 active:bg-[#1e2636] shrink-0"
          >
            <Maximize2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{lang === 'en' ? 'Fit' : 'ملاءمة'}</span>
          </button>
        </div>
      </nav>

      {/* Mobile & Tablet Left Slide-Over Library Drawer (Matches Reference Mobile Layout!) */}
      {mobilePanel === 'library' && (
        <div
          dir="ltr"
          className="no-print md:hidden fixed inset-0 top-[52px] z-50 flex bg-black/50 backdrop-blur-[1px]"
        >
          <div className="w-[82vw] max-w-[330px] h-full shadow-2xl overflow-hidden flex flex-col bg-[#141519]">
            <ComponentLibrary
              onAddComponent={(type) => handleAddComponent(type)}
              onAddLibraryRecord={(rec) => handleAddFromLibrary(rec)}
              onOpenFullLibrary={() => {
                setMobilePanel('none');
                requireProTool('full_library', () => {
                  setLibraryFocusId(null);
                  setActiveView('library');
                });
              }}
              onOpenComponentEditor={() => {
                setMobilePanel('none');
                handleOpenComponentEditorFromRecord(null);
              }}
              isPro={isPro}
              onRequestPro={(p) => {
                setMobilePanel('none');
                openProModal(p);
              }}
              mode={mode}
              standard={standard}
              lang={lang}
              onSwitchToEdit={() => {
                setMode('edit');
                setSimRunning(false);
              }}
              onCloseMobile={() => setMobilePanel('none')}
            />
          </div>
          <div className="flex-1" onClick={() => setMobilePanel('none')} />
        </div>
      )}

      {/* Mobile & Tablet Bottom Inspector Sheet */}
      {mobilePanel === 'inspector' && (
        <div className="no-print md:hidden fixed inset-0 z-50 flex flex-col justify-end bg-black/55 backdrop-blur-[2px]">
          <div className="flex-1" onClick={() => setMobilePanel('none')} />
          <div className="relative w-full h-[76dvh] rounded-t-2xl overflow-hidden flex flex-col bg-[#141519] border-t border-[#2a2d36] shadow-2xl">
            <div className="shrink-0 pt-2.5 pb-1 flex items-center justify-center relative bg-[#141519]">
              <div className="w-10 h-1 rounded-full bg-neutral-600" />
              <button
                type="button"
                onClick={() => setMobilePanel('none')}
                className="absolute left-3 top-2 p-2 rounded-lg bg-[#20222a] text-neutral-300"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="flex-1 min-h-0 overflow-hidden">
              <InspectorPanel
                mode={mode}
                lang={lang}
                standard={standard}
                components={activeSheet.components}
                wires={activeSheet.wires}
                selectedCompIds={selectedCompIds}
                selectedWire={selectedWire}
                selectedNote={selectedNote}
                simState={simState}
                showUnusedTerminals={showUnusedTerminals}
                onToggleShowUnusedTerminals={() => setShowUnusedTerminals((v) => !v)}
                onUpdateComp={handleUpdateComp}
                onUpdateCompParams={handleUpdateCompParams}
                onReplaceComponent={handleReplaceComponent}
                onUngroupTerminals={handleUngroupTerminals}
                onRegroupTerminals={handleRegroupTerminals}
                onDeleteComps={handleDeleteComps}
                onDuplicateComp={handleDuplicateComp}
                onCopySelected={handleCopySelected}
                onAlignSelected={handleAlignSelected}
                onUpdateWire={handleUpdateWire}
                onAddJunctionOnWire={handleAddJunctionOnWire}
                onDeleteWire={handleDeleteWire}
                onUpdateNote={handleUpdateNote}
                onDeleteNote={handleDeleteNote}
                onTriggerOverloadTest={handleTriggerOverloadTest}
                onResetOverload={handleResetOverload}
                onResetBreaker={handleResetBreaker}
                onSelectComp={(id) => setSelectedCompIds([id])}
                onInspectInLibrary={handleInspectInLibrary}
                onOpenComponentEditor={(c) => {
                  setMobilePanel('none');
                  handleOpenComponentEditorFromComp(c);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Project Manager Home & Recent Projects Dashboard */}
      <ProjectManagerModal
        open={projectManagerOpen}
        isStartupMode={isStartupManager}
        lang={lang}
        projects={savedProjects}
        activeProjectId={doc.id}
        onClose={() => {
          setProjectManagerOpen(false);
          setIsStartupManager(false);
        }}
        onContinueLastProject={() => {
          setProjectManagerOpen(false);
          setIsStartupManager(false);
        }}
        onCreateNewProject={() => void handleCreateNewProject()}
        onOpenProject={(rec) => void handleOpenStoredProject(rec)}
        onRenameProject={(id, newName) => void handleRenameStoredProject(id, newName)}
        onDuplicateProject={(id) => void handleDuplicateStoredProject(id)}
        onDeleteProject={(id) => void handleDeleteStoredProject(id)}
        onImportFile={handleImportFile}
      />

      {/* Edit Project Information & Drawing Title Block Modal */}
      <ProjectInfoModal
        open={projectInfoOpen}
        lang={lang}
        doc={doc}
        activeSheet={activeSheet}
        sheetIndex={activeSheetIndex}
        sheetCount={sheets.length}
        onClose={() => setProjectInfoOpen(false)}
        onUpdateProjectInfo={handleUpdateProjectInfo}
        onUpdateSheetInfo={handleUpdateSheetInfo}
      />

      {/* CAD Print Preview & Multi-Page PDF Export Studio */}
      <PdfExportModal
        open={pdfExportOpen}
        lang={lang}
        doc={doc}
        activeSheet={activeSheet}
        standard={standard}
        canvasTheme={canvasTheme}
        showTerminals={showTerminals}
        onClose={() => setPdfExportOpen(false)}
        onOpenProjectInfo={() => setProjectInfoOpen(true)}
        onNotify={(title, detail) => appendLog('success', title, detail)}
      />

      {/* PNG, SVG, JSON Export & Import Modal */}
      <ProjectsExportModal
        open={projectsModalOpen}
        lang={lang}
        currentDoc={doc}
        onClose={() => setProjectsModalOpen(false)}
        onOpenProject={(loaded) => void handleImportDocument(loaded)}
        onExportPdf={() => {
          setProjectsModalOpen(false);
          setPdfExportOpen(true);
        }}
        onExportPng={() => {
          if (svgRef.current) {
            void exportSchematicPng(svgRef.current, doc, activeSheet, standard, canvasTheme, lang);
          }
        }}
        onExportSvg={() => {
          if (svgRef.current) {
            exportSchematicSvg(svgRef.current, doc, activeSheet, standard, canvasTheme, lang);
          }
        }}
        onExportJson={handleExportJson}
        onImportFile={handleImportFile}
        onPrint={() => {
          setProjectsModalOpen(false);
          setPdfExportOpen(true);
        }}
        onNotify={(title, detail) => appendLog('success', title, detail)}
      />

      {/* Custom 2D Component & Symbol Editor Modal */}
      <ComponentEditorModal
        key={editingLibraryRecord?.id ?? (componentEditorOpen ? 'new-lab' : 'closed-lab')}
        open={componentEditorOpen}
        lang={lang}
        initialRecord={editingLibraryRecord}
        onClose={() => setComponentEditorOpen(false)}
        onSave={handleSaveCustomComponent}
        onDelete={handleDeleteCustomComponent}
      />

      {/* ELAPPRO PRO ($9.90) Google Play Billing Upgrade Modal */}
      <ProUpgradeModal
        open={proModalOpen}
        lang={lang}
        subscription={subscription}
        prompt={proPrompt}
        billingNotice={billingNotice}
        onClose={() => {
          setProModalOpen(false);
          setProPrompt(null);
          setBillingNotice(null);
        }}
        onActivatePro={handleActivatePro}
        onRevertToFree={handleRevertToFree}
      />

      {/* Direct App Install & Google Play Publishing Hub */}
      <InstallAndPlayModal
        open={installHubOpen}
        lang={lang}
        isInstallable={isInstallable}
        isInstalled={isInstalled}
        isNativeAndroid={isNativeAndroid}
        isIOS={isIOS}
        onInstallApp={promptInstall}
        onClose={() => setInstallHubOpen(false)}
      />

      {/* About ELAPPRO Modal */}
      <AboutModal open={aboutOpen} lang={lang} onClose={() => setAboutOpen(false)} />

      {/* Feature 4: Safe Component Type Conversion Warning Modal (Never silently deletes wires) */}
      {pendingConversion && (
        <div className="no-print fixed inset-0 z-[75] flex items-center justify-center bg-black/70 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md bg-[#18191d] border border-[#2a2d36] rounded-xl shadow-2xl overflow-hidden text-slate-100">
            <div className="px-4 py-3 border-b border-[#262830] flex items-center justify-between bg-[#141519]">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'en'
                    ? 'Incompatible Wire Connections Warning'
                    : 'تحذير: توصيلات أسلاك غير متوافقة مع النوع الجديد'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setPendingConversion(null)}
                className="p-1 rounded hover:bg-[#24262f] text-slate-400 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-4 space-y-3 text-xs">
              <p className="text-slate-300 leading-relaxed">
                {lang === 'en'
                  ? `Converting ${pendingConversion.analysis.oldComp.tag} (${pendingConversion.analysis.oldComp.type}) → ${pendingConversion.analysis.targetDef.nameEn ?? pendingConversion.analysis.targetDef.shortAr} (${pendingConversion.newType}) has ${pendingConversion.analysis.incompatibleWires.length} connection(s) with no matching terminal on the target model:`
                  : `تحويل العنصر ${pendingConversion.analysis.oldComp.tag} (${pendingConversion.analysis.oldComp.type}) ← ${pendingConversion.analysis.targetDef.shortAr} (${pendingConversion.newType}) يحتوي على ${pendingConversion.analysis.incompatibleWires.length} توصيل(ات) ليس لها طرف مقابل في النموذج الجديد:`}
              </p>

              <div className="max-h-36 overflow-y-auto space-y-1.5 bg-[#121317] border border-[#262830] rounded-lg p-2.5">
                {pendingConversion.analysis.incompatibleWires.map((w) => (
                  <div
                    key={w.wireId}
                    className="flex items-center justify-between gap-2 text-[11px] font-mono-num text-amber-300 border-b border-[#1f2128] last:border-b-0 pb-1 last:pb-0"
                    dir="ltr"
                  >
                    <span>
                      {pendingConversion.analysis.oldComp.tag}:{w.oldPinLabel} ↔ {w.otherCompTag}:{w.otherPinId}
                    </span>
                    <span className="text-slate-400">{w.wireLabel || w.wireId.slice(0, 8)}</span>
                  </div>
                ))}
              </div>

              {pendingConversion.analysis.mappedPinPairs.length > 0 && (
                <div className="text-[11px] text-[#82cfa0] font-mono-num" dir="ltr">
                  {lang === 'en' ? 'Preserved pins: ' : 'أطراف محفوظة: '}
                  {pendingConversion.analysis.mappedPinPairs
                    .map((m) => `${m.fromPinId}→${m.toPinId}`)
                    .join(', ')}
                </div>
              )}

              <div className="flex flex-col gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    executeComponentConversion(
                      pendingConversion.compId,
                      pendingConversion.newType,
                      'keep_flagged'
                    );
                    setPendingConversion(null);
                  }}
                  className="w-full py-2 px-3 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/50 text-amber-200 font-bold cursor-pointer"
                >
                  {lang === 'en'
                    ? 'Convert & Keep All Wires (Flag Warning)'
                    : 'تحويل مع الإبقاء على جميع الأسلاك (كخطأ مرئي)'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    executeComponentConversion(
                      pendingConversion.compId,
                      pendingConversion.newType,
                      'disconnect_incompatible'
                    );
                    setPendingConversion(null);
                  }}
                  className="w-full py-2 px-3 rounded-lg bg-red-950/60 hover:bg-red-900/70 border border-red-700/60 text-red-200 font-bold cursor-pointer"
                >
                  {lang === 'en'
                    ? 'Disconnect Incompatible Wires & Convert'
                    : 'فصل الأسلاك غير المتوافقة وإتمام التحويل'}
                </button>
                <button
                  type="button"
                  onClick={() => setPendingConversion(null)}
                  className="w-full py-2 px-3 rounded-lg bg-[#22252e] hover:bg-[#2a2d37] text-slate-300 font-semibold cursor-pointer"
                >
                  {lang === 'en' ? 'Cancel (Keep Original)' : 'إلغاء (الاحتفاظ بالنوع الأصلي)'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Subtle Offline Indicator */}
      {!isOnline && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-16 md:bottom-10 left-1/2 -translate-x-1/2 z-[65] px-3 py-1.5 rounded-lg bg-[#1f222c] border border-amber-500/45 text-amber-200 text-[11px] font-bold shadow-xl"
        >
          {lang === 'en'
            ? 'Offline mode active — projects stay saved locally'
            : 'الوضع بدون إنترنت مفعّل — مشاريعك محفوظة محلياً'}
        </div>
      )}

      {/* Event & Fault Log Drawer */}
      <EventLogDrawer
        open={logOpen}
        entries={logs}
        onClose={() => setLogOpen(false)}
        onClear={() => {
          setLogs([]);
          setUnreadFaults(0);
        }}
      />

      {/* Full-Screen Professional Solar PV Engineering Simulator */}
      <SolarPVSimulatorModal
        open={solarSimOpen}
        initialLang={lang}
        onClose={() => setSolarSimOpen(false)}
        onExportSummary={(summaryAr, summaryEn) =>
          appendLog(
            'success',
            lang === 'en' ? 'Solar PV Sizing Report' : 'تقرير تحجيم الطاقة الشمسية',
            lang === 'en' ? summaryEn : summaryAr
          )
        }
      />
    </div>
  );
}
