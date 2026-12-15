import React, { useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { fetchQcfVersesByPage } from '../api/quranFoundation';
import { cacheKeys, getCached, setCached } from '../services/cache';
import { isQcfFontLoaded, loadQcfPageFont, qcfFontFamily } from '../services/qcfFonts';
import { theme } from '../theme';
import { Ayah, Surah } from '../types';
import { buildMushafPageRows, PageLineToken } from '../utils/quran';

interface Props {
  pageNumber: number;
  chapters: Surah[];
  bismillahText: string;
  selectedAyahKey: string | null;
  activeAyahKey: string | null;
  fontSize: number;
  width: number;
  onPressOutAyah?: (key: string) => void;
  onLongPressAyah: (ayah: Ayah, ayahs: Ayah[]) => void;
}

export function QcfMushafPage({
  pageNumber,
  chapters,
  bismillahText,
  selectedAyahKey,
  activeAyahKey,
  fontSize,
  width,
  onPressOutAyah,
  onLongPressAyah,
}: Props) {
  const [ayahs, setAyahs] = useState<Ayah[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [fontLoaded, setFontLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;
    const fontRequest = loadQcfPageFont(pageNumber);

    (async () => {
      setLoading(true);
      setError(null);
      const key = cacheKeys.qcfPage(pageNumber);
      const cached = await getCached<Ayah[]>(key);
      if (mounted && cached?.length) setAyahs(cached);

      try {
        const fresh = await fetchQcfVersesByPage(pageNumber);
        if (mounted && fresh.length) {
          setAyahs(fresh);
          setCached(key, fresh);
        } else if (mounted && !cached?.length) {
          setAyahs([]);
        }
      } catch (e: any) {
        if (mounted && !cached?.length) {
          setError(e?.message || 'Failed to load this page.');
        }
      }

      const ok = await fontRequest;
      if (mounted) setFontLoaded(ok);
      if (mounted) setLoading(false);
    })();

    return () => {
      mounted = false;
    };
  }, [pageNumber]);

  const rows = useMemo(
    () => buildMushafPageRows(pageNumber, ayahs, chapters),
    [pageNumber, ayahs, chapters]
  );

  const qcfFontSize = Math.max(12, Math.min((width - 8) / 18, fontSize * 1.6));
  const lineHeight = qcfFontSize * 2.15;
  const minPageHeight = lineHeight * (pageNumber <= 2 ? 8 : 15) + 24;

  const renderWord = (token: PageLineToken, index: number, total: number) => {
    const word = token.word;
    const wordPage = Number(word.page_number) || pageNumber;
    const isEnd = word.char_type_name === 'end';
    const ready = isEnd || !fontLoaded ? false : isQcfFontLoaded(wordPage) || wordPage === pageNumber;
    const text = isEnd
      ? word.text_qpc_hafs || ''
      : ready
        ? word.code_v2 || word.text_qpc_hafs || ''
        : word.text_qpc_hafs || '';
    const family = isEnd || !ready
      ? theme.font.arabic.madani
      : qcfFontFamily(wordPage);
    const verseKey = String(word.verse_key || token.ayah.verse_key);

    return (
      <Text
        key={`${verseKey}-${word.position || index}`}
        onPressOut={() => onPressOutAyah?.(verseKey)}
        onLongPress={() => onLongPressAyah(token.ayah, ayahs)}
        style={[
          styles.word,
          {
            fontFamily: family,
            fontSize: qcfFontSize,
            lineHeight,
          },
          selectedAyahKey === verseKey && styles.wordSelected,
          activeAyahKey === verseKey && styles.wordActive,
        ]}
      >
        {`${text}${index < total - 1 ? ' ' : ''}`}
      </Text>
    );
  };

  return (
    <View style={[styles.page, { width, minHeight: minPageHeight, flexGrow: 1 }]}>
      {loading && ayahs.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colours.primary} />
          <Text style={styles.hint}>Loading page...</Text>
        </View>
      ) : error && ayahs.length === 0 ? (
        <View style={styles.center}>
          <Text style={styles.error}>{error}</Text>
        </View>
      ) : (
        rows.map((row) => {
          if (row.type === 'words') {
            return (
              <View key={`line-${row.lineNumber}`} style={[styles.line, { minHeight: lineHeight }]}>
                <Text
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                  numberOfLines={1}
                  ellipsizeMode="clip"
                  style={styles.lineText}
                >
                  {row.tokens.map((token, index) =>
                    renderWord(token, index, row.tokens.length)
                  )}
                </Text>
              </View>
            );
          }

          if (row.type === 'surah-name') {
            return (
              <View key={`line-${row.lineNumber}`} style={[styles.line, { minHeight: lineHeight }]}>
                <Text
                  style={[
                    styles.surahName,
                    {
                      fontFamily: theme.font.qcfSurahNames,
                      fontSize: qcfFontSize * 1.5,
                      lineHeight,
                    },
                  ]}
                >
                  {String(row.chapter).padStart(3, '0')}
                </Text>
              </View>
            );
          }

          return (
            <View key={`line-${row.lineNumber}`} style={[styles.line, { minHeight: lineHeight }]}>
              <Text
                numberOfLines={1}
                style={[
                  styles.bismillah,
                  {
                    fontFamily: theme.font.arabic.madani,
                    fontSize: qcfFontSize * 1.1,
                    lineHeight,
                  },
                ]}
              >
                {bismillahText}
              </Text>
            </View>
          );
        })
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: {
    paddingHorizontal: 2,
    paddingVertical: 8,
    backgroundColor: 'transparent',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colours.border,
    justifyContent: 'center',
  },
  line: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  lineText: {
    alignSelf: 'center',
    maxWidth: '100%',
    flexShrink: 1,
    textAlign: 'center',
    writingDirection: 'rtl',
    direction: 'rtl',
  },
  word: {
    color: theme.colours.text,
    writingDirection: 'rtl',
  },
  wordSelected: {
    color: theme.colours.primary,
    backgroundColor: theme.colours.primaryMuted,
  },
  wordActive: {
    color: theme.colours.accent,
  },
  surahName: {
    color: theme.colours.text,
    textAlign: 'center',
  },
  bismillah: {
    color: theme.colours.text,
    textAlign: 'center',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  hint: {
    color: theme.colours.textMuted,
    fontSize: 12,
  },
  error: {
    color: theme.colours.danger,
    fontSize: 12,
    textAlign: 'center',
  },
});
