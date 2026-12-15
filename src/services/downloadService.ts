import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { resolveSurahAudioUrl } from '../api/qul';
import { useAppStore } from '../store/useAppStore';

const isWeb = Platform.OS === 'web';
export const isAudioSupported = !isWeb;
export const WEB_AUDIO_MESSAGE =
  'Audio download/playback is not available in the web preview. Use the Android or iOS app for offline recitations.';

const AUDIO_DIR = isWeb ? '' : FileSystem.documentDirectory + 'audio/';

async function ensureAudioDir() {
  if (isWeb) throw new Error(WEB_AUDIO_MESSAGE);
  const info = await FileSystem.getInfoAsync(AUDIO_DIR);
  if (!info.exists) await FileSystem.makeDirectoryAsync(AUDIO_DIR, { intermediates: true });
}

export function localSurahPath(reciterId: number, surahId: number): string {
  return `${AUDIO_DIR}reciter_${reciterId}_surah_${String(surahId).padStart(3, '0')}.mp3`;
}

export function manifestKey(reciterId: number, surahId: number): string {
  return `${reciterId}:${surahId}`;
}

export async function getLocalSurahUri(reciterId: number, surahId: number): Promise<string | null> {
  if (isWeb) return null;
  const path = localSurahPath(reciterId, surahId);
  const info = await FileSystem.getInfoAsync(path);
  return info.exists ? path : null;
}

export async function downloadSurahAudio(
  reciterId: number,
  surahId: number,
  onProgress?: (p: number) => void
): Promise<string> {
  await ensureAudioDir();
  const key = manifestKey(reciterId, surahId);
  const setItem = useAppStore.getState().setDownloadItem;
  const dest = localSurahPath(reciterId, surahId);

  setItem(key, { reciterId, surahId, status: 'downloading', progress: 0 });
  try {
    const source = await resolveSurahAudioUrl(reciterId, surahId);
    const downloadResumable = FileSystem.createDownloadResumable(
      source,
      dest,
      {},
      (dp) => {
        const progress =
          dp.totalBytesExpectedToWrite > 0
            ? dp.totalBytesWritten / dp.totalBytesExpectedToWrite
            : 0;
        onProgress?.(progress);
        setItem(key, { reciterId, surahId, status: 'downloading', progress });
      }
    );
    const result = await downloadResumable.downloadAsync();
    const uri = result?.uri || dest;
    setItem(key, { reciterId, surahId, status: 'downloaded', progress: 1, localUri: uri });
    return uri;
  } catch (e: any) {
    setItem(key, {
      reciterId,
      surahId,
      status: 'error',
      progress: 0,
      error: e?.message || 'Download failed',
    });
    throw e;
  }
}

export async function deleteSurahAudio(reciterId: number, surahId: number): Promise<void> {
  if (!isWeb) {
    const path = localSurahPath(reciterId, surahId);
    const info = await FileSystem.getInfoAsync(path);
    if (info.exists) await FileSystem.deleteAsync(path, { idempotent: true });
  }
  useAppStore.getState().removeDownloadItem(manifestKey(reciterId, surahId));
}

export async function deleteReciterDownloads(reciterId: number): Promise<void> {
  const items = useAppStore.getState().downloadManifest.items;
  const keys = Object.keys(items).filter((k) => items[k].reciterId === reciterId);
  for (const k of keys) {
    const it = items[k];
    if (it.surahId) await deleteSurahAudio(reciterId, it.surahId);
  }
}
