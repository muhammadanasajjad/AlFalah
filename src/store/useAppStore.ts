import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ArabicScript, DownloadManifest, ViewMode } from '../types';

interface AppState {
  viewMode: ViewMode;
  currentPage: number;
  currentSurah: number;
  selectedAyahKey: string | null;
  selectedReciterId: number | null;
  selectedTranslationId: number;
  arabicScript: ArabicScript;
  fontSizeArabic: number;
  fontSizeTranslation: number;
  autoScroll: boolean;
  keepAwake: boolean;
  repeat: 'off' | 'ayah' | 'surah';
  downloadManifest: DownloadManifest;
  hasCompletedSetup: boolean;

  setViewMode: (v: ViewMode) => void;
  setCurrentPage: (p: number) => void;
  setCurrentSurah: (s: number) => void;
  setSelectedAyahKey: (k: string | null) => void;
  setSelectedReciterId: (id: number | null) => void;
  setSelectedTranslationId: (id: number) => void;
  setArabicScript: (script: ArabicScript) => void;
  setFontSizeArabic: (n: number) => void;
  setFontSizeTranslation: (n: number) => void;
  setAutoScroll: (v: boolean) => void;
  setKeepAwake: (v: boolean) => void;
  setRepeat: (v: 'off' | 'ayah' | 'surah') => void;
  setDownloadItem: (key: string, value: DownloadManifest['items'][string]) => void;
  removeDownloadItem: (key: string) => void;
  setHasCompletedSetup: (v: boolean) => void;
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      viewMode: 'page',
      currentPage: 1,
      currentSurah: 1,
      selectedAyahKey: null,
      selectedReciterId: null,
      selectedTranslationId: 85,
      arabicScript: 'madani',
      fontSizeArabic: 28,
      fontSizeTranslation: 16,
      autoScroll: true,
      keepAwake: true,
      repeat: 'off',
      downloadManifest: { items: {} },
      hasCompletedSetup: false,

      setViewMode: (viewMode) => set({ viewMode }),
      setCurrentPage: (currentPage) => set({ currentPage }),
      setCurrentSurah: (currentSurah) => set({ currentSurah }),
      setSelectedAyahKey: (selectedAyahKey) => set({ selectedAyahKey }),
      setSelectedReciterId: (selectedReciterId) => set({ selectedReciterId }),
      setSelectedTranslationId: (selectedTranslationId) => set({ selectedTranslationId }),
      setArabicScript: (arabicScript) => set({ arabicScript }),
      setFontSizeArabic: (fontSizeArabic) => set({ fontSizeArabic }),
      setFontSizeTranslation: (fontSizeTranslation) => set({ fontSizeTranslation }),
      setAutoScroll: (autoScroll) => set({ autoScroll }),
      setKeepAwake: (keepAwake) => set({ keepAwake }),
      setRepeat: (repeat) => set({ repeat }),
      setDownloadItem: (key, value) =>
        set((s) => ({ downloadManifest: { items: { ...s.downloadManifest.items, [key]: value } } })),
      removeDownloadItem: (key) =>
        set((s) => {
          const next = { ...s.downloadManifest.items };
          delete next[key];
          return { downloadManifest: { items: next } };
        }),
      setHasCompletedSetup: (hasCompletedSetup) => set({ hasCompletedSetup }),
    }),
    {
      name: 'al-falah-store',
      version: 2,
      storage: createJSONStorage(() => AsyncStorage),
      migrate: (persistedState) => {
        const state = (persistedState || {}) as Partial<AppState>;
        return {
          ...state,
          selectedTranslationId:
            state.selectedTranslationId === 131 ? 85 : state.selectedTranslationId ?? 85,
          arabicScript: state.arabicScript ?? 'madani',
          hasCompletedSetup:
            state.hasCompletedSetup ?? Boolean(state.selectedReciterId),
        } as AppState;
      },
      partialize: (s) => ({
        viewMode: s.viewMode,
        currentPage: s.currentPage,
        currentSurah: s.currentSurah,
        selectedReciterId: s.selectedReciterId,
        selectedTranslationId: s.selectedTranslationId,
        arabicScript: s.arabicScript,
        fontSizeArabic: s.fontSizeArabic,
        fontSizeTranslation: s.fontSizeTranslation,
        autoScroll: s.autoScroll,
        keepAwake: s.keepAwake,
        repeat: s.repeat,
        downloadManifest: s.downloadManifest,
        hasCompletedSetup: s.hasCompletedSetup,
      }),
    }
  )
);
