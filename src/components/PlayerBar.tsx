import React from 'react';
import { ImageSourcePropType, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { theme } from '../theme';
import { ReciterAvatar } from './ReciterAvatar';

interface Props {
  visible: boolean;
  title: string;
  subtitle: string;
  imageSource?: ImageSourcePropType | null;
  isPlaying: boolean;
  onToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
  onStop: () => void;
}

export function PlayerBar({
  visible,
  title,
  subtitle,
  imageSource,
  isPlaying,
  onToggle,
  onPrev,
  onNext,
  onStop,
}: Props) {
  if (!visible) return null;
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <ReciterAvatar name={title} source={imageSource} size={36} />
        <View style={styles.meta}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>
        </View>
        <View style={styles.controls}>
          <Pressable onPress={onPrev} style={styles.ctrlBtn} accessibilityLabel="Previous ayah">
            <Ionicons name="play-skip-back" size={18} color={theme.colours.text} />
          </Pressable>
          <Pressable onPress={onToggle} style={[styles.ctrlBtn, styles.playBtn]} accessibilityLabel={isPlaying ? 'Pause' : 'Play'}>
            <Ionicons name={isPlaying ? 'pause' : 'play'} size={20} color={theme.colours.text} />
          </Pressable>
          <Pressable onPress={onNext} style={styles.ctrlBtn} accessibilityLabel="Next ayah">
            <Ionicons name="play-skip-forward" size={18} color={theme.colours.text} />
          </Pressable>
        </View>
        <Pressable onPress={onStop} style={[styles.ctrlBtn, styles.stopBtn]} accessibilityLabel="Stop recitation">
          <Ionicons name="close" size={18} color={theme.colours.text} />
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    left: 12,
    right: 12,
    bottom: 12,
    backgroundColor: theme.colours.surface,
    borderWidth: 1,
    borderColor: theme.colours.border,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meta: { flex: 1, paddingRight: 2 },
  title: { color: theme.colours.text, fontSize: 14, fontWeight: '600' },
  subtitle: { color: theme.colours.textMuted, fontSize: 12, marginTop: 2 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  stopBtn: { width: 32, height: 32, borderRadius: 16 },
  ctrlBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: theme.colours.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: { backgroundColor: theme.colours.primaryMuted, width: 42, height: 42, borderRadius: 21 },
});
