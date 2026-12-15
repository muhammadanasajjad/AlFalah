import { ArabicScript, Ayah, AyahWord, Surah } from '../types';

export function ayahKeyToParts(key: string): { surah: number; ayah: number } {
  const [s, a] = key.split(':').map((n) => parseInt(n, 10));
  return { surah: s || 1, ayah: a || 1 };
}

export function partsToAyahKey(surah: number, ayah: number): string {
  return `${surah}:${ayah}`;
}

export function getWordArabicText(word: AyahWord, script: ArabicScript): string {
  if (script === 'indopak') {
    return word.text_indopak_nastaleeq ?? word.text_uthmani ?? word.text ?? '';
  }
  return word.text_uthmani ?? word.text ?? '';
}

export function getAyahArabicText(ayah: Ayah, script: ArabicScript = 'madani'): string {
  const direct = script === 'indopak' ? ayah.text_indopak_nastaleeq : ayah.text_uthmani;
  if (direct) return direct;
  if (ayah.words?.length) {
    return ayah.words.map((word) => getWordArabicText(word, script)).filter(Boolean).join(' ');
  }
  return '';
}

export interface PageLineToken {
  ayah: Ayah;
  word: AyahWord;
}

export interface PageLine {
  lineNumber: number;
  tokens: PageLineToken[];
}

export type MushafRow =
  | { type: 'words'; lineNumber: number; tokens: PageLineToken[] }
  | { type: 'surah-name'; lineNumber: number; chapter: number }
  | { type: 'bismillah'; lineNumber: number; chapter: number };

export function getPageLines(ayahs: Ayah[]): PageLine[] {
  const groups = new Map<number, PageLineToken[]>();

  ayahs.forEach((ayah) => {
    (ayah.words || []).forEach((word) => {
      const lineNumber = Number(word.line_number ?? 0) || 0;
      const existing = groups.get(lineNumber);
      if (existing) existing.push({ ayah, word });
      else groups.set(lineNumber, [{ ayah, word }]);
    });
  });

  return Array.from(groups.entries())
    .sort(([a], [b]) => a - b)
    .map(([lineNumber, tokens]) => ({ lineNumber, tokens }));
}

function tokenChapter(token: PageLineToken): number {
  const key = String(token.word.verse_key ?? token.ayah.verse_key ?? '1:1');
  return Number(key.split(':')[0]) || 1;
}

function hasBismillah(chapters: Map<number, Surah>, chapter: number): boolean {
  const chapterData = chapters.get(chapter);
  if (chapterData && typeof chapterData.bismillah_pre === 'boolean') {
    return chapterData.bismillah_pre;
  }
  return chapter !== 1 && chapter !== 9;
}

export function buildMushafPageRows(
  pageNumber: number,
  ayahs: Ayah[],
  chapters: Surah[]
): MushafRow[] {
  const lines = new Map(getPageLines(ayahs).map((line) => [line.lineNumber, line.tokens]));
  const lineCount = pageNumber <= 2 ? 8 : 15;
  const chapterMap = new Map(chapters.map((chapter) => [chapter.id, chapter]));
  const rows: MushafRow[] = [];

  for (let line = 1; line <= lineCount; line++) {
    const tokens = lines.get(line);
    if (tokens?.length) {
      rows.push({ type: 'words', lineNumber: line, tokens });
      continue;
    }

    let next = line + 1;
    while (next <= lineCount && !lines.has(next)) next++;

    if (next > lineCount) {
      let lastTokens: PageLineToken[] | null = null;
      for (let i = rows.length - 1; i >= 0; i--) {
        const row = rows[i];
        if (row.type === 'words') {
          lastTokens = row.tokens;
          break;
        }
      }
      const chapter = lastTokens?.length ? tokenChapter(lastTokens[lastTokens.length - 1]) + 1 : 1;
      rows.push({ type: 'surah-name', lineNumber: line, chapter });
      continue;
    }

    const nextTokens = lines.get(next) || [];
    const chapter = nextTokens.length ? tokenChapter(nextTokens[0]) : 1;
    const isBismillah = next === line + 1 && hasBismillah(chapterMap, chapter);
    rows.push({
      lineNumber: line,
      type: isBismillah ? 'bismillah' : 'surah-name',
      chapter,
    });
  }

  return rows;
}

export function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, '').trim();
}

export const TOTAL_PAGES = 604;
export const TOTAL_INDOPAK_15_LINE_PAGES = 610;
export const TOTAL_SURAHS = 114;
