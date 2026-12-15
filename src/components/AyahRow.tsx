import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArabicScript, Ayah } from '../types';
import { theme } from '../theme';
import { getAyahArabicText, getWordArabicText } from '../utils/quran';
import { isQcfFontLoaded, loadQcfPageFont, qcfFontFamily } from '../services/qcfFonts';

interface Props {
  ayah: Ayah;
  active: boolean;
  showTranslation: boolean;
  script: ArabicScript;
  fontSizeArabic: number;
  fontSizeTranslation: number;
  onLongPress: () => void;
}

export function AyahRow({
  ayah,
  active,
  showTranslation,
  script,
  fontSizeArabic,
  fontSizeTranslation,
  onLongPress,
}: Props) {
  const arabic = getAyahArabicText(ayah, script);
  const translation = ayah.translations?.[0]?.text ?? '';
  const fontFamily = theme.font.arabic[script];
  const lineHeight = fontSizeArabic * (script === 'indopak' ? 2.35 : 1.9);
  const [qcfReady, setQcfReady] = useState(false);
  const pageNumber = Number(ayah.page_number) || 0;
  const useQcf = script === 'madani' && pageNumber > 0 && (ayah.words?.length ?? 0) > 0;

  useEffect(() => {
    let mounted = true;
    if (!useQcf) return;
    if (isQcfFontLoaded(pageNumber)) return;
    void loadQcfPageFont(pageNumber).then((ok) => {
      if (mounted) setQcfReady(ok);
    });
    return () => { mounted = false; };
  }, [useQcf, pageNumber]);

  return (
    <Pressable
      onLongPress={onLongPress}
      delayLongPress={250}
      style={[
        styles.row,
        active && styles.active,
      ]}
    >
      <View style={styles.header}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{ayah.verse_key}</Text>
        </View>
        <Text style={styles.holdText}>{active ? 'Playing' : 'Hold for options'}</Text>
      </View>
      {useQcf ? (
        <View style={styles.arabicWrap}>
          {(ayah.words || []).map((word, index) => {
            const wordPage = Number(word.page_number) || pageNumber;
            const isEnd = word.char_type_name === 'end';
            const ready = !isEnd && (qcfReady || isQcfFontLoaded(wordPage));
            const text = isEnd
              ? word.text_qpc_hafs || getWordArabicText(word, script)
              : ready
                ? word.code_v2 || word.text_qpc_hafs || getWordArabicText(word, script)
                : word.text_qpc_hafs || getWordArabicText(word, script);
            const family = isEnd || !ready ? theme.font.arabic.madani : qcfFontFamily(wordPage);
            return (
              <Text
                key={`${ayah.verse_key}-${word.position || index}`}
                style={[styles.word, { fontFamily: family, fontSize: fontSizeArabic, lineHeight }]}
              >
                {`${text}${index < (ayah.words?.length ?? 0) - 1 ? ' ' : ''}`}
              </Text>
            );
          })}
        </View>
      ) : (
        <Text style={[styles.arabic, { fontFamily, fontSize: fontSizeArabic, lineHeight }]}>
          {arabic}
        </Text>
      )}
      {showTranslation && !!translation && (
        <Text style={[styles.translation, { fontSize: fontSizeTranslation, lineHeight: fontSizeTranslation * 1.6 }]}>
          {translation}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    padding: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: theme.colours.border,
    backgroundColor: theme.colours.background,
  },
  active: {
    backgroundColor: theme.colours.surfaceAlt,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  badge: {
    backgroundColor: theme.colours.primaryMuted,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: theme.radius.sm,
  },
  badgeText: { color: theme.colours.text, fontSize: 12 },
  holdText: { color: theme.colours.textMuted, fontSize: 11 },
  arabic: {
    color: theme.colours.text,
    textAlign: 'right',
    writingDirection: 'rtl',
  },
  arabicWrap: {
    flexDirection: 'row-reverse',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
  },
  word: {
    color: theme.colours.text,
  },
  translation: {
    color: theme.colours.textMuted,
    marginTop: 10,
    textAlign: 'left',
  },
});
