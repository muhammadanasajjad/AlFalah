import React, {
  useCallback,
  useEffect,
  useState,
  useSyncExternalStore,
} from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons'; // eslint-disable-line import/no-unresolved
import { SafeAreaView } from 'react-native-safe-area-context';
import { fetchReciters } from '../api/qul';
import {
  downloadQuranForOffline,
  isQuranDownloaded,
} from '../services/offlineQuran';
import { getReciterImageSource } from '../services/reciterImages';
import { useAppStore } from '../store/useAppStore';
import { theme } from '../theme';
import { Reciter } from '../types';
import { ReciterAvatar } from './ReciterAvatar';

type DownloadState = 'idle' | 'downloading' | 'done' | 'error';

export function FirstLaunchSetup() {
  const hasCompletedSetup = useAppStore((s) => s.hasCompletedSetup);
  const selectedReciterId = useAppStore((s) => s.selectedReciterId);
  const translationId = useAppStore((s) => s.selectedTranslationId);
  const script = useAppStore((s) => s.arabicScript);

  const hydrated = useSyncExternalStore(
    useAppStore.persist.onFinishHydration,
    useAppStore.persist.hasHydrated,
    () => false
  );
  const [reciters, setReciters] = useState<Reciter[]>([]);
  const [loadingReciters, setLoadingReciters] = useState(true);
  const [downloadState, setDownloadState] = useState<DownloadState>('idle');
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);

  const visible = hydrated && !hasCompletedSetup;

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;

    fetchReciters()
      .then((list) => {
        if (!cancelled) setReciters(list);
      })
      .catch(() => {
        if (!cancelled) setReciters([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingReciters(false);
      });

    void isQuranDownloaded(translationId, script).then((downloaded) => {
      if (!cancelled && downloaded) {
        setDownloadState('done');
        setProgress(1);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [visible, translationId, script]);

  const handleDownload = useCallback(async () => {
    setError(null);
    setDownloadState('downloading');
    setProgress(0);
    try {
      await downloadQuranForOffline({
        translationId,
        script,
        onProgress: setProgress,
      });
      setDownloadState('done');
      setProgress(1);
    } catch (e: any) {
      setError(e?.message || 'Could not download the Quran.');
      setDownloadState('error');
    }
  }, [translationId, script]);

  const complete = useCallback(() => {
    useAppStore.getState().setHasCompletedSetup(true);
  }, []);

  const canContinue = Boolean(
    selectedReciterId && reciters.some((r) => r.id === selectedReciterId)
  );

  const selectReciter = (reciter: Reciter) => {
    useAppStore.getState().setSelectedReciterId(reciter.id);
  };

  if (!visible) return null;

  return (
    <Modal visible animationType="fade" onRequestClose={complete}>
      <SafeAreaView style={styles.root} edges={['top', 'bottom', 'left', 'right']}>
        <ScrollView contentContainerStyle={styles.content}>
          <View style={styles.hero}>
            <View style={styles.heroIcon}>
              <Ionicons name="book" size={30} color={theme.colours.primary} />
            </View>
            <Text style={styles.heroTitle}>Welcome to Al Falah</Text>
            <Text style={styles.heroText}>
              Set up your Quran once so it is ready offline, then choose the
              recitation you want to use.
            </Text>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.stepCircle}>
                <Text style={styles.stepText}>1</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Download the Quran</Text>
                <Text style={styles.cardText}>
                  Stores all 114 surahs and your selected translation on this
                  device.
                </Text>
              </View>
            </View>

            {downloadState === 'downloading' ? (
              <>
                <View style={styles.progressTrack}>
                  <View
                    style={[
                      styles.progressFill,
                      { width: `${Math.round(progress * 100)}%` },
                    ]}
                  />
                </View>
                <Text style={styles.progressText}>
                  Downloading {Math.round(progress * 100)}%
                </Text>
              </>
            ) : null}

            <Pressable
              style={[
                styles.button,
                downloadState === 'downloading' && styles.buttonDisabled,
                downloadState === 'done' && styles.buttonDone,
              ]}
              disabled={downloadState === 'downloading' || downloadState === 'done'}
              onPress={() => { void handleDownload(); }}
            >
              {downloadState === 'downloading' ? (
                <ActivityIndicator color={theme.colours.text} />
              ) : (
                <Text style={styles.buttonText}>
                  {downloadState === 'done'
                    ? 'Quran downloaded ✓'
                    : downloadState === 'error'
                    ? 'Retry download'
                    : 'Download Quran'}
                </Text>
              )}
            </Pressable>
          </View>

          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={styles.stepCircle}>
                <Text style={styles.stepText}>2</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardTitle}>Choose a reciter</Text>
                <Text style={styles.cardText}>
                  You can change this any time from the Reciters tab.
                </Text>
              </View>
            </View>

            {loadingReciters ? (
              <View style={styles.listState}>
                <ActivityIndicator color={theme.colours.primary} />
                <Text style={styles.listStateText}>Loading reciters...</Text>
              </View>
            ) : reciters.length === 0 ? (
              <View style={styles.listState}>
                <Text style={styles.listStateText}>
                  Reciters are unavailable right now. You can choose one later.
                </Text>
              </View>
            ) : (
              <View style={styles.reciterList}>
                {reciters.map((item) => {
                  const selected = selectedReciterId === item.id;
                  return (
                    <Pressable
                      key={item.id}
                      style={[styles.reciterRow, selected && styles.reciterRowSelected]}
                      onPress={() => selectReciter(item)}
                    >
                      <ReciterAvatar
                        name={item.displayName ?? item.name}
                        source={getReciterImageSource(item.id, item.name)}
                        size={36}
                      />
                      <View style={styles.reciterCopy}>
                        <Text style={styles.reciterName} numberOfLines={1}>
                          {item.displayName ?? item.name}
                        </Text>
                        <Text style={styles.reciterMeta} numberOfLines={1}>
                          {item.style || 'Recitation'}
                        </Text>
                      </View>
                      {selected ? (
                        <Ionicons
                          name="checkmark-circle"
                          size={20}
                          color={theme.colours.primary}
                        />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            )}
          </View>

          <Pressable
            style={[styles.button, styles.primaryButton, !canContinue && styles.buttonDisabled]}
            disabled={!canContinue}
            onPress={complete}
          >
            <Text style={styles.buttonText}>Continue to Al Falah</Text>
          </Pressable>
          <Pressable style={styles.skipButton} onPress={complete}>
            <Text style={styles.skipText}>Skip for now</Text>
          </Pressable>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: theme.colours.background,
  },
  content: {
    padding: 16,
    paddingBottom: 28,
  },
  hero: {
    alignItems: 'center',
    paddingVertical: 12,
    marginBottom: 8,
  },
  heroIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: theme.colours.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  heroTitle: {
    color: theme.colours.text,
    fontSize: 24,
    fontWeight: '700',
    textAlign: 'center',
  },
  heroText: {
    color: theme.colours.textMuted,
    fontSize: 14,
    textAlign: 'center',
    marginTop: 6,
  },
  card: {
    backgroundColor: theme.colours.surface,
    borderColor: theme.colours.border,
    borderWidth: 1,
    borderRadius: theme.radius.md,
    padding: 14,
    marginBottom: 12,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    marginBottom: 12,
  },
  stepCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: theme.colours.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepText: {
    color: theme.colours.text,
    fontSize: 14,
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
    lineHeight: 28,
  },
  cardTitle: {
    color: theme.colours.text,
    fontSize: 16,
    fontWeight: '700',
  },
  cardText: {
    color: theme.colours.textMuted,
    fontSize: 12,
    marginTop: 3,
  },
  progressTrack: {
    height: 8,
    borderRadius: 4,
    backgroundColor: theme.colours.surfaceAlt,
    overflow: 'hidden',
    marginBottom: 6,
  },
  progressFill: {
    height: '100%',
    backgroundColor: theme.colours.primary,
  },
  progressText: {
    color: theme.colours.textMuted,
    fontSize: 12,
    marginBottom: 10,
  },
  button: {
    minHeight: 44,
    borderRadius: theme.radius.sm,
    backgroundColor: theme.colours.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  buttonText: {
    color: theme.colours.text,
    fontSize: 14,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.45,
  },
  buttonDone: {
    backgroundColor: theme.colours.primaryMuted,
  },
  primaryButton: {
    backgroundColor: theme.colours.primary,
    marginTop: 4,
  },
  reciterList: {
    gap: 4,
  },
  reciterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: theme.radius.sm,
    borderWidth: 1,
    borderColor: 'transparent',
  },
  reciterRowSelected: {
    borderColor: theme.colours.primary,
    backgroundColor: theme.colours.surfaceAlt,
  },
  reciterCopy: {
    flex: 1,
  },
  reciterName: {
    color: theme.colours.text,
    fontSize: 14,
    fontWeight: '600',
  },
  reciterMeta: {
    color: theme.colours.textMuted,
    fontSize: 11,
    marginTop: 2,
  },
  listState: {
    minHeight: 72,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  listStateText: {
    color: theme.colours.textMuted,
    fontSize: 12,
    textAlign: 'center',
  },
  skipButton: {
    paddingVertical: 14,
    alignItems: 'center',
  },
  skipText: {
    color: theme.colours.textMuted,
    fontSize: 13,
  },
  error: {
    color: theme.colours.danger,
    backgroundColor: theme.colours.surface,
    borderColor: theme.colours.danger,
    borderWidth: 1,
    borderRadius: theme.radius.sm,
    padding: 10,
    marginBottom: 12,
    fontSize: 12,
  },
});
