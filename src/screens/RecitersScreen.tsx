import React, { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '../components/Screen';
import { theme } from '../theme';
import { fetchReciters } from '../api/qul';
import { Reciter } from '../types';
import { useAppStore } from '../store/useAppStore';
import {
  deleteReciterDownloads,
  deleteSurahAudio,
  downloadSurahAudio,
  isAudioSupported,
  manifestKey,
  WEB_AUDIO_MESSAGE,
} from '../services/downloadService';
import { TOTAL_SURAHS } from '../utils/quran';

export function RecitersScreen() {
  const store = useAppStore();
  const [reciters, setReciters] = useState<Reciter[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchReciters();
      setReciters(list);
      const state = useAppStore.getState();
      if (!state.selectedReciterId && list.length) state.setSelectedReciterId(list[0].id);
    } catch (e: any) {
      setError(e?.message || 'Failed to load reciters from QUL.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const isDownloaded = (reciterId: number, surahId: number) =>
    store.downloadManifest.items[manifestKey(reciterId, surahId)]?.status === 'downloaded';

  const downloadProgress = (reciterId: number, surahId: number) =>
    store.downloadManifest.items[manifestKey(reciterId, surahId)]?.progress ?? 0;

  const downloadStatus = (reciterId: number, surahId: number) =>
    store.downloadManifest.items[manifestKey(reciterId, surahId)]?.status ?? 'not_downloaded';

  const downloadCurrentSurah = async (reciterId: number) => {
    if (!isAudioSupported) {
      setError(WEB_AUDIO_MESSAGE);
      return;
    }
    try {
      await downloadSurahAudio(reciterId, store.currentSurah);
    } catch (e: any) {
      Alert.alert('Download failed', e?.message || 'Could not download audio.');
    }
  };

  const downloadFullSet = async (reciterId: number) => {
    if (!isAudioSupported) {
      setError(WEB_AUDIO_MESSAGE);
      return;
    }
    // Download sequentially to avoid overwhelming device/network.
    for (let s = 1; s <= TOTAL_SURAHS; s++) {
      const status = downloadStatus(reciterId, s);
      if (status === 'downloaded') continue;
      try {
        await downloadSurahAudio(reciterId, s);
      } catch {
        // continue with next; item marked error in manifest
      }
    }
  };

  const deleteCurrentSurah = async (reciterId: number) => {
    await deleteSurahAudio(reciterId, store.currentSurah);
  };

  const deleteAll = async (reciterId: number) => {
    Alert.alert('Delete downloads', 'Delete all downloaded audio for this reciter?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteReciterDownloads(reciterId) },
    ]);
  };

  const downloadedCount = (reciterId: number) =>
    Object.values(store.downloadManifest.items).filter((i) => i.reciterId === reciterId && i.status === 'downloaded').length;

  const renderItem = ({ item }: { item: Reciter }) => {
    const selected = store.selectedReciterId === item.id;
    const isOpen = expanded === item.id;
    const count = downloadedCount(item.id);
    const currentStatus = downloadStatus(item.id, store.currentSurah);
    const currentProgress = downloadProgress(item.id, store.currentSurah);
    const initials = item.name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join('') || 'R';
    return (
      <View style={[styles.card, selected && styles.cardSelected]}>
        <Pressable onPress={() => { store.setSelectedReciterId(item.id); setExpanded(isOpen ? null : item.id); }}>
          <View style={styles.cardHeader}>
            {item.imageUrl ? (
              <Image source={{ uri: item.imageUrl }} style={styles.avatar} />
            ) : (
              <View style={styles.avatarFallback}>
                <Text style={styles.avatarFallbackText}>{initials}</Text>
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text style={styles.name}>{item.name}</Text>
              <Text style={styles.meta}>
                {item.style || 'Recitation'} · {count}/{TOTAL_SURAHS} surahs downloaded
              </Text>
            </View>
            <Text style={styles.selectText}>{selected ? 'Selected' : 'Select'}</Text>
          </View>
        </Pressable>

        {isOpen && (
          <View style={styles.actions}>
            <Text style={styles.sectionLabel}>Current surah ({store.currentSurah})</Text>
            <View style={styles.actionRow}>
              <Pressable style={styles.btn} onPress={() => downloadCurrentSurah(item.id)}>
                <Text style={styles.btnText}>
                  {currentStatus === 'downloading'
                    ? `Downloading ${Math.round(currentProgress * 100)}%`
                    : isDownloaded(item.id, store.currentSurah)
                    ? 'Re-download'
                    : 'Download surah'}
                </Text>
              </Pressable>
              {isDownloaded(item.id, store.currentSurah) && (
                <Pressable style={[styles.btn, styles.btnAlt]} onPress={() => deleteCurrentSurah(item.id)}>
                  <Text style={styles.btnText}>Delete surah</Text>
                </Pressable>
              )}
            </View>

            <Text style={styles.sectionLabel}>Full set</Text>
            <View style={styles.actionRow}>
              <Pressable style={styles.btn} onPress={() => downloadFullSet(item.id)}>
                <Text style={styles.btnText}>Download all</Text>
              </Pressable>
              <Pressable style={[styles.btn, styles.btnDanger]} onPress={() => deleteAll(item.id)}>
                <Text style={styles.btnDangerText}>Delete all</Text>
              </Pressable>
            </View>
            <Text style={styles.note}>
              Audio is downloaded from QUL source files and played locally (no direct CDN streaming).
            </Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <Screen>
      <View style={styles.header}>
        <Text style={styles.title}>Reciters</Text>
        <Text style={styles.subtitle}>Select and download reciters for offline playback.</Text>
        {!isAudioSupported && <Text style={styles.error}>{WEB_AUDIO_MESSAGE}</Text>}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {loading && reciters.length === 0 ? (
        <View style={styles.center}>
          <ActivityIndicator color={theme.colours.primary} />
          <Text style={styles.muted}>Loading reciters...</Text>
        </View>
      ) : (
        <FlatList
          data={reciters}
          keyExtractor={(r) => String(r.id)}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <View style={styles.center}>
              <Text style={styles.muted}>No reciters found.</Text>
              <Pressable style={styles.btn} onPress={load}><Text style={styles.btnText}>Retry</Text></Pressable>
            </View>
          }
        />
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: { padding: 16, borderBottomWidth: 1, borderBottomColor: theme.colours.border },
  title: { color: theme.colours.text, fontSize: 22, fontWeight: '700' },
  subtitle: { color: theme.colours.textMuted, marginTop: 4, fontSize: 13 },
  list: { padding: 12, paddingBottom: 30 },
  card: { backgroundColor: theme.colours.surface, borderRadius: theme.radius.md, padding: 14, marginBottom: 10, borderWidth: 1, borderColor: theme.colours.border },
  cardSelected: { borderColor: theme.colours.primary },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  avatar: { width: 44, height: 44, borderRadius: 22, backgroundColor: theme.colours.surfaceAlt },
  avatarFallback: { width: 44, height: 44, borderRadius: 22, backgroundColor: theme.colours.primaryMuted, alignItems: 'center', justifyContent: 'center' },
  avatarFallbackText: { color: theme.colours.text, fontSize: 13, fontWeight: '700' },
  name: { color: theme.colours.text, fontSize: 15, fontWeight: '600' },
  meta: { color: theme.colours.textMuted, fontSize: 12, marginTop: 4 },
  selectText: { color: theme.colours.primary, fontSize: 13, marginLeft: 10 },
  actions: { marginTop: 12, borderTopWidth: 1, borderTopColor: theme.colours.border, paddingTop: 10 },
  sectionLabel: { color: theme.colours.textMuted, fontSize: 12, marginBottom: 8, marginTop: 4 },
  actionRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', marginBottom: 8 },
  btn: { backgroundColor: theme.colours.primaryMuted, paddingHorizontal: 12, paddingVertical: 8, borderRadius: theme.radius.sm },
  btnAlt: { backgroundColor: theme.colours.surfaceAlt },
  btnDanger: { backgroundColor: 'transparent', borderWidth: 1, borderColor: theme.colours.danger },
  btnText: { color: theme.colours.text, fontSize: 12 },
  btnDangerText: { color: theme.colours.danger, fontSize: 12 },
  note: { color: theme.colours.textMuted, fontSize: 11, marginTop: 6 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  muted: { color: theme.colours.textMuted, marginTop: 10 },
  error: { color: theme.colours.danger, paddingHorizontal: 16, paddingVertical: 8, fontSize: 12 },
});
