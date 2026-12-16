import { QUL_API_BASE } from './config';
import { AyahTimestamp, Reciter } from '../types';
import { sortAndLabelReciters } from '../utils/reciters';

interface QulRecitation {
  id: number;
  reciter_name?: string;
  style?: string;
  name?: string;
  translated_name?: { name?: string; language_name?: string };
  [key: string]: unknown;
}

interface SurahAudioDetails {
  audioUrl: string | null;
  timestamps: AyahTimestamp[];
}

const surahAudioCache = new Map<string, SurahAudioDetails>();

export async function fetchReciters(): Promise<Reciter[]> {
  let list: QulRecitation[] = [];

  try {
    const audioRes = await fetch(`${QUL_API_BASE}/audio/surah_recitations`);
    if (audioRes.ok) {
      const audioJson = await audioRes.json();
      list = Array.isArray(audioJson.recitations) ? audioJson.recitations : [];
    }
  } catch {
  }

  if (!list.length) {
    const res = await fetch(`${QUL_API_BASE}/resources/recitations`);
    if (!res.ok) throw new Error(`QUL reciters ${res.status}`);
    const json = await res.json();
    list = Array.isArray(json) ? json : json.recitations || json.resources || json.data || [];
  }

  const reciters = list
    .filter((r) => r && r.id)
    .map((r) => {
      const name = r.reciter_name || r.translated_name?.name || r.name || `Reciter ${r.id}`;
      return {
        id: r.id,
        name,
        displayName: name,
        style: r.style,
        arabicName: typeof r.name === 'string' ? r.name : undefined,
        source: 'qul' as const,
      };
    });

  return sortAndLabelReciters(reciters);
}

export async function fetchSurahAudioDetails(
  recitationId: number,
  chapter: number
): Promise<SurahAudioDetails> {
  const cacheKey = `${recitationId}:${chapter}`;
  const cached = surahAudioCache.get(cacheKey);
  if (cached) return cached;

  const timestamps: AyahTimestamp[] = [];
  let audioUrl: string | null = null;
  let page = 1;

  while (true) {
    const url = `${QUL_API_BASE}/audio/surah_segments/${recitationId}?chapter=${chapter}&per_page=286&page=${page}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`QUL audio ${res.status}`);
    const json = await res.json();
    if (!audioUrl && typeof json?.audio?.url === 'string') audioUrl = json.audio.url;
    const segments = json?.segments ?? {};

    for (const [verseKey, value] of Object.entries<any>(segments)) {
      const segment = value ?? {};
      timestamps.push({
        verseKey: segment.verse_key || segment.verseKey || verseKey,
        timestampFrom: Number(
          segment.time_from ?? segment.timestamp_from ?? segment.timestampFrom ?? segment.from ?? 0
        ),
        timestampTo: Number(
          segment.time_to ?? segment.timestamp_to ?? segment.timestampTo ?? segment.to ?? 0
        ),
        segments: segment.segments,
      });
    }

    if (!json?.pagination?.next_page) break;
    page = Number(json.pagination.next_page) || page + 1;
  }

  if (!audioUrl) audioUrl = await fetchSurahAudioUrl(recitationId, chapter);

  const details = { audioUrl, timestamps };
  if (audioUrl || timestamps.length) surahAudioCache.set(cacheKey, details);
  return details;
}

async function fetchSurahAudioUrl(recitationId: number, chapter: number): Promise<string | null> {
  const res = await fetch(
    `${QUL_API_BASE}/audio/surah_recitations/${recitationId}?chapter=${chapter}`
  );
  if (!res.ok) throw new Error(`QUL audio ${res.status}`);
  const json = await res.json();
  const recitation = json?.recitation ?? json ?? {};
  const files = recitation.audio_files ?? {};
  const file = files[String(chapter)] ?? files[chapter] ?? {};
  return typeof file.audio_url === 'string'
    ? file.audio_url
    : typeof file.url === 'string'
      ? file.url
      : null;
}

export async function fetchAyahTimestamps(
  recitationId: number,
  chapter: number
): Promise<AyahTimestamp[]> {
  const details = await fetchSurahAudioDetails(recitationId, chapter);
  return details.timestamps;
}

export async function resolveSurahAudioUrl(
  recitationId: number,
  chapter: number
): Promise<string> {
  const details = await fetchSurahAudioDetails(recitationId, chapter);
  if (!details.audioUrl) throw new Error('AUDIO_SOURCE_UNAVAILABLE');
  return details.audioUrl;
}
