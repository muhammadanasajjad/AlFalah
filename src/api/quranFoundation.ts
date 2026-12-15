import { Platform } from 'react-native';
import { QF_API_BASE, QF_AUTH_URL, QF_CLIENT_ID, QF_CLIENT_SECRET, QF_PROXY_BASE } from './config';
import { ArabicScript, Ayah, Surah, TranslationResource } from '../types';

const useQfProxy = Platform.OS === 'web' && Boolean(QF_PROXY_BASE);

let cachedToken: { token: string; exp: number } | null = null;

function basicAuthHeader() {
  // btoa is available in RN/web runtimes; Buffer fallback for node contexts.
  const raw = `${QF_CLIENT_ID}:${QF_CLIENT_SECRET}`;
  if (typeof btoa === 'function') return `Basic ${btoa(raw)}`;
  // @ts-ignore
  return `Basic ${Buffer.from(raw).toString('base64')}`;
}

async function requestToken(scope: string): Promise<{ ok: boolean; status: number; body: string }> {
  const body = new URLSearchParams({ grant_type: 'client_credentials', scope });
  const res = await fetch(QF_AUTH_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      Accept: 'application/json',
      Authorization: basicAuthHeader(),
    },
    body: body.toString(),
  });
  const text = await res.text().catch(() => '');
  return { ok: res.ok, status: res.status, body: text };
}

async function getAccessToken(): Promise<string | null> {
  if (cachedToken && cachedToken.exp > Date.now() + 30000) return cachedToken.token;
  if (!QF_CLIENT_ID || !QF_CLIENT_SECRET) return null;

  // New apps use granular scopes; legacy creds may use "content".
  const attempts = [
    'content.quran.read content.translations.read content.metadata.read content.audio.read',
    'content',
  ];
  let lastErr = '';
  for (const scope of attempts) {
    const r = await requestToken(scope);
    if (r.ok) {
      const json = JSON.parse(r.body);
      if (!json.access_token) throw new Error('QF auth: no access_token in response');
      cachedToken = {
        token: json.access_token,
        exp: Date.now() + (Number(json.expires_in) || 3600) * 1000,
      };
      return cachedToken.token;
    }
    lastErr = `QF auth ${r.status}: ${r.body.slice(0, 180)}`;
    // only try next scope on invalid_scope; otherwise bail
    if (!(r.status === 400 && r.body.includes('invalid_scope'))) break;
  }
  throw new Error(lastErr || 'QF auth failed');
}

async function qfGet<T>(path: string, params?: Record<string, string | number | undefined>, retry = true): Promise<T> {
  if (useQfProxy) {
    const url = new URL(`${QF_PROXY_BASE.replace(/\/$/, '')}${path}`);
    if (params) {
      Object.entries(params).forEach(([k, v]) => {
        if (v !== undefined && v !== '') url.searchParams.set(k, String(v));
      });
    }
    let res: Response;
    try {
      res = await fetch(url.toString(), { headers: { Accept: 'application/json' } });
    } catch (e: any) {
      throw new Error(`${e?.message || 'Network error'}. Is the local proxy running? (npm run proxy)`);
    }
    const text = await res.text().catch(() => '');
    if (!res.ok) throw new Error(`API ${res.status}: ${text.slice(0, 220)}`);
    return JSON.parse(text) as T;
  }

  const url = new URL(`${QF_API_BASE}${path}`);
  if (params) {
    Object.entries(params).forEach(([k, v]) => {
      if (v !== undefined && v !== '') url.searchParams.set(k, String(v));
    });
  }
  const token = await getAccessToken();
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) headers['x-auth-token'] = token;
  if (QF_CLIENT_ID) headers['x-client-id'] = QF_CLIENT_ID;

  let res: Response;
  try {
    res = await fetch(url.toString(), { headers });
  } catch (e: any) {
    const hint = !QF_CLIENT_ID
      ? 'Missing QF credentials. Set EXPO_PUBLIC_QF_CLIENT_ID/SECRET in .env.'
      : Platform.OS === 'web'
        ? 'Network/CORS error. Run the local proxy (npm run proxy) and set EXPO_PUBLIC_QF_PROXY_BASE=http://localhost:8787 in .env, then restart Expo.'
        : 'QF API network error. Check the device connection and QF credentials.';
    throw new Error(`${e?.message || 'Network error'}. ${hint}`);
  }

  if (res.status === 401 && retry) {
    cachedToken = null;
    return qfGet<T>(path, params, false);
  }
  const text = await res.text().catch(() => '');
  if (!res.ok) throw new Error(`QF API ${res.status}: ${text.slice(0, 220)}`);
  return JSON.parse(text) as T;
}

