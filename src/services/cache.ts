import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { ArabicScript, Ayah, Surah, TranslationResource } from '../types';

const isWeb = Platform.OS === 'web';
const CACHE_DIR = isWeb ? '' : FileSystem.documentDirectory + 'cache/';

function storage(): Storage | null {
  if (!isWeb) return null;
  return (globalThis as any).localStorage ?? null;
}

async function ensureDir() {
  if (isWeb) return;
  const info = await FileSystem.getInfoAsync(CACHE_DIR);
  if (!info.exists) await FileSystem.makeDirectoryAsync(CACHE_DIR, { intermediates: true });
}

function key(name: string) {
  if (isWeb) return `al-falah:${name}`;
  return CACHE_DIR + encodeURIComponent(name) + '.json';
}

export async function getCached<T>(name: string): Promise<T | null> {
  try {
    if (isWeb) {
      const raw = storage()?.getItem(key(name));
      return raw ? (JSON.parse(raw) as T) : null;
    }
    await ensureDir();
    const path = key(name);
    const info = await FileSystem.getInfoAsync(path);
    if (!info.exists) return null;
    const content = await FileSystem.readAsStringAsync(path);
    return JSON.parse(content) as T;
  } catch {
    return null;
  }
}

export async function setCached<T>(name: string, value: T): Promise<void> {
  try {
    if (isWeb) {
      storage()?.setItem(key(name), JSON.stringify(value));
      return;
    }
    await ensureDir();
    await FileSystem.writeAsStringAsync(key(name), JSON.stringify(value));
  } catch {
    // cache write failure is non-fatal
  }
}

export const cacheKeys = {
  chapters: () => 'chapters',
  translations: () => 'translations',
  page: (page: number, translationId: number, script: ArabicScript = 'madani') =>
    `page_${page}_t${translationId}_${script}`,
  chapter: (surah: number, translationId: number, script: ArabicScript = 'madani') =>
    `chapter_${surah}_t${translationId}_${script}_v2`,
  qcfPage: (page: number) => `qcf_v2_page_${page}`,
  indopakPage: (page: number) => `indopak_15_line_page_${page}`,
  bismillah: (script: ArabicScript = 'madani') =>
    `bismillah_${script === 'indopak' ? 'indopak_nastaleeq' : 'qpc_hafs'}`,
};

export type { Ayah, Surah, TranslationResource };
