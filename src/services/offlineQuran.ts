import {
  fetchBismillahText,
  fetchChapters,
  fetchVersesByChapter,
} from '../api/quranFoundation';
import { cacheKeys, getCached, setCached } from './cache';
import { ArabicScript, Ayah, Surah } from '../types';
import { TOTAL_SURAHS } from '../utils/quran';

interface DownloadOptions {
  translationId: number;
  script: ArabicScript;
  onProgress?: (progress: number) => void;
}

/** Check whether the full Quran text for a translation/script is cached locally. */
export async function isQuranDownloaded(
  translationId: number,
  script: ArabicScript
): Promise<boolean> {
  try {
    const chapters = await getCached<Surah[]>(cacheKeys.chapters());
    const bismillah = await getCached<string>(cacheKeys.bismillah(script));
    if (!chapters?.length || !bismillah) return false;

    for (let surah = 1; surah <= TOTAL_SURAHS; surah++) {
      const ayahs = await getCached<Ayah[]>(
        cacheKeys.chapter(surah, translationId, script)
      );
      if (!ayahs?.length) return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Cache all Quran text for offline reading: chapter metadata, Bismillah and
 * every surah with the selected translation and Arabic script.
 */
export async function downloadQuranForOffline({
  translationId,
  script,
  onProgress,
}: DownloadOptions): Promise<void> {
  let chapters = await getCached<Surah[]>(cacheKeys.chapters());
  if (!chapters?.length) {
    chapters = await fetchChapters();
    if (!chapters.length) throw new Error('Could not load Quran chapter list.');
    await setCached(cacheKeys.chapters(), chapters);
  }

  const bismillahKey = cacheKeys.bismillah(script);
  const cachedBismillah = await getCached<string>(bismillahKey);
  if (!cachedBismillah) {
    const text = await fetchBismillahText(script);
    if (text) await setCached(bismillahKey, text);
  }

  const total = TOTAL_SURAHS;
  for (let surah = 1; surah <= total; surah++) {
    const key = cacheKeys.chapter(surah, translationId, script);
    const cached = await getCached<Ayah[]>(key);
    if (!cached?.length) {
      const fresh = await fetchVersesByChapter(surah, translationId, script);
      if (!fresh.length) throw new Error(`Could not download Surah ${surah}.`);
      await setCached(key, fresh);
    }
    onProgress?.(surah / total);
  }
}
