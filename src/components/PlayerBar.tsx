import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';

interface Props {
  visible: boolean;
  title: string;
  subtitle: string;
  isPlaying: boolean;
  positionMillis: number;
  durationMillis: number;
  onToggle: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (ms: number) => void;
}

function fmt(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function PlayerBar({
  visible,
  title,
  subtitle,
  isPlaying,
  positionMillis,
  durationMillis,
  onToggle,
  onPrev,
  onNext,
  onSeek,
}: Props) {
  if (!visible) return null;
  const progress = durationMillis > 0 ? Math.min(1, positionMillis / durationMillis) : 0;
  return (
    <View style={styles.container}>
      <View style={styles.row}>
        <View style={styles.meta}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
          <Text style={styles.subtitle} numberOfLines={1}>{subtitle}</Text>
        </View>
        <View style={styles.controls}>
          <Pressable onPress={onPrev} style={styles.ctrlBtn}><Text style={styles.ctrlText}>Prev</Text></Pressable>
          <Pressable onPress={onToggle} style={[styles.ctrlBtn, styles.playBtn]}>
            <Text style={styles.playText}>{isPlaying ? 'Pause' : 'Play'}</Text>
          </Pressable>
          <Pressable onPress={onNext} style={styles.ctrlBtn}><Text style={styles.ctrlText}>Next</Text></Pressable>
        </View>
      </View>
      <Pressable
        style={styles.seekTrack}
        onPress={(e) => {
          const w = (e.nativeEvent as any).layout?.width || 300;
          const x = (e.nativeEvent as any).locationX ?? 0;
          if (durationMillis > 0) onSeek((x / w) * durationMillis);
        }}
      >
        <View style={[styles.seekFill, { width: `${progress * 100}%` }]} />
      </Pressable>
      <View style={styles.timeRow}>
        <Text style={styles.time}>{fmt(positionMillis)}</Text>
        <Text style={styles.time}>{fmt(durationMillis)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: theme.colours.surface,
    borderTopWidth: 1,
    borderTopColor: theme.colours.border,
    paddingHorizontal: 12,
    paddingTop: 10,
    paddingBottom: 8,
  },
  row: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  meta: { flex: 1, paddingRight: 10 },
  title: { color: theme.colours.text, fontSize: 14, fontWeight: '600' },
  subtitle: { color: theme.colours.textMuted, fontSize: 12, marginTop: 2 },
  controls: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  ctrlBtn: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colours.surfaceAlt,
  },
  ctrlText: { color: theme.colours.text, fontSize: 12 },
  playBtn: { backgroundColor: theme.colours.primaryMuted },
  playText: { color: theme.colours.text, fontSize: 12, fontWeight: '600' },
  seekTrack: {
    height: 4,
    backgroundColor: theme.colours.border,
    borderRadius: 2,
    marginTop: 10,
    overflow: 'hidden',
  },
  seekFill: { height: 4, backgroundColor: theme.colours.primary },
  timeRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  time: { color: theme.colours.textMuted, fontSize: 11 },
});
