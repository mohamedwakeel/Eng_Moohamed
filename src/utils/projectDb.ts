import { getPinWorldPos } from '../sim/catalog';
import {
  AppLanguage,
  CircuitDocument,
  DiagramType,
  ProjectTitleBlock,
  SchematicSheet,
} from '../sim/types';
import { getAndroidBridge } from './androidBridge';

const DB_NAME = 'EngMohammadElectricalSimDB';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_META = 'meta';

const LEGACY_PROJECTS_KEY = 'eesim_saved_projects_v1';
const LEGACY_AUTOSAVE_KEY = 'eesim_autosave_v1';
const EMERGENCY_BACKUP_KEY = 'eesim_emergency_backup_v2';
const FALLBACK_PROJECTS_KEY = 'eesim_projects_fallback_v2';
const LAST_PROJECT_ID_KEY = 'eesim_last_project_id_v2';

const DEVELOPER_DEMO_IDS = new Set([
  'dol-starter',
  'forward-reverse',
  'star-delta',
  'sensor-conveyor',
  'pump-automation',
  'vfd-speed-control',
  'plc-pneumatic-auto',
  'empty',
]);

export function isDeveloperDemoId(id?: string | null): boolean {
  return Boolean(id && DEVELOPER_DEMO_IDS.has(id));
}

export interface StoredProjectRecord {
  id: string;
  name: string;
  description: string;
  diagramType: DiagramType;
  sheetCount: number;
  componentCount: number;
  wireCount: number;
  createdAt: string;
  updatedAt: string;
  thumbnailSvg: string;
  doc: CircuitDocument;
}

export function createDefaultTitleBlock(
  projectName: string,
  lang: AppLanguage = 'ar',
  drawingTitle = ''
): ProjectTitleBlock {
  const today = new Date().toISOString().slice(0, 10);
  return {
    projectName,
    drawingTitle:
      drawingTitle || (lang === 'en' ? 'Main Electrical Schematic' : 'المخطط الكهربائي الرئيسي'),
    company: 'ELAPPRO',
    preparedBy: 'Eng Mohammad',
    checkedBy: '',
    approvedBy: '',
    engineerName: 'Eng Mohammad',
    drawingNumber: 'DWG-001',
    date: today,
    revision: 'Rev 01',
    scale: '1:1',
    notes: '',
  };
}

export function resolveTitleBlock(
  doc: CircuitDocument,
  sheet?: SchematicSheet,
  lang: AppLanguage = 'ar'
): ProjectTitleBlock {
  const base = createDefaultTitleBlock(doc.name || 'Untitled Project', lang);
  const tb = doc.titleBlock ?? {};
  return {
    projectName: tb.projectName?.trim() || doc.name || base.projectName,
    drawingTitle:
      sheet?.drawingTitle?.trim() ||
      tb.drawingTitle?.trim() ||
      sheet?.name ||
      base.drawingTitle,
    company: tb.company ?? base.company,
    preparedBy: tb.preparedBy ?? base.preparedBy,
    checkedBy: tb.checkedBy ?? '',
    approvedBy: tb.approvedBy ?? '',
    engineerName: tb.engineerName ?? base.engineerName,
    drawingNumber: sheet?.drawingNumber?.trim() || tb.drawingNumber || base.drawingNumber,
    date: tb.date || base.date,
    revision: tb.revision || base.revision,
    scale: tb.scale || base.scale,
    notes: sheet?.notesOverride?.trim() || tb.notes || '',
  };
}

export function generateUniqueProjectId(): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `proj_${Date.now()}_${rand}`;
}

export function createNewBlankProject(
  existingProjects: StoredProjectRecord[],
  lang: AppLanguage = 'ar'
): CircuitDocument {
  const nowIso = new Date().toISOString();
  const baseNum = existingProjects.length + 1;
  const existingNames = new Set(existingProjects.map((p) => p.name.trim().toLowerCase()));
  let n = baseNum;
  let name =
    lang === 'en' ? `New Electrical Project ${n}` : `مشروع كهربائي جديد ${n}`;
  while (existingNames.has(name.toLowerCase())) {
    n += 1;
    name = lang === 'en' ? `New Electrical Project ${n}` : `مشروع كهربائي جديد ${n}`;
  }

  const sheet1: SchematicSheet = {
    id: `sheet_${Date.now()}_1`,
    name: lang === 'en' ? 'Sheet 1 — Main Schematic' : 'صفحة 1 — المخطط الرئيسي',
    diagramType: 'control',
    components: [],
    wires: [],
    notes: [],
  };

  return {
    id: generateUniqueProjectId(),
    name,
    description:
      lang === 'en'
        ? 'Independent 2D electrical control & power schematic project.'
        : 'مشروع مخطط كهربائي ثنائي الأبعاد مستقل.',
    diagramType: 'control',
    components: sheet1.components,
    wires: sheet1.wires,
    notes: sheet1.notes,
    sheets: [sheet1],
    activeSheetId: sheet1.id,
    createdAt: nowIso,
    updatedAt: nowIso,
    showTitleBlock: true,
    titleBlock: createDefaultTitleBlock(name, lang, sheet1.name),
    viewport: { zoom: 1, pan: { x: 40, y: 40 } },
  };
}

