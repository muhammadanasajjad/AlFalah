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
import { Ionicons } from '@expo/vector-icons';
import type { NativeScrollEvent, NativeSyntheticEvent } from 'react-native';
import { useKeepAwake } from 'expo-keep-awake';
import { AyahRow } from '../components/AyahRow';
import { PlayerBar } from '../components/PlayerBar';
import { IndoPakMushafPage } from '../components/IndoPakMushafPage';
import { QcfMushafPage } from '../components/QcfMushafPage';
import { Screen } from '../components/Screen';
import { fetchBismillahText, fetchChapters, fetchVersePageNumber, fetchVersesByChapter } from '../api/quranFoundation';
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
  const pageWidth = Math.max(200, width - 8);
  const contentFontSize = store.arabicScript === 'indopak'
    ? Math.min(store.fontSizeArabic, Math.max(12, (pageWidth - 8) / 27))
    : Math.max(12, Math.min((pageWidth - 8) / 18, store.fontSizeArabic * 1.6));
  const contentLineHeight = contentFontSize * (store.arabicScript === 'indopak' ? 2.2 : 2.15);
  const chrome = 56; // wrapper + page padding/borders
  const shortPageHeight = Math.max(420, height - 170, contentLineHeight * 8 + chrome);
  const tallPageHeight = Math.max(420, height - 170, contentLineHeight * 15 + chrome);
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


  const getPageHeight = useCallback((page: number) => (page <= 2 ? shortPageHeight : tallPageHeight), [shortPageHeight, tallPageHeight]);
  const getPageOffset = useCallback((page: number) => {
    const clamped = Math.max(1, Math.min(maxPage, page));
    const firstTwo = Math.min(clamped - 1, 2);
    const rest = Math.max(0, clamped - 1 - 2);
    return firstTwo * shortPageHeight + rest * tallPageHeight;
  }, [maxPage, shortPageHeight, tallPageHeight]);

  const handlePageScrollEnd = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (suppressPageUpdateRef.current) return;
    const offset = Math.max(0, event.nativeEvent.contentOffset.y);
    let next = 1;
    if (offset < shortPageHeight * 2) {
      next = Math.floor((offset + shortPageHeight * 0.5) / shortPageHeight) + 1;
    } else {
      next = 3 + Math.floor(((offset - shortPageHeight * 2) + tallPageHeight * 0.5) / tallPageHeight);
    }
    next = Math.max(1, Math.min(maxPage, next));
    const state = useAppStore.getState();
    if (state.currentPage !== next) state.setCurrentPage(next);
  }, [maxPage, shortPageHeight, tallPageHeight]);

  const openAyahMenu = useCallback((ayah: Ayah, source: Ayah[]) => {
    setMenuAyah({ ayah, source });
  }, []);

  const closeAyahMenu = useCallback(() => {
    setMenuAyah(null);
  }, []);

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

  const loadSurahAyahs = useCallback(async (surah: number) => {
    const key = cacheKeys.chapter(surah, store.selectedTranslationId, store.arabicScript);
    const cached = await getCached<Ayah[]>(key);
    if (cached?.length) return cached;
    const fresh = await fetchVersesByChapter(surah, store.selectedTranslationId, store.arabicScript);
    if (fresh.length) await setCached(key, fresh);
    return fresh;
  }, [store.selectedTranslationId, store.arabicScript]);

  const appendSurah = useCallback(async (surah: number) => {
    if (surah < 1 || surah > 114) return [] as Ayah[];
    const fresh = await loadSurahAyahs(surah);
    if (!fresh.length) return [] as Ayah[];
    setAyahs((prev) => {
      const seen = new Set(prev.map((a) => a.verse_key));
      const merged = [...prev, ...fresh.filter((a) => !seen.has(a.verse_key))];
      merged.sort((a, b) => {
        const pa = ayahKeyToParts(a.verse_key);
        const pb = ayahKeyToParts(b.verse_key);
        return pa.surah !== pb.surah ? pa.surah - pb.surah : pa.ayah - pb.ayah;
      });
      return merged;
    });
    return fresh;
  }, [loadSurahAyahs]);

  const translationBaseKeyRef = useRef<string | null>(null);
  useEffect(() => {
    if (store.viewMode !== 'translation') {
      translationBaseKeyRef.current = null;
      return;
    }
    const baseKey = `${store.currentSurah}:${store.selectedTranslationId}:${store.arabicScript}`;
    if (translationBaseKeyRef.current === baseKey) return;
    translationBaseKeyRef.current = baseKey;
    let cancelled = false;
    (async () => {
      setLoading(true);
      setError(null);
      try {
        const fresh = await loadSurahAyahs(store.currentSurah);
        if (cancelled) return;
        setAyahs(fresh);
      } catch (e: any) {
        if (!cancelled) setError(e?.message || 'Failed to load Quran data.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [store.viewMode, store.currentSurah, store.selectedTranslationId, store.arabicScript, loadSurahAyahs]);

  const prependSurah = useCallback(async (surah: number) => {
    if (surah < 1 || surah > 114) return [] as Ayah[];
    const fresh = await loadSurahAyahs(surah);
    if (!fresh.length) return [] as Ayah[];
    setAyahs((prev) => {
      const seen = new Set(prev.map((a) => a.verse_key));
      const merged = [...fresh.filter((a) => !seen.has(a.verse_key)), ...prev];
      merged.sort((a, b) => {
        const pa = ayahKeyToParts(a.verse_key);
        const pb = ayahKeyToParts(b.verse_key);
        return pa.surah !== pb.surah ? pa.surah - pb.surah : pa.ayah - pb.ayah;
      });
      return merged;
    });
    return fresh;
  }, [loadSurahAyahs]);

  const loadMoreAyahs = useCallback(async () => {
    if (store.viewMode !== 'translation' || loading) return;
    const last = ayahs[ayahs.length - 1];
    const lastSurah = last ? ayahKeyToParts(last.verse_key).surah : store.currentSurah;
    if (lastSurah >= 114) return;
    const nextSurah = lastSurah + 1;
    if (ayahs.some((a) => ayahKeyToParts(a.verse_key).surah === nextSurah)) return;
    try {
      await appendSurah(nextSurah);
    } catch {
      // ignore background append failure
    }
  }, [store.viewMode, loading, ayahs, store.currentSurah, appendSurah]);

  const loadingPrevRef = useRef(false);
  const loadPrevAyahs = useCallback(async () => {
    if (store.viewMode !== 'translation' || loading || loadingPrevRef.current) return;
    const first = ayahs[0];
    const firstSurah = first ? ayahKeyToParts(first.verse_key).surah : store.currentSurah;
    if (firstSurah <= 1) return;
    const prevSurah = firstSurah - 1;
    if (ayahs.some((a) => ayahKeyToParts(a.verse_key).surah === prevSurah)) return;
    loadingPrevRef.current = true;
    try {
      await prependSurah(prevSurah);
    } catch {
      // ignore
    } finally {
      loadingPrevRef.current = false;
    }
  }, [store.viewMode, loading, ayahs, store.currentSurah, prependSurah]);

  useEffect(() => {
    if (store.viewMode !== 'page') {
      initializedPageKeyRef.current = null;
      return;
    }
    const state = useAppStore.getState();
    const clamped = Math.max(1, Math.min(state.currentPage, maxPage));
    if (clamped !== state.currentPage) {
      setCurrentPage(clamped);
      return;
    }
    if (store.arabicScript === 'madani') preloadQcfPageFonts(clamped);
    const key = `${store.arabicScript}:${maxPage}`;
    const needsInit = initializedPageKeyRef.current !== key;
    if (needsInit) initializedPageKeyRef.current = key;
    beginProgrammaticPageScroll();
    requestAnimationFrame(() => {
      pagerRef.current?.scrollToOffset({
        offset: getPageOffset(clamped),
        animated: false,
      });
    });
  }, [
    store.viewMode,
    store.arabicScript,
    maxPage,
    setCurrentPage,
    beginProgrammaticPageScroll,
    getPageOffset,
  ]);


  const pState = audioPlayer.getState();
  const rawActiveAyahKey = useMemo(() => {
    if (pState.isLoaded) {
      return audioPlayer.getCurrentAyahKeyByPosition(pState.positionMillis) ?? pState.currentAyahKey;
    }
    return pState.currentAyahKey;
  }, [pState.isLoaded, pState.positionMillis, pState.currentAyahKey]);
  const [activeAyahKey, setActiveAyahKey] = useState<string | null>(rawActiveAyahKey);
  const lastAyahRef = useRef<{ key: string | null; pos: number }>({ key: null, pos: -1 });
  const allowBackwardUntilRef = useRef(0);

  useEffect(() => {
    const raw = rawActiveAyahKey;
    const pos = pState.positionMillis;
    const last = lastAyahRef.current;
    const accept = (key: string | null) => {
      lastAyahRef.current = { key, pos };
      setActiveAyahKey(key);
    };
    if (!raw) return;
    if (!last.key) {
      accept(raw);
      return;
    }
    const parse = (k: string) => {
      const [s, a] = k.split(':').map((n) => parseInt(n, 10));
      return { s: s || 0, a: a || 0 };
    };
    const r = parse(raw);
    const l = parse(last.key);
    const isBackward = r.s < l.s || (r.s === l.s && r.a < l.a);
    const posJumpedBack = pos < last.pos - 2000;
    const manualBackAllowed = Date.now() < allowBackwardUntilRef.current;
    if (isBackward && !posJumpedBack && !manualBackAllowed) return;
    if (raw !== last.key || posJumpedBack || manualBackAllowed) accept(raw);
  }, [rawActiveAyahKey, pState.positionMillis]);
  useEffect(() => {
    if (!store.autoScroll || store.viewMode !== 'page' || !activeAyahKey) return;
    let cancelled = false;
    (async () => {
      try {
        const page = await fetchVersePageNumber(activeAyahKey, store.arabicScript);
        if (cancelled || !page) return;
        const next = Math.max(1, Math.min(maxPage, page));
        const s = useAppStore.getState();
        if (s.currentPage === next) return;
        beginProgrammaticPageScroll();
        s.setCurrentPage(next);
        pagerRef.current?.scrollToOffset({ offset: getPageOffset(next), animated: true });
      } catch {
        // ignore follow failure
      }
    })();
    return () => { cancelled = true; };
  }, [activeAyahKey, store.autoScroll, store.viewMode, store.arabicScript, maxPage, beginProgrammaticPageScroll, getPageOffset]);


  useEffect(() => {
    if (!store.autoScroll || store.viewMode !== 'translation' || !activeAyahKey) return;
    const index = ayahs.findIndex((a) => a.verse_key === activeAyahKey);
    if (index >= 0) {
      listRef.current?.scrollToIndex({ index, animated: true, viewPosition: 0.3 });
      return;
    }
    const { surah } = ayahKeyToParts(activeAyahKey);
    if (ayahs.some((a) => ayahKeyToParts(a.verse_key).surah === surah)) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- load next surah when playback crosses surah boundary
    void appendSurah(surah);
  }, [activeAyahKey, store.autoScroll, store.viewMode, ayahs, appendSurah]);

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

  const switchToPage = useCallback(async () => {
    const s = useAppStore.getState();
    const key = audioPlayer.getCurrentAyahKeyByPosition(audioPlayer.getState().positionMillis)
      || audioPlayer.getState().currentAyahKey
      || s.selectedAyahKey
      || `${s.currentSurah}:1`;
    s.setViewMode('page');
    try {
      const page = await fetchVersePageNumber(key, s.arabicScript);
      if (page) s.setCurrentPage(page);
    } catch {}
  }, []);

  const switchToTranslation = useCallback(() => {
    const s = useAppStore.getState();
    const key = audioPlayer.getCurrentAyahKeyByPosition(audioPlayer.getState().positionMillis)
      || audioPlayer.getState().currentAyahKey
      || s.selectedAyahKey
      || `${s.currentSurah}:1`;
    const { surah } = ayahKeyToParts(key);
    s.setCurrentSurah(surah);
    s.setSelectedAyahKey(key);
    s.setViewMode('translation');
  }, []);

  const header = (
    <View style={styles.header}>
      <View style={styles.headerRow}>
        <Text style={styles.title}>Al Falah</Text>
        <View style={styles.modeToggle}>
          <Pressable
            onPress={() => { void switchToPage(); }}
            style={[styles.modeBtn, store.viewMode === 'page' && styles.modeBtnActive]}
            accessibilityLabel="Page view"
          >
            <Ionicons
              name={store.viewMode === 'page' ? 'book' : 'book-outline'}
              size={18}
              color={store.viewMode === 'page' ? theme.colours.text : theme.colours.textMuted}
            />
          </Pressable>
          <Pressable
            onPress={switchToTranslation}
            style={[styles.modeBtn, store.viewMode === 'translation' && styles.modeBtnActive]}
            accessibilityLabel="Translation view"
          >
            <Ionicons
              name={store.viewMode === 'translation' ? 'document-text' : 'document-text-outline'}
              size={18}
              color={store.viewMode === 'translation' ? theme.colours.text : theme.colours.textMuted}
            />
          </Pressable>
        </View>
      </View>
    </View>
  );

  const renderAyah = ({ item }: { item: Ayah }) => (
    <AyahRow
      ayah={item}
      active={activeAyahKey === item.verse_key}
      showTranslation={store.viewMode === 'translation'}
      script={store.arabicScript}
      fontSizeArabic={store.fontSizeArabic}
      fontSizeTranslation={store.fontSizeTranslation}
      onLongPress={() => openAyahMenu(item, ayahs)}
    />
  );

  const renderPage = ({ item }: { item: number }) => {
    const pageProps = {
      pageNumber: item,
      chapters,
      bismillahText,
      selectedAyahKey: null,
      activeAyahKey,
      fontSize: store.fontSizeArabic,
      width: pageWidth,
      onLongPressAyah: (ayah: Ayah, source: Ayah[]) => openAyahMenu(ayah, source),
    };

    return (
      <View style={[styles.pageItem, { width, height: getPageHeight(item) }]}>
        {store.arabicScript === 'indopak' ? (
          <IndoPakMushafPage {...pageProps} />
        ) : (
          <QcfMushafPage {...pageProps} />
        )}
      </View>
    );
  };

  const getItemLayout = useCallback(
    (_: unknown, index: number) => {
      const page = index + 1;
      return { length: getPageHeight(page), offset: getPageOffset(page), index };
    },
    [getPageHeight, getPageOffset]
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
            <Pressable style={styles.retryBtn} onPress={() => { void appendSurah(useAppStore.getState().currentSurah); }}><Text style={styles.retryText}>Retry</Text></Pressable>
          </View>
        ) : (
          <FlatList
            key="translation"
            ref={listRef}
            data={ayahs}
            keyExtractor={(item) => String(item.id || item.verse_key)}
            renderItem={renderAyah}
            contentContainerStyle={styles.listContent}
            onEndReached={loadMoreAyahs}
            onEndReachedThreshold={0.6}
            onScroll={({ nativeEvent }) => {
              if (nativeEvent.contentOffset.y < 120) void loadPrevAyahs();
            }}
            scrollEventThrottle={16}
            maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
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
          windowSize={3}
          decelerationRate="normal"
          onScrollToIndexFailed={() => {}}
        />
      )}

      <PlayerBar
        visible={pState.isLoaded}
        title={reciters.find((r) => r.id === pState.reciterId)?.name || reciters.find((r) => r.id === store.selectedReciterId)?.name || 'Select a reciter'}
        subtitle={activeAyahKey ? `Ayah ${activeAyahKey}` : (pState.isStreaming ? 'Streaming audio' : 'Ready')}
        isPlaying={pState.isPlaying}
        onToggle={() => audioPlayer.toggle()}
        onPrev={() => { allowBackwardUntilRef.current = Date.now() + 4000; void audioPlayer.prev(); }}
        onNext={() => audioPlayer.next()}
      />

      <Modal visible={!!menuAyah} transparent animationType="fade" onRequestClose={closeAyahMenu}>
        <Pressable style={styles.menuBackdrop} onPress={closeAyahMenu}>
          <Pressable style={styles.menuCard} onPress={() => {}}>
            <Text style={styles.menuTitle}>Ayah {menuAyah?.ayah.verse_key}</Text>
            <Text style={styles.menuSubtitle}>Choose an action</Text>
            <Pressable style={styles.menuItem} onPress={() => { void handleMenuPlay(); }}>
              <Text style={styles.menuItemText}>Play</Text>
            </Pressable>
            <Pressable style={styles.menuItem} onPress={handleMenuViewTranslation}>
              <Text style={styles.menuItemText}>View translation</Text>
            </Pressable>
            <Pressable style={[styles.menuItem, styles.menuCancel]} onPress={closeAyahMenu}>
              <Text style={styles.menuCancelText}>Cancel</Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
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
  modeToggle: { flexDirection: 'row', backgroundColor: theme.colours.surface, borderRadius: theme.radius.md, padding: 2, gap: 2 },
  modeBtn: { width: 38, height: 34, borderRadius: theme.radius.sm, alignItems: 'center', justifyContent: 'center' },
  modeBtnActive: { backgroundColor: theme.colours.primaryMuted },
  metaLabel: { color: theme.colours.textMuted, fontSize: 12, marginTop: 8 },
  pager: { flex: 1 },
  pagerContent: { alignItems: 'stretch', paddingBottom: 100 },
  pageItem: {
    paddingHorizontal: 4,
    paddingVertical: 6,
    justifyContent: 'flex-start',
    alignItems: 'stretch',
  },
  listContent: { paddingBottom: 100 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  muted: { color: theme.colours.textMuted, marginTop: 10, textAlign: 'center' },
  mutedSmall: { color: theme.colours.textMuted, marginTop: 6, fontSize: 12, textAlign: 'center' },
  error: { color: theme.colours.danger, paddingHorizontal: 16, paddingVertical: 8, fontSize: 12 },
  retryBtn: { marginTop: 12, paddingHorizontal: 14, paddingVertical: 8, backgroundColor: theme.colours.primaryMuted, borderRadius: theme.radius.sm },
  retryText: { color: theme.colours.text },
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  menuCard: {
    backgroundColor: theme.colours.surface,
    borderTopLeftRadius: theme.radius.lg,
    borderTopRightRadius: theme.radius.lg,
    borderWidth: 1,
    borderColor: theme.colours.border,
    padding: 16,
    gap: 10,
  },
  menuTitle: { color: theme.colours.text, fontSize: 18, fontWeight: '700' },
  menuSubtitle: { color: theme.colours.textMuted, fontSize: 13, marginBottom: 4 },
  menuItem: {
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: theme.radius.md,
    backgroundColor: theme.colours.surfaceAlt,
  },
  menuItemText: { color: theme.colours.text, fontSize: 15, fontWeight: '500' },
  menuCancel: { backgroundColor: 'transparent', alignItems: 'center' },
  menuCancelText: { color: theme.colours.textMuted, fontSize: 14 },
});
