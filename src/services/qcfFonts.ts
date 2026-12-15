import * as Font from 'expo-font';
import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { TOTAL_PAGES } from '../utils/quran';

const CDN_BASE = 'https://verses.quran.foundation/fonts/quran/hafs/v2';
const loaded = new Set<number>();
const pending = new Map<number, Promise<boolean>>();
const isWeb = Platform.OS === 'web';
const CACHE_DIR = isWeb ? '' : FileSystem.documentDirectory + 'qcf-v2/';

export function qcfFontFamily(page: number): string {
  const safePage = Math.max(1, Math.min(TOTAL_PAGES, Math.round(page)));
  return `QCFV2-p${safePage}`;
}

function safePageNumber(page: number): number {
  return Math.max(1, Math.min(TOTAL_PAGES, Math.round(page)));
}

async function ensureCacheDir(): Promise<void> {
  if (isWeb) return;
  const info = await FileSystem.getInfoAsync(CACHE_DIR);
  if (!info.exists) await FileSystem.makeDirectoryAsync(CACHE_DIR, { intermediates: true });
}

async function loadFont(page: number): Promise<boolean> {
  const pageNumber = safePageNumber(page);
  const family = qcfFontFamily(pageNumber);
  if (loaded.has(pageNumber)) return true;

  try {
    if (isWeb) {
      await Font.loadAsync({
        [family]: { uri: `${CDN_BASE}/woff2/p${pageNumber}.woff2` },
      });
    } else {
      await ensureCacheDir();
      const localUri = `${CACHE_DIR}p${pageNumber}.ttf`;
      const info = await FileSystem.getInfoAsync(localUri);
      if (!info.exists || !info.size) {
        await FileSystem.downloadAsync(`${CDN_BASE}/ttf/p${pageNumber}.ttf`, localUri);
      }
      await Font.loadAsync({ [family]: { uri: localUri } });
    }
    loaded.add(pageNumber);
    return true;
  } catch {
    return false;
  }
}

export function loadQcfPageFont(page: number): Promise<boolean> {
  const pageNumber = safePageNumber(page);
  if (loaded.has(pageNumber)) return Promise.resolve(true);
  const existing = pending.get(pageNumber);
  if (existing) return existing;

  const request = loadFont(pageNumber)
    .catch(() => false)
    .finally(() => pending.delete(pageNumber));
  pending.set(pageNumber, request);
  return request;
}

export function isQcfFontLoaded(page: number): boolean {
  return loaded.has(safePageNumber(page));
}

export function preloadQcfPageFonts(page: number): void {
  const pageNumber = safePageNumber(page);
  void loadQcfPageFont(pageNumber);
  if (pageNumber > 1) void loadQcfPageFont(pageNumber - 1);
  if (pageNumber < TOTAL_PAGES) void loadQcfPageFont(pageNumber + 1);
}
