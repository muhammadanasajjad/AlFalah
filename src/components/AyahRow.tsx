import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { ArabicScript, Ayah } from '../types';
import { theme } from '../theme';
import { getAyahArabicText } from '../utils/quran';

interface Props {
  ayah: Ayah;
  selected: boolean;
  active: boolean;
  showTranslation: boolean;
  script: ArabicScript;
  fontSizeArabic: number;
  fontSizeTranslation: number;
  onPress: () => void;
  onLongPress: () => void;
}

export function AyahRow({
  ayah,
  selected,
  active,
  showTranslation,
  script,
  fontSizeArabic,
  fontSizeTranslation,
  onPress,
  onLongPress,
}: Props) {
  const arabic = getAyahArabicText(ayah, script);
  const translation = ayah.translations?.[0]?.text ?? '';
  const fontFamily = theme.font.arabic[script];
  const lineHeight = fontSizeArabic * (script === 'indopak' ? 2.35 : 1.9);
  return (
    <Pressable
      onPress={onPress}
      onLongPress={onLongPress}
      style={[styles.row, selected && styles.selected, active && styles.active]}
    >
      <View style={styles.header}>
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{ayah.verse_key}</Text>
        </View>
        <Text style={styles.holdText}>{active ? 'Playing' : 'Hold for actions'}</Text>
      </View>
      <Text style={[styles.arabic, { fontFamily, fontSize: fontSizeArabic, lineHeight }]}>
        {arabic}
      </Text>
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
  selected: {
    backgroundColor: theme.colours.surface,
  },
  active: {
    backgroundColor: theme.colours.surfaceAlt,
    borderLeftWidth: 3,
    borderLeftColor: theme.colours.primary,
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
  translation: {
    color: theme.colours.textMuted,
    marginTop: 10,
    textAlign: 'left',
  },
});