export async function fetchChapters(): Promise<Surah[]> {
  const data = await qfGet<{ chapters: Surah[] }>('/chapters', { language: 'en' });
  return data.chapters || [];
}

function arabicTextField(script: ArabicScript): string {
  return script === 'indopak' ? 'text_indopak_nastaleeq' : 'text_uthmani';
}

export async function fetchVersesByPage(
  pageNumber: number,
  translationId?: number,
  script: ArabicScript = 'madani'
): Promise<Ayah[]> {
  const textField = arabicTextField(script);
  const data = await qfGet<{ verses: Ayah[] }>(`/verses/by_page/${pageNumber}`, {
    words: 'true',
    translations: translationId,
    fields: `${textField},chapter_id,page_number`,
    per_page: 50,
    word_fields: `${textField},char_type_name,line_number`,
  });
  return data.verses || [];
}

export async function fetchVersesByChapter(
  chapterNumber: number,
  translationId?: number,
  script: ArabicScript = 'madani'
): Promise<Ayah[]> {
  const textField = arabicTextField(script);
  const data = await qfGet<{ verses: Ayah[] }>(`/verses/by_chapter/${chapterNumber}`, {
    words: 'true',
    translations: translationId,
    ...(script === 'madani' ? { mushaf: 1 } : {}),
    fields: `${textField},chapter_id,page_number`,
    per_page: 300,
    word_fields:
      script === 'madani'
        ? `${textField},code_v2,text_qpc_hafs,char_type_name,line_number,page_number,verse_key`
        : `${textField},char_type_name,line_number,page_number,verse_key`,
  });
  return data.verses || [];
}

export async function fetchQcfVersesByPage(pageNumber: number): Promise<Ayah[]> {
  const data = await qfGet<{ verses: Ayah[] }>(`/verses/by_page/${pageNumber}`, {
    words: 'true',
    mushaf: 1,
    word_fields:
      'code_v2,text_qpc_hafs,text_uthmani,line_number,page_number,char_type_name,verse_key',
    per_page: 50,
  });
  return data.verses || [];
}

export async function fetchIndoPakVersesByPage(pageNumber: number): Promise<Ayah[]> {
  const data = await qfGet<{ verses: Ayah[] }>(`/verses/by_page/${pageNumber}`, {
    words: 'true',
    mushaf: 6,
    word_fields:
      'text_indopak_nastaleeq,text_uthmani,line_number,page_number,char_type_name,verse_key',
    per_page: 50,
  });
  return data.verses || [];
}

export async function fetchBismillahText(script: ArabicScript = 'madani'): Promise<string> {
  const field = script === 'indopak' ? 'text_indopak_nastaleeq' : 'text_qpc_hafs';
  const data = await qfGet<{ verse: Ayah }>('/verses/by_key/1:1', {
    words: 'true',
    word_fields: `${field},char_type_name`,
  });
  return (data.verse?.words || [])
    .filter((word) => word.char_type_name === 'word')
    .map((word) => (script === 'indopak' ? word.text_indopak_nastaleeq : word.text_qpc_hafs) || '')
    .filter(Boolean)
    .join(' ');
}

export async function fetchVersePageNumber(verseKey: string, script: ArabicScript = 'madani'): Promise<number | null> {
  const mushaf = script === 'indopak' ? 6 : 1;
  const data = await qfGet<{ verse: Ayah }>(`/verses/by_key/${verseKey}`, {
    fields: 'page_number,chapter_id,verse_key',
    mushaf,
  });
  const page = Number((data.verse as any)?.page_number);
  return Number.isFinite(page) && page > 0 ? page : null;
}


export async function fetchTranslations(): Promise<TranslationResource[]> {
  const data = await qfGet<{ translations: TranslationResource[] }>('/resources/translations', {
    language: 'en',
  });
  return data.translations || [];
}
