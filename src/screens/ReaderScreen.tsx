import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
} from 'react-native';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { AyahRow } from '../components/AyahRow';
import { PlayerBar } from '../components/PlayerBar';
import { IndoPakMushafPage } from '../components/IndoPakMushafPage';
import { QcfMushafPage } from '../components/QcfMushafPage';
import { Screen } from '../components/Screen';
import { fetchBismillahText, fetchChapters, fetchVersesByChapter } from '../api/quranFoundation';
import { fetchReciters } from '../api/qul';
import { cacheKeys, getCached, setCached } from '../services/cache';
import { audioPlayer } from '../services/audioPlayer';
import { isAudioSupported, WEB_AUDIO_MESSAGE } from '../services/downloadService';
import { preloadQcfPageFonts } from '../services/qcfFonts';
import { useAppStore } from '../store/useAppStore';
import { theme } from '../theme';
import { Ayah, Reciter, Surah } from '../types';
import { ayahKeyToParts, TOTAL_INDOPAK_15_LINE_PAGES, TOTAL_PAGES } from '../utils/quran';

export function ReaderScreen() {
  const store = useAppStore();
  const { width, height } = useWindowDimensions();
  const lineFontSize = store.arabicScript === 'indopak'
    ? Math.min(store.fontSizeArabic, Math.max(12, (width - 8) / 27))
    : Math.max(12, Math.min((width - 8) / 18, store.fontSizeArabic * 1.6));
  const pageHeight = Math.max(
    height - 150,
    lineFontSize * (store.arabicScript === 'indopak' ? 2.2 : 2.15) * 15 + 24
  );
  const maxPage = store.arabicScript === 'indopak'
    ? TOTAL_INDOPAK_15_LINE_PAGES
    : TOTAL_PAGES;
  const setCurrentPage = store.setCurrentPage;
  useKeepAwake(store.keepAwake ? 'al-falah-reader' : undefined);

  const [chapters, setChapters] = useState<Surah[]>([]);
  const [reciters, setReciters] = useState<Reciter[]>([]);
  const [ayahs, setAyahs] = useState<Ayah[]>([]);
  const [bismillahText, setBismillahText] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, setPlayerTick] = useState(0);
  const [menuAyah, setMenuAyah] = useState<{ ayah: Ayah; source: Ayah[] } | null>(null);

  const listRef = useRef<FlatList<Ayah>>(null);
  const pagerRef = useRef<FlatList<number>>(null);
  const suppressPageUpdateRef = useRef(false);
  const suppressPageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const initializedPageKeyRef = useRef<string | null>(null);
  const pages = useMemo(
    () => Array.from({ length: maxPage }, (_, index) => index + 1),
    [maxPage]
  );

  const beginProgrammaticPageScroll = useCallback(() => {
    suppressPageUpdateRef.current = true;
    if (suppressPageTimerRef.current) clearTimeout(suppressPageTimerRef.current);
    suppressPageTimerRef.current = setTimeout(() => {
      suppressPageUpdateRef.current = false;
      suppressPageTimerRef.current = null;
    }, 500);
  }, []);

  const goToPage = useCallback((page: number) => {
    const next = Math.max(1, Math.min(maxPage, page));
    beginProgrammaticPageScroll();
    setCurrentPage(next);
    pagerRef.current?.scrollToIndex({
      index: next - 1,
      animated: true,
      viewPosition: 0,
    });
  }, [beginProgrammaticPageScroll, maxPage, setCurrentPage]);

  const handlePageScrollEnd = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (suppressPageUpdateRef.current) return;
    const offset = Math.max(0, event.nativeEvent.contentOffset.y);
    const next = Math.max(1, Math.min(maxPage, Math.round(offset / pageHeight) + 1));
    const state = useAppStore.getState();
    if (state.currentPage !== next) state.setCurrentPage(next);
  }, [maxPage, pageHeight]);

  const openAyahMenu = useCallback((ayah: Ayah, source: Ayah[] = ayahs) => {
    store.setSelectedAyahKey(ayah.verse_key);
    setMenuAyah({ ayah, source });
  }, [store, ayahs]);

  const closeAyahMenu = useCallback(() => setMenuAyah(null), []);

  useEffect(() => () => {
    if (suppressPageTimerRef.current) clearTimeout(suppressPageTimerRef.current);
  }, []);

  useEffect(() => {
    const unsub = audioPlayer.subscribe(() => setPlayerTick((t) => t + 1));
    return () => { unsub(); };
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const cached = await getCached<Surah[]>(cacheKeys.chapters());
        if (cached?.length) setChapters(cached);
        const fresh = await fetchChapters();
        if (fresh.length) {
          setChapters(fresh);
          setCached(cacheKeys.chapters(), fresh);
        }
      } catch {
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const list = await fetchReciters();
        setReciters(list);
        if (!store.selectedReciterId && list.length) {
          store.setSelectedReciterId(list[0].id);
        }
      } catch {
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const key = cacheKeys.bismillah(store.arabicScript);
      const cached = await getCached<string>(key);
      if (mounted && cached) setBismillahText(cached);
      try {
        const fresh = await fetchBismillahText(store.arabicScript);
        if (mounted && fresh) {
          setBismillahText(fresh);
          setCached(key, fresh);
        }
      } catch {
      }
    })();
    return () => { mounted = false; };
  }, [store.arabicScript]);

  const loadAyahs = useCallback(async () => {
    if (store.viewMode !== 'translation') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const key = cacheKeys.chapter(store.currentSurah, store.selectedTranslationId, store.arabicScript);
      const cached = await getCached<Ayah[]>(key);
      if (cached?.length) setAyahs(cached);
      const fresh = await fetchVersesByChapter(
        store.currentSurah,
        store.selectedTranslationId,
        store.arabicScript
      );
      if (fresh.length) {
        setAyahs(fresh);
        setCached(key, fresh);
      } else if (!cached?.length) {
        setAyahs([]);
      }
    } catch (e: any) {
      if (!ayahs.length) setError(e?.message || 'Failed to load Quran data.');
    } finally {
      setLoading(false);
    }
  }, [
    store.viewMode,
    store.currentSurah,
    store.selectedTranslationId,
    store.arabicScript,
    ayahs.length,
  ]);

  useEffect(() => {
    void Promise.resolve().then(loadAyahs);
  }, [loadAyahs]);

  useEffect(() => {
    if (store.viewMode !== 'page') {
      initializedPageKeyRef.current = null;
      return;
    }
    const clamped = Math.max(1, Math.min(store.currentPage, maxPage));
    if (clamped !== store.currentPage) {
      setCurrentPage(clamped);
      return;
    }
    if (store.arabicScript === 'madani') preloadQcfPageFonts(clamped);
    const key = `${store.arabicScript}:${maxPage}`;
    if (initializedPageKeyRef.current === key) return;
    initializedPageKeyRef.current = key;
    beginProgrammaticPageScroll();
    pagerRef.current?.scrollToIndex({
      index: clamped - 1,
      animated: false,
      viewPosition: 0,
    });
  }, [
    store.viewMode,
    store.arabicScript,
    store.currentPage,
    maxPage,
    setCurrentPage,
    beginProgrammaticPageScroll,
  ]);

  const pState = audioPlayer.getState();
  const activeAyahKey = useMemo(() => {
    if (!pState.isLoaded) return null;
    return audioPlayer.getCurrentAyahKeyByPosition(pState.positionMillis) || pState.currentAyahKey;
  }, [pState.isLoaded, pState.positionMillis, pState.currentAyahKey]);

  useEffect(() => {
    if (!store.autoScroll || store.viewMode !== 'translation' || !activeAyahKey) return;
    const index = ayahs.findIndex((a) => a.verse_key === activeAyahKey);
    if (index < 0) return;
    listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.3 });
  }, [activeAyahKey, store.autoScroll, store.viewMode, ayahs]);

  useEffect(() => {
    if (store.viewMode !== 'translation' || !store.selectedAyahKey) return;
    const index = ayahs.findIndex((a) => a.verse_key === store.selectedAyahKey);
    if (index < 0) return;
    listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.2 });
  }, [store.viewMode, store.selectedAyahKey, ayahs]);

  const onPlayAyah = async (ayah: Ayah, source: Ayah[] = ayahs) => {
    if (!isAudioSupported) {
      setError(WEB_AUDIO_MESSAGE);
      return;
    }
    const reciterId = store.selectedReciterId || reciters[0]?.id;
    if (!reciterId) {
      setError('Select a reciter first (Reciters tab).');
      return;
    }
    setError(null);
    try {
      await audioPlayer.playAyah(reciterId, ayah, source, store.repeat);
      store.setSelectedAyahKey(ayah.verse_key);
    } catch (e: any) {
      if (e?.message === 'AUDIO_UNAVAILABLE' || e?.message === 'NOT_DOWNLOADED') {
        setError('Audio is unavailable for this reciter/surah. Try another reciter or download it in the Reciters tab.');
      } else {
        setError(e?.message || 'Playback failed.');
      }
    }
  };

  const handleMenuPlay = async () => {
    const target = menuAyah;
    if (!target) return;
    closeAyahMenu();
    await onPlayAyah(target.ayah, target.source);
  };

  const handleMenuViewTranslation = () => {
    const target = menuAyah;
    if (!target) return;
    const { surah } = ayahKeyToParts(target.ayah.verse_key);
    store.setCurrentSurah(surah);
    store.setSelectedAyahKey(target.ayah.verse_key);
    store.setViewMode('translation');
    closeAyahMenu();
  };

  const currentSurahName = chapters.find((c) => c.id === store.currentSurah)?.name_simple || `Surah ${store.currentSurah}`;
  const pageLabel = `Page ${store.currentPage} / ${maxPage}`;

  const header = (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Al Falah</Text>
        <View style={styles.modeToggle}>
          <Pressable
            onPress={() => store.setViewMode('page')}
            style={[styles.modeBtn, store.viewMode === 'page' && styles.modeBtnActive]}
          >
            <Text style={[styles.modeText, store.viewMode === 'page' && styles.modeTextActive]}>Page</Text>
          </Pressable>
          <Pressable
            onPress={() => store.setViewMode('translation')}
            style={[styles.modeBtn, store.viewMode === 'translation' && styles.modeBtnActive]}
          >
            <Text style={[styles.modeText, store.viewMode === 'translation' && styles.modeTextActive]}>Translation</Text>
          </Pressable>
        </View>
      </View>

      <View style={styles.selectorRow}>
        {store.viewMode === 'page' ? (
          <>
            <Pressable
              style={styles.navBtn}
              onPress={() => goToPage(store.currentPage - 1)}
            >
              <Text style={styles.navBtnText}>Prev</Text>
            </Pressable>
            <Text style={styles.selectorLabel}>{pageLabel}</Text>
            <Pressable
              style={styles.navBtn}
              onPress={() => goToPage(store.currentPage + 1)}
            >
              <Text style={styles.navBtnText}>Next</Text>
            </Pressable>
          </>
        ) : (
          <>
            <Pressable
              style={styles.navBtn}
              onPress={() => store.setCurrentSurah(Math.max(1, store.currentSurah - 1))}
            >
              <Text style={styles.navBtnText}>Prev</Text>
            </Pressable>
            <Text style={styles.selectorLabel}>{currentSurahName}</Text>
            <Pressable
              style={styles.navBtn}
              onPress={() => store.setCurrentSurah(Math.min(114, store.currentSurah + 1))}
            >
              <Text style={styles.navBtnText}>Next</Text>
            </Pressable>
          </>
        )}
      </View>

      <View style={styles.selectorRow}>
        <Text style={styles.metaLabel} numberOfLines={1}>
          Reciter: {reciters.find((r) => r.id === store.selectedReciterId)?.name || 'Select in Reciters tab'}
        </Text>
      </View>
    </View>
  );

  const renderAyah = ({ item }: { item: Ayah }) => (
    <AyahRow
      ayah={item}
      selected={store.selectedAyahKey === item.verse_key}
      active={activeAyahKey === item.verse_key}
      showTranslation={store.viewMode === 'translation'}
      script={store.arabicScript}
      fontSizeArabic={store.fontSizeArabic}
      fontSizeTranslation={store.fontSizeTranslation}
      onPress={() => store.setSelectedAyahKey(item.verse_key)}
      onLongPress={() => openAyahMenu(item, ayahs)}
    />
  );

  const renderPage = ({ item }: { item: number }) => {
    const pageProps = {
      pageNumber: item,
      chapters,
      bismillahText,
      selectedAyahKey: store.selectedAyahKey,
      activeAyahKey,
      fontSize: store.fontSizeArabic,
      width: Math.max(200, width - 8),
      onSelectAyah: (key: string) => store.setSelectedAyahKey(key),
      onLongPressAyah: (ayah: Ayah, source: Ayah[]) => openAyahMenu(ayah, source),
    };

    return (
      <View style={[styles.pageItem, { width, height: pageHeight }]}>
        {store.arabicScript === 'indopak' ? (
          <IndoPakMushafPage {...pageProps} />
        ) : (
          <QcfMushafPage {...pageProps} />
        )}
      </View>
    );
  };

  const getItemLayout = useCallback(
    (_: unknown, index: number) => ({ length: pageHeight, offset: pageHeight * index, index }),
    [pageHeight]
  );

  return (
    <Screen>
      {header}
      {error ? <Text style={styles.error}>{error}</Text> : null}
      {store.viewMode === 'translation' ? (
        loading && ayahs.length === 0 ? (
          <View style={styles.center}>
            <ActivityIndicator color={theme.colours.primary} />
            <Text style={styles.muted}>Loading Quran...</Text>
          </View>
        ) : ayahs.length === 0 ? (
          <View style={styles.center}>
            <Text style={styles.muted}>No ayahs loaded.</Text>
            <Text style={styles.mutedSmall}>Check connection or QF API credentials.</Text>
            <Pressable style={styles.retryBtn} onPress={loadAyahs}><Text style={styles.retryText}>Retry</Text></Pressable>
          </View>
        ) : (
          <FlatList
            key="translation"
            ref={listRef}
            data={ayahs}
            keyExtractor={(item) => String(item.id || item.verse_key)}
            renderItem={renderAyah}
            contentContainerStyle={styles.listContent}
            onScrollToIndexFailed={() => {}}
          />
        )
      ) : (
        <FlatList
          key="page"
          ref={pagerRef}
          data={pages}
          style={styles.pager}
          contentContainerStyle={styles.pagerContent}
          initialScrollIndex={Math.min(store.currentPage, maxPage) - 1}
          getItemLayout={getItemLayout}
          keyExtractor={(item) => `page-${item}`}
          renderItem={renderPage}
          onMomentumScrollEnd={handlePageScrollEnd}
          onScrollEndDrag={handlePageScrollEnd}
          initialNumToRender={2}
          maxToRenderPerBatch={2}
          windowSize={2}
          onScrollToIndexFailed={() => {}}
        />
      )}

      <PlayerBar
        visible={pState.isLoaded}
        title={activeAyahKey ? `Ayah ${activeAyahKey}` : 'Player'}
        subtitle={pState.isStreaming ? 'Streaming audio' : (reciters.find((r) => r.id === pState.reciterId)?.name || 'Downloaded audio')}
        isPlaying={pState.isPlaying}
        positionMillis={pState.positionMillis}
        durationMillis={pState.durationMillis}
        onToggle={() => audioPlayer.toggle()}
        onPrev={() => audioPlayer.prev()}
        onNext={() => audioPlayer.next()}
        onSeek={(ms) => audioPlayer.seekToMillis(ms)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: theme.colours.border,
    backgroundColor: theme.colours.background,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { color: theme.colours.text, fontSize: 22, fontWeight: '700' },
  modeToggle: { flexDirection: 'row', backgroundColor: theme.colours.surface, borderRadius: theme.radius.md, padding: 2 },
  modeBtn: { paddingHorizontal: 10, paddingVertical: 6, borderRadius: theme.radius.sm },
  modeBtnActive: { backgroundColor: theme.colours.primaryMuted },
  modeText: { color: theme.colours.textMuted, fontSize: 13 },
  modeTextActive: { color: theme.colours.text, fontWeight: '600' },
  selectorRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 },
  selectorLabel: { color: theme.colours.text, fontSize: 14, fontWeight: '500' },
  navBtn: { paddingHorizontal: 10, paddingVertical: 6, backgroundColor: theme.colours.surface, borderRadius: theme.radius.sm },
  navBtnText: { color: theme.colours.primary, fontSize: 13 },
  metaLabel: { color: theme.colours.textMuted, fontSize: 12, flex: 1 },
  pager: { flex: 1 },
  pagerContent: { alignItems: 'stretch' },
  pageItem: {
    paddingHorizontal: 4,
    paddingVertical: 8,
    justifyContent: 'flex-start',
    alignItems: 'center',
  },
  listContent: { paddingBottom: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  muted: { color: theme.colours.textMuted, marginTop: 10, textAlign: 'center' },
  mutedSmall: { color: theme.colours.textMuted, marginTop: 6, fontSize: 12, textAlign: 'center' },
  error: { color: theme.colours.danger, paddingHorizontal: 16, paddingVertical: 8, fontSize: 12 },
  retryBtn: { marginTop: 12, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: theme.colours.primaryMuted, borderRadius: theme.radius.sm },
  retryText: { color: theme.colours.text },
});
