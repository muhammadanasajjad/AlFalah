export type ViewMode = 'page' | 'translation';
export type ArabicScript = 'madani' | 'indopak';

export interface Surah {
  id: number;
  name_simple: string;
  name_arabic: string;
  verses_count: number;
  bismillah_pre?: boolean;
}

export interface TranslationResource {
  id: number;
  name: string;
  language_name?: string;
}

export interface AyahWord {
  id?: number;
  position?: number;
  verse_key?: string;
  line_number?: number;
  code_v2?: string;
  text_uthmani?: string;
  text_qpc_hafs?: string;
  text_indopak_nastaleeq?: string;
  text?: string;
  char_type_name?: string;
  [key: string]: unknown;
}

export interface Ayah {
  id: number;
  verse_key: string; // "2:255"
  verse_number: number;
  chapter_id?: number;
  page_number?: number;
  text_uthmani?: string;
  text_indopak_nastaleeq?: string;
  words?: AyahWord[];
  translations?: { id?: number; resource_id?: number; text: string }[];
  audio?: { url?: string; segments?: unknown[] };
  [key: string]: unknown;
}

export interface Reciter {
  id: number;
  name: string;
  style?: string;
  arabicName?: string;
  imageUrl?: string | null;
  source: 'qul';
}

export interface AyahTimestamp {
  verseKey: string;
  timestampFrom: number; // ms
  timestampTo: number; // ms
  segments?: number[][];
}

export interface DownloadStatus {
  reciterId: number;
  surahId?: number; // undefined means full set tracked separately
  status: 'not_downloaded' | 'downloading' | 'downloaded' | 'error';
  progress: number; // 0-1
  localUri?: string;
  error?: string;
}

export interface DownloadManifest {
  // key: `${reciterId}:${surahId}`
  items: Record<string, DownloadStatus>;
}

export interface PlayerState {
  isPlaying: boolean;
  isLoading: boolean;
  currentReciterId: number | null;
  currentSurahId: number | null;
  currentAyahKey: string | null; // verse_key
  positionMillis: number;
  durationMillis: number;
  playbackRate: number;
  repeat: 'off' | 'ayah' | 'surah';
}
