import { LIBRARY_PART_1 } from './dataPart1';
import { LIBRARY_PART_2 } from './dataPart2';
import { LIBRARY_PART_3 } from './dataPart3';
import { LIBRARY_PART_4 } from './dataPart4';
import { loadComponentReferencePhotos, loadCustomComponents } from './customComponents';
import { LIBRARY_CATEGORIES } from './recordBuilder';
import {
  CurrentFilterGroup,
  LibraryCategoryId,
  LibraryComponentRecord,
  SimulationSupportLevel,
  VoltageFilterGroup,
} from './types';

export { LIBRARY_CATEGORIES };

// Deduplicated master catalog combining all 40 industrial domains (Parts 1-4)
// Part 4 comes first so its interactive simulation bindings take precedence on IDs if overlapping
const rawAll: LibraryComponentRecord[] = [
  ...LIBRARY_PART_4,
  ...LIBRARY_PART_1,
  ...LIBRARY_PART_2,
  ...LIBRARY_PART_3,
];

const seen = new Set<string>();
export const ALL_LIBRARY_COMPONENTS: LibraryComponentRecord[] = rawAll.filter((item) => {
  if (seen.has(item.id)) return false;
  seen.add(item.id);
  return true;
});

export const LIBRARY_BY_ID: Record<string, LibraryComponentRecord> = Object.fromEntries(
  ALL_LIBRARY_COMPONENTS.map((item) => [item.id, item])
);

export function getAllLibraryComponentsWithCustom(): LibraryComponentRecord[] {
  const custom = loadCustomComponents();
  const photos = loadComponentReferencePhotos();
  const map = new Map<string, LibraryComponentRecord>();

  // Custom components first (allow overriding built-in or adding new ones)
  for (const item of custom) {
    map.set(item.id, {
      ...item,
      referencePhotoUrl: photos[item.id] ?? item.referencePhotoUrl,
    });
  }
  for (const item of ALL_LIBRARY_COMPONENTS) {
    if (!map.has(item.id)) {
      map.set(item.id, {
        ...item,
        referencePhotoUrl: photos[item.id] ?? item.referencePhotoUrl,
      });
    }
  }
  return Array.from(map.values());
}

export function getComponentsForCategory(
  catId: LibraryCategoryId | 'all',
  sourceList?: LibraryComponentRecord[]
): LibraryComponentRecord[] {
  const list = sourceList ?? getAllLibraryComponentsWithCustom();
  if (catId === 'all') return list;
  return list.filter(
    (item) => item.category === catId || item.secondaryCategories?.includes(catId)
  );
}

export function getCategoryCounts(
  sourceList?: LibraryComponentRecord[]
): Record<LibraryCategoryId | 'all', number> {
  const list = sourceList ?? getAllLibraryComponentsWithCustom();
  const counts = { all: list.length } as Record<LibraryCategoryId | 'all', number>;
  for (const cat of LIBRARY_CATEGORIES) {
    counts[cat.id] = getComponentsForCategory(cat.id, list).length;
  }
  return counts;
}

export interface LibrarySearchFilters {
  query: string;
  category: LibraryCategoryId | 'all';
  voltage: VoltageFilterGroup | 'all';
  current: CurrentFilterGroup | 'all';
  simStatus: SimulationSupportLevel | 'all';
  onlyFavorites: boolean;
  favoriteIds: Set<string>;
}

export function searchLibrary(
  filters: LibrarySearchFilters,
  sourceList?: LibraryComponentRecord[]
): LibraryComponentRecord[] {
  const base = getComponentsForCategory(filters.category, sourceList);
  const q = filters.query.trim().toLowerCase();

  return base.filter((item) => {
    if (filters.onlyFavorites && !filters.favoriteIds.has(item.id)) return false;
    if (filters.voltage !== 'all' && item.voltageGroup !== filters.voltage) return false;
    if (filters.current !== 'all' && item.currentGroup !== filters.current) return false;
    if (filters.simStatus !== 'all' && item.simulationStatus !== filters.simStatus) return false;

    if (!q) return true;
    const hay = [
      item.nameAr,
      item.nameEn,
      item.iecCode,
      item.subCategoryAr,
      item.ratedVoltage,
      item.ratedCurrent,
      ...(item.domainTags ?? []),
      ...item.manufacturers.map((m) => `${m.brand} ${m.series} ${m.model}`),
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });
}

export function findLibraryRecordBySimType(simType: string): LibraryComponentRecord | undefined {
  return getAllLibraryComponentsWithCustom().find((c) => c.simType === simType);
}
