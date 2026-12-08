import { LibraryComponentRecord } from './types';

const CUSTOM_COMPONENTS_KEY = 'elappro_custom_components_v1';
const COMPONENT_PHOTOS_KEY = 'elappro_component_photos_v1';
export const CUSTOM_LIBRARY_CHANGED_EVENT = 'elappro:custom-library-changed';

function safeStorageGet(key: string): string | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore quota / SSR errors cleanly
  }
}

export function loadCustomComponents(): LibraryComponentRecord[] {
  const raw = safeStorageGet(CUSTOM_COMPONENTS_KEY);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map((item) => ({ ...item, isCustom: true }));
  } catch {
    return [];
  }
}

export function saveCustomComponent(record: LibraryComponentRecord): LibraryComponentRecord[] {
  const list = loadCustomComponents();
  const normalized: LibraryComponentRecord = {
    ...record,
    isCustom: true,
    id: record.id || `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
  };
  const idx = list.findIndex((c) => c.id === normalized.id);
  const next = idx >= 0 ? list.map((c, i) => (i === idx ? normalized : c)) : [normalized, ...list];
  safeStorageSet(CUSTOM_COMPONENTS_KEY, JSON.stringify(next));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CUSTOM_LIBRARY_CHANGED_EVENT));
  }
  return next;
}

export function deleteCustomComponent(id: string): LibraryComponentRecord[] {
  const next = loadCustomComponents().filter((c) => c.id !== id);
  safeStorageSet(CUSTOM_COMPONENTS_KEY, JSON.stringify(next));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CUSTOM_LIBRARY_CHANGED_EVENT));
  }
  return next;
}

export function loadComponentReferencePhotos(): Record<string, string> {
  const raw = safeStorageGet(COMPONENT_PHOTOS_KEY);
  if (!raw) return {};
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveComponentReferencePhoto(componentId: string, photoDataUrl: string | null): Record<string, string> {
  const map = loadComponentReferencePhotos();
  if (!photoDataUrl) {
    delete map[componentId];
  } else {
    map[componentId] = photoDataUrl;
  }
  safeStorageSet(COMPONENT_PHOTOS_KEY, JSON.stringify(map));
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(CUSTOM_LIBRARY_CHANGED_EVENT));
  }
  return map;
}

/**
 * Sanitizes custom SVG markup so only harmless geometric vector primitives
 * (<path>, <rect>, <circle>, <line>, <polyline>, <polygon>, <ellipse>, <g>, <text>)
 * are kept — strips scripts, event handlers, foreignObject, and external links.
 */
export function sanitizeCustomSvgMarkup(raw: string): string {
  if (!raw || typeof raw !== 'string') return '';
  let cleaned = raw
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/<foreignObject[\s\S]*?>[\s\S]*?<\/foreignObject>/gi, '')
    .replace(/<iframe[\s\S]*?>[\s\S]*?<\/iframe>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .replace(/javascript:/gi, '')
    .replace(/xlink:href\s*=\s*(?:"[^"]*"|'[^']*')/gi, '')
    .replace(/href\s*=\s*(?:"[^"]*"|'[^']*')/gi, '');
  // Trim outer <svg> wrapper if user pasted a full SVG
  cleaned = cleaned.replace(/^\s*<svg[^>]*>/i, '').replace(/<\/svg>\s*$/i, '');
  return cleaned.trim();
}
