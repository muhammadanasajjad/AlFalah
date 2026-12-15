import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';

const isWeb = Platform.OS === 'web';
const DIR = isWeb ? '' : FileSystem.documentDirectory + 'reciter-images/';

function safeName(id: number, url: string) {
  const extMatch = url.split('?')[0].match(/\.(jpg|jpeg|png|webp)$/i);
  const ext = (extMatch?.[1] || 'jpg').toLowerCase();
  return `${id}.${ext}`;
}

async function ensureDir() {
  if (isWeb) return;
  const info = await FileSystem.getInfoAsync(DIR);
  if (!info.exists) await FileSystem.makeDirectoryAsync(DIR, { intermediates: true });
}

export async function getCachedReciterImageUri(reciterId: number, remoteUrl?: string | null): Promise<string | null> {
  if (isWeb || !remoteUrl) return remoteUrl ?? null;
  try {
    await ensureDir();
    // try common extensions
    for (const ext of ['jpg', 'jpeg', 'png', 'webp']) {
      const p = `${DIR}${reciterId}.${ext}`;
      const info = await FileSystem.getInfoAsync(p);
      if (info.exists) return p;
    }
    const target = `${DIR}${safeName(reciterId, remoteUrl)}`;
    const dl = await FileSystem.downloadAsync(remoteUrl, target);
    if (dl.status >= 200 && dl.status < 300) return dl.uri;
    return remoteUrl;
  } catch {
    return remoteUrl ?? null;
  }
}