/**
 * Generates a crisp, ultra-lightweight pure SVG thumbnail preview of a schematic sheet
 * so Project Manager cards display real circuit layouts without touching the DOM.
 */
export function generateSheetThumbnailSvg(sheet: SchematicSheet): string {
  const comps = sheet.components ?? [];
  const wires = sheet.wires ?? [];

  if (comps.length === 0) {
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 135">
      <rect width="240" height="135" fill="#f8fafc"/>
      <rect x="8" y="8" width="224" height="119" fill="none" stroke="#cbd5e1" stroke-width="1"/>
      <line x1="120" y1="54" x2="120" y2="80" stroke="#94a3b8" stroke-width="1.5"/>
      <line x1="107" y1="67" x2="133" y2="67" stroke="#94a3b8" stroke-width="1.5"/>
      <rect x="150" y="106" width="82" height="21" fill="#ffffff" stroke="#94a3b8" stroke-width="0.9"/>
    </svg>`;
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const c of comps) {
    minX = Math.min(minX, c.x - 45);
    maxX = Math.max(maxX, c.x + 45);
    minY = Math.min(minY, c.y - 40);
    maxY = Math.max(maxY, c.y + 45);
  }
  const pad = 30;
  const w = Math.max(240, maxX - minX + pad * 2);
  const h = Math.max(140, maxY - minY + pad * 2);
  const vx = minX - pad;
  const vy = minY - pad;

  const compMap = new Map(comps.map((c) => [c.id, c]));

  const wireMarkup = wires
    .map((wire) => {
      const c1 = compMap.get(wire.fromCompId);
      const c2 = compMap.get(wire.toCompId);
      if (!c1 || !c2) return '';
      const p1 = getPinWorldPos(c1, wire.fromPinId);
      const p2 = getPinWorldPos(c2, wire.toPinId);
      if (!p1 || !p2) return '';
      const pts = [p1, ...wire.waypoints, p2];
      const d = pts.map((p, i) => `${i === 0 ? 'M' : 'L'}${Math.round(p.x)} ${Math.round(p.y)}`).join(' ');
      return `<path d="${d}" fill="none" stroke="#0284c7" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`;
    })
    .join('');

  const compMarkup = comps
    .map((c) => {
      const isSource = c.type.startsWith('source_');
      const isMotor = c.type.startsWith('motor_');
      const isCoil = c.type.startsWith('coil_') || c.type.startsWith('timer_');
      const fill = isSource
        ? '#ef4444'
        : isMotor
          ? '#059669'
          : isCoil
            ? '#0ea5e9'
            : '#1e293b';
      if (isSource || isMotor) {
        const r = isMotor ? 22 : 10;
        return `<circle cx="${Math.round(c.x)}" cy="${Math.round(c.y)}" r="${r}" fill="#ffffff" stroke="${fill}" stroke-width="3.2"/>`;
      }
      return `<rect x="${Math.round(c.x - 16)}" y="${Math.round(c.y - 16)}" width="32" height="32" rx="3" fill="#ffffff" stroke="${fill}" stroke-width="2.8"/>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${Math.round(vx)} ${Math.round(vy)} ${Math.round(w)} ${Math.round(h)}" preserveAspectRatio="xMidYMid meet">
    <rect x="${Math.round(vx)}" y="${Math.round(vy)}" width="${Math.round(w)}" height="${Math.round(h)}" fill="#ffffff"/>
    ${wireMarkup}
    ${compMarkup}
  </svg>`;
}

export function buildStoredProjectRecord(doc: CircuitDocument): StoredProjectRecord {
  const sheets =
    doc.sheets && doc.sheets.length > 0
      ? doc.sheets
      : [
          {
            id: 'sheet_1',
            name: 'صفحة 1 — المخطط الرئيسي',
            diagramType: doc.diagramType ?? 'control',
            components: doc.components ?? [],
            wires: doc.wires ?? [],
            notes: doc.notes ?? [],
          },
        ];

  const firstSheet = sheets.find((s) => s.id === doc.activeSheetId) ?? sheets[0];
  const componentCount = sheets.reduce((sum, s) => sum + (s.components?.length ?? 0), 0);
  const wireCount = sheets.reduce((sum, s) => sum + (s.wires?.length ?? 0), 0);
  const nowIso = new Date().toISOString();
  const createdAt = doc.createdAt || nowIso;
  const updatedAt = doc.updatedAt || nowIso;
  const thumbnailSvg = generateSheetThumbnailSvg(firstSheet);

  const normalizedDoc: CircuitDocument = JSON.parse(
    JSON.stringify({
      ...doc,
      createdAt,
      updatedAt,
      thumbnailSvg,
      sheets,
      activeSheetId: firstSheet.id,
      components: firstSheet.components,
      wires: firstSheet.wires,
      notes: firstSheet.notes ?? [],
      diagramType: firstSheet.diagramType,
    })
  );

  return {
    id: normalizedDoc.id,
    name: normalizedDoc.name || 'Untitled Project',
    description: normalizedDoc.description || '',
    diagramType: firstSheet.diagramType ?? 'control',
    sheetCount: sheets.length,
    componentCount,
    wireCount,
    createdAt,
    updatedAt,
    thumbnailSvg,
    doc: normalizedDoc,
  };
}

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDb(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    dbPromise = Promise.resolve(null);
    return dbPromise;
  }

  dbPromise = new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(DB_NAME, DB_VERSION);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
          const store = db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
          store.createIndex('updatedAt', 'updatedAt', { unique: false });
        }
        if (!db.objectStoreNames.contains(STORE_META)) {
          db.createObjectStore(STORE_META, { keyPath: 'key' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function readFallbackProjects(): StoredProjectRecord[] {
  try {
    const raw = window.localStorage.getItem(FALLBACK_PROJECTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeFallbackProjects(list: StoredProjectRecord[]) {
  try {
    window.localStorage.setItem(FALLBACK_PROJECTS_KEY, JSON.stringify(list.slice(0, 60)));
  } catch {
    // Ignore storage quota errors in fallback mirror
  }
}

export function writeEmergencySyncBackup(doc: CircuitDocument) {
  try {
    const stamped = {
      ...doc,
      updatedAt: new Date().toISOString(),
    };
    const record = buildStoredProjectRecord(stamped);
    const bridge = getAndroidBridge();
    if (bridge) {
      bridge.saveProjectJson(JSON.stringify(record));
      bridge.setLastOpenedProjectId(record.id);
    }
    window.localStorage.setItem(EMERGENCY_BACKUP_KEY, JSON.stringify(stamped));
    window.localStorage.setItem(LAST_PROJECT_ID_KEY, stamped.id);
    // Keep fallback mirror updated synchronously on pagehide/beforeunload
    const existing = readFallbackProjects();
    const next = [record, ...existing.filter((p) => p.id !== record.id)];
    writeFallbackProjects(next);
  } catch {
    // Ignore quota errors
  }
}

export function readEmergencySyncBackup(): CircuitDocument | null {
  try {
    const raw =
      window.localStorage.getItem(EMERGENCY_BACKUP_KEY) ||
      window.localStorage.getItem(LEGACY_AUTOSAVE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CircuitDocument;
    if (
      parsed &&
      typeof parsed === 'object' &&
      !isDeveloperDemoId(parsed.id) &&
      (Array.isArray(parsed.components) || Array.isArray(parsed.sheets))
    ) {
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

export async function putProjectInDb(doc: CircuitDocument): Promise<StoredProjectRecord> {
  const stampedDoc: CircuitDocument = {
    ...doc,
    createdAt: doc.createdAt || new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const record = buildStoredProjectRecord(stampedDoc);

  // Sync mirror for crash / offline resilience (also writes atomically to Android Room SQLite when on Android)
  writeEmergencySyncBackup(record.doc);

  const bridge = getAndroidBridge();
  if (bridge) {
    return record;
  }

  const db = await openDb();
  if (!db) {
    return record;
  }

  await new Promise<void>((resolve, reject) => {
    try {
      const tx = db.transaction([STORE_PROJECTS, STORE_META], 'readwrite');
      tx.objectStore(STORE_PROJECTS).put(record);
      tx.objectStore(STORE_META).put({ key: 'lastProjectId', value: record.id });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write failed'));
    } catch (err) {
      reject(err);
    }
  });

  return record;
}

export async function getAllProjectsFromDb(): Promise<StoredProjectRecord[]> {
  const bridge = getAndroidBridge();
  if (bridge) {
    try {
      const raw = bridge.getAllProjectsJson();
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return (parsed as StoredProjectRecord[])
          .filter((r) => r && !isDeveloperDemoId(r.id))
          .sort((a, b) => Date.parse(b.updatedAt || '0') - Date.parse(a.updatedAt || '0'));
      }
    } catch {
      // Fall through to IndexedDB fallback
    }
  }

  const db = await openDb();
  let records: StoredProjectRecord[] = [];

  if (db) {
    records = await new Promise<StoredProjectRecord[]>((resolve) => {
      try {
        const tx = db.transaction(STORE_PROJECTS, 'readonly');
        const req = tx.objectStore(STORE_PROJECTS).getAll();
        req.onsuccess = () => resolve(Array.isArray(req.result) ? req.result : []);
        req.onerror = () => resolve([]);
      } catch {
        resolve([]);
      }
    });
  } else {
    records = readFallbackProjects();
  }

  // Merge any emergency backup if it's newer than IndexedDB (e.g. sudden tab kill)
  const emergency = readEmergencySyncBackup();
  if (emergency && emergency.id) {
    const existing = records.find((r) => r.id === emergency.id);
    const emTime = emergency.updatedAt ? Date.parse(emergency.updatedAt) : 0;
    const exTime = existing?.updatedAt ? Date.parse(existing.updatedAt) : 0;
    if (!existing || emTime > exTime) {
      const rec = buildStoredProjectRecord(emergency);
      records = [rec, ...records.filter((r) => r.id !== rec.id)];
      if (db) {
        try {
          const tx = db.transaction(STORE_PROJECTS, 'readwrite');
          tx.objectStore(STORE_PROJECTS).put(rec);
        } catch {
          // ignore
        }
      }
    }
  }

  return records
    .filter((r) => !isDeveloperDemoId(r.id))
    .sort((a, b) => Date.parse(b.updatedAt || '0') - Date.parse(a.updatedAt || '0'));
}

export async function getProjectByIdFromDb(id: string): Promise<StoredProjectRecord | null> {
  const bridge = getAndroidBridge();
  if (bridge) {
    try {
      const raw = bridge.getProjectByIdJson(id);
      if (raw) {
        return JSON.parse(raw) as StoredProjectRecord;
      }
    } catch {
      // Fall through
    }
  }

  const db = await openDb();
  if (db) {
    const rec = await new Promise<StoredProjectRecord | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_PROJECTS, 'readonly');
        const req = tx.objectStore(STORE_PROJECTS).get(id);
        req.onsuccess = () => resolve((req.result as StoredProjectRecord) ?? null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (rec) return rec;
  }
  const fallback = readFallbackProjects();
  return fallback.find((p) => p.id === id) ?? null;
}

export async function deleteProjectFromDb(id: string): Promise<StoredProjectRecord[]> {
  const bridge = getAndroidBridge();
  if (bridge) {
    try {
      bridge.deleteProject(id);
    } catch {
      // ignore
    }
  }

  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_PROJECTS, 'readwrite');
        tx.objectStore(STORE_PROJECTS).delete(id);
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  const fallbackNext = readFallbackProjects().filter((p) => p.id !== id);
  writeFallbackProjects(fallbackNext);
  try {
    if (window.localStorage.getItem(LAST_PROJECT_ID_KEY) === id) {
      window.localStorage.removeItem(LAST_PROJECT_ID_KEY);
    }
    const em = readEmergencySyncBackup();
    if (em?.id === id) {
      window.localStorage.removeItem(EMERGENCY_BACKUP_KEY);
    }
  } catch {
    // ignore
  }
  return getAllProjectsFromDb();
}

export async function renameProjectInDb(
  id: string,
  newName: string
): Promise<StoredProjectRecord | null> {
  const trimmed = newName.trim();
  if (!trimmed) return null;
  const existing = await getProjectByIdFromDb(id);
  if (!existing) return null;
  const updatedDoc: CircuitDocument = {
    ...existing.doc,
    name: trimmed,
    updatedAt: new Date().toISOString(),
    titleBlock: {
      ...(existing.doc.titleBlock ?? {}),
      projectName: trimmed,
    },
  };
  return putProjectInDb(updatedDoc);
}

export async function duplicateProjectInDb(
  id: string,
  lang: AppLanguage = 'ar'
): Promise<StoredProjectRecord | null> {
  const existing = await getProjectByIdFromDb(id);
  if (!existing) return null;
  const nowIso = new Date().toISOString();
  const suffix = lang === 'en' ? ' (Copy)' : ' (نسخة)';
  const copyName = `${existing.name}${suffix}`;
  const clonedDoc: CircuitDocument = JSON.parse(JSON.stringify(existing.doc));
  clonedDoc.id = generateUniqueProjectId();
  clonedDoc.name = copyName;
  clonedDoc.createdAt = nowIso;
  clonedDoc.updatedAt = nowIso;
  clonedDoc.titleBlock = {
    ...(clonedDoc.titleBlock ?? {}),
    projectName: copyName,
  };
  return putProjectInDb(clonedDoc);
}

export async function getLastOpenedProjectId(): Promise<string | null> {
  const bridge = getAndroidBridge();
  if (bridge) {
    try {
      const nativeId = bridge.getLastOpenedProjectId();
      if (nativeId) return nativeId;
    } catch {
      // ignore
    }
  }

  const db = await openDb();
  if (db) {
    const val = await new Promise<string | null>((resolve) => {
      try {
        const tx = db.transaction(STORE_META, 'readonly');
        const req = tx.objectStore(STORE_META).get('lastProjectId');
        req.onsuccess = () => resolve(req.result?.value ?? null);
        req.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
    if (val) return val;
  }
  try {
    return window.localStorage.getItem(LAST_PROJECT_ID_KEY);
  } catch {
    return null;
  }
}

export async function setLastOpenedProjectId(id: string): Promise<void> {
  const bridge = getAndroidBridge();
  if (bridge) {
    try {
      bridge.setLastOpenedProjectId(id);
    } catch {
      // ignore
    }
  }

  try {
    window.localStorage.setItem(LAST_PROJECT_ID_KEY, id);
  } catch {
    // ignore
  }
  const db = await openDb();
  if (!db) return;
  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(STORE_META, 'readwrite');
      tx.objectStore(STORE_META).put({ key: 'lastProjectId', value: id });
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

/**
 * One-time non-destructive migration of any legacy localStorage saved projects into IndexedDB
 * so zero existing user projects or edits are ever lost.
 */
export async function migrateLegacyProjectsToDb(): Promise<StoredProjectRecord[]> {
  // Remove only old pre-seeded developer demo records if any existed, preserving 100% of user projects
  const db = await openDb();
  if (db) {
    await new Promise<void>((resolve) => {
      try {
        const tx = db.transaction(STORE_PROJECTS, 'readwrite');
        const store = tx.objectStore(STORE_PROJECTS);
        for (const demoId of DEVELOPER_DEMO_IDS) {
          store.delete(demoId);
        }
        tx.oncomplete = () => resolve();
        tx.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }
  const cleanedFallback = readFallbackProjects().filter((p) => !isDeveloperDemoId(p.id));
  writeFallbackProjects(cleanedFallback);

  const existing = await getAllProjectsFromDb();
  const existingIds = new Set(existing.map((p) => p.id));
  const toImport: CircuitDocument[] = [];

  try {
    const legacyListRaw = window.localStorage.getItem(LEGACY_PROJECTS_KEY);
    if (legacyListRaw) {
      const parsed = JSON.parse(legacyListRaw);
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (
            item?.doc &&
            item.doc.id &&
            !isDeveloperDemoId(item.doc.id) &&
            !existingIds.has(item.doc.id)
          ) {
            toImport.push(item.doc);
            existingIds.add(item.doc.id);
          }
        }
      }
    }
  } catch {
    // ignore legacy parse errors
  }

  try {
    const legacyAutoRaw = window.localStorage.getItem(LEGACY_AUTOSAVE_KEY);
    if (legacyAutoRaw) {
      const parsed = JSON.parse(legacyAutoRaw) as CircuitDocument;
      if (
        parsed &&
        parsed.id &&
        !isDeveloperDemoId(parsed.id) &&
        !existingIds.has(parsed.id)
      ) {
        toImport.push(parsed);
        existingIds.add(parsed.id);
      }
    }
  } catch {
    // ignore
  }

  for (const d of toImport) {
    await putProjectInDb(d);
  }

  return getAllProjectsFromDb();
}
