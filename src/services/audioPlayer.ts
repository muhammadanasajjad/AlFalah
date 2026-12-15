import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import type { AudioPlayer, AudioStatus } from 'expo-audio';
import { Ayah, AyahTimestamp } from '../types';
import { getLocalSurahUri } from './downloadService';
import { fetchSurahAudioDetails } from '../api/qul';
import { ayahKeyToParts } from '../utils/quran';

type Listener = () => void;

class AudioPlayerService {
  private player: AudioPlayer | null = null;
  private status: AudioStatus | null = null;
  private statusSubscription: { remove: () => void } | null = null;
  private finishHandled = false;
  private listeners: Set<Listener> = new Set();
  private timestamps: AyahTimestamp[] = [];
  private queue: Ayah[] = [];
  private queueIndex = 0;
  private reciterId: number | null = null;
  private surahId: number | null = null;
  private isStreaming = false;
  private repeat: 'off' | 'ayah' | 'surah' = 'off';
  private autoAdvance = true;

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    this.listeners.forEach((fn) => fn());
  }

  getState() {
    const status = this.status;
    const player = this.player;
    return {
      isLoaded: player?.isLoaded ?? status?.isLoaded ?? false,
      isPlaying: player?.playing ?? status?.playing ?? false,
      isBuffering: player?.isBuffering ?? status?.isBuffering ?? false,
      positionMillis: Math.max(0, (player?.currentTime ?? status?.currentTime ?? 0) * 1000),
      durationMillis: Math.max(0, (player?.duration ?? status?.duration ?? 0) * 1000),
      didJustFinish: status?.didJustFinish ?? false,
      currentAyahKey: this.queue[this.queueIndex]?.verse_key ?? null,
      reciterId: this.reciterId,
      surahId: this.surahId,
      isStreaming: this.isStreaming,
      rate: player?.playbackRate ?? status?.playbackRate ?? 1,
    };
  }

  getTimestamps() {
    return this.timestamps;
  }

  getCurrentAyahKeyByPosition(posMillis: number): string | null {
    if (!this.timestamps.length) return this.queue[this.queueIndex]?.verse_key ?? null;
    const match = this.timestamps.find(
      (t) => posMillis >= t.timestampFrom && posMillis < t.timestampTo
    );
    if (match?.verseKey) return match.verseKey;
    // Position may fall in a gap between timestamps; keep last known queue position only.
    const current = this.queue[this.queueIndex]?.verse_key;
    if (current) {
      const currentTs = this.timestamps.find((t) => t.verseKey === current);
      if (currentTs && posMillis >= currentTs.timestampFrom && posMillis < currentTs.timestampTo) {
        return current;
      }
    }
    return null;
  }

  async configure() {
    await setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: 'duckOthers',
    });
  }

  private async unload() {
    const player = this.player;
    if (player) {
      try {
        this.statusSubscription?.remove();
        player.remove();
      } catch {
        this.player = null;
        this.statusSubscription = null;
        this.status = null;
        return;
      }
    }
    this.player = null;
    this.statusSubscription = null;
    this.status = null;
    this.isStreaming = false;
    this.finishHandled = false;
  }

  private async waitForPlayerLoad(player: AudioPlayer, timeoutMs = 10000): Promise<boolean> {
    if (player.isLoaded) return true;
    return new Promise((resolve) => {
      let settled = false;
      let subscription: { remove: () => void } | null = null;
      const finish = (ok: boolean) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        subscription?.remove();
        resolve(ok);
      };
      const timer = setTimeout(() => finish(false), timeoutMs);
      subscription = player.addListener('playbackStatusUpdate', (status) => {
        if (status.isLoaded) finish(true);
        else if (status.error) finish(false);
      });
    });
  }

  async loadSurah(reciterId: number, surahId: number): Promise<boolean> {
    if (this.reciterId === reciterId && this.surahId === surahId && this.player) return true;

    const local = await getLocalSurahUri(reciterId, surahId);
    let audioUrl: string | null = null;
    let timestamps: AyahTimestamp[] = [];

    try {
      const details = await fetchSurahAudioDetails(reciterId, surahId);
      audioUrl = details.audioUrl;
      timestamps = details.timestamps;
    } catch {
    }

    const source = local || audioUrl;
    if (!source) return false;

    await this.unload();
    this.reciterId = reciterId;
    this.surahId = surahId;
    this.isStreaming = !local;
    this.timestamps = timestamps;

    try {
      const player = createAudioPlayer(null, { updateInterval: 250 });
      this.player = player;
      this.statusSubscription = player.addListener('playbackStatusUpdate', this.onStatus);
      player.replace(source);
      const loaded = await this.waitForPlayerLoad(player, local ? 10000 : 30000);
      if (!loaded) {
        await this.unload();
        this.reciterId = null;
        this.surahId = null;
        return false;
      }
      this.status = player.currentStatus;
      this.finishHandled = false;
      this.emit();
      return true;
    } catch {
      await this.unload();
      this.reciterId = null;
      this.surahId = null;
      return false;
    }
  }

  private onStatus = (status: AudioStatus) => {
    this.status = status;
    if (status.isLoaded && status.didJustFinish) {
      if (!this.finishHandled) {
        this.finishHandled = true;
        void this.handleFinish();
      }
      return;
    }
    if (!status.didJustFinish) this.finishHandled = false;
    this.emit();
  };

  private getTimestampKeys(): string[] {
    return this.timestamps
      .map((t) => t.verseKey)
      .filter(Boolean)
      .sort((a, b) => {
        const pa = ayahKeyToParts(a);
        const pb = ayahKeyToParts(b);
        return pa.surah !== pb.surah ? pa.surah - pb.surah : pa.ayah - pb.ayah;
      });
  }

  private syncQueueIndexByKey(verseKey: string) {
    const idx = this.queue.findIndex((a) => a.verse_key === verseKey);
    if (idx >= 0) this.queueIndex = idx;
  }

  private async playVerseKey(verseKey: string): Promise<boolean> {
    const ok = await this.seekToAyah(verseKey);
    if (!ok) return false;
    this.syncQueueIndexByKey(verseKey);
    await this.play();
    return true;
  }

  private async moveToNextSurah(): Promise<boolean> {
    if (!this.reciterId || !this.surahId) return false;
    const nextSurah = this.surahId >= 114 ? 1 : this.surahId + 1;
    const firstKey = `${nextSurah}:1`;
    const loaded = await this.loadSurah(this.reciterId, nextSurah);
    if (!loaded) return false;
    this.queue = [];
    this.queueIndex = 0;
    return this.playVerseKey(firstKey);
  }

  private async handleFinish() {
    try {
      if (this.repeat === 'ayah') {
        await this.seekToCurrentAyah();
        await this.play();
        return;
      }

      const currentKey = this.queue[this.queueIndex]?.verse_key ?? null;
      const keys = this.getTimestampKeys();
      if (currentKey && keys.length) {
        const idx = keys.indexOf(currentKey);
        const nextKey = idx >= 0 ? keys[idx + 1] : null;
        if (nextKey) {
          const ok = await this.playVerseKey(nextKey);
          if (ok) return;
        }
        const moved = await this.moveToNextSurah();
        if (moved) return;
      } else if (this.autoAdvance && this.queue.length > 0) {
        if (this.queueIndex < this.queue.length - 1) {
          this.queueIndex += 1;
          const ok = await this.playVerseKey(this.queue[this.queueIndex].verse_key);
          if (ok) return;
        }
        const moved = await this.moveToNextSurah();
        if (moved) return;
      } else {
        const moved = await this.moveToNextSurah();
        if (moved) return;
      }

      this.finishHandled = false;
      this.emit();
    } catch {
      this.finishHandled = false;
      this.emit();
    }
  }

  setQueue(ayahs: Ayah[]) {
    this.queue = ayahs;
  }

  setRepeat(mode: 'off' | 'ayah' | 'surah') {
    this.repeat = mode;
  }

  async playAyah(reciterId: number, ayah: Ayah, queue: Ayah[], repeat: 'off' | 'ayah' | 'surah') {
    await this.configure();
    const { surah } = ayahKeyToParts(ayah.verse_key);
    // "Off" means no manual repeat mode; playback should continue naturally.
    this.repeat = repeat === 'ayah' ? 'ayah' : 'off';
    this.queue = queue;
    this.queueIndex = Math.max(0, queue.findIndex((a) => a.verse_key === ayah.verse_key));
    const loaded = await this.loadSurah(reciterId, surah);
    if (!loaded) throw new Error('AUDIO_UNAVAILABLE');
    await this.seekToAyah(ayah.verse_key);
    await this.play();
  }

  async play() {
    if (!this.player) return;
    this.finishHandled = false;
    this.player.play();
    this.emit();
  }

  async pause() {
    if (!this.player) return;
    this.player.pause();
    this.emit();
  }

  async toggle() {
    const state = this.getState();
    if (state.isPlaying) await this.pause();
    else await this.play();
  }

  async seekToMillis(ms: number) {
    if (!this.player) return;
    await this.player.seekTo(Math.max(0, ms) / 1000);
    this.finishHandled = false;
    this.emit();
  }

  async seekToAyah(verseKey: string): Promise<boolean> {
    if (!this.player) return false;
    const timestamp = this.timestamps.find((item) => item.verseKey === verseKey);
    if (timestamp) {
      await this.player.seekTo(Math.max(0, timestamp.timestampFrom) / 1000);
      this.finishHandled = false;
      this.emit();
      return true;
    }
    const parts = ayahKeyToParts(verseKey);
    if (parts.ayah === 1) {
      await this.player.seekTo(0);
      this.finishHandled = false;
      this.emit();
      return true;
    }
    // No timestamp mapping for this ayah; keep position unchanged but report miss.
    this.emit();
    return false;
  }

  async seekToCurrentAyah() {
    const key = this.queue[this.queueIndex]?.verse_key;
    if (key) await this.seekToAyah(key);
  }

  async next() {
    if (this.queueIndex < this.queue.length - 1) {
      this.queueIndex += 1;
      await this.seekToAyah(this.queue[this.queueIndex].verse_key);
    }
  }

  async prev() {
    if (this.queueIndex > 0) {
      this.queueIndex -= 1;
      await this.seekToAyah(this.queue[this.queueIndex].verse_key);
    }
  }

  async setRate(rate: number) {
    if (!this.player) return;
    this.player.shouldCorrectPitch = true;
    this.player.setPlaybackRate(rate);
    this.emit();
  }

  async stop() {
    await this.unload();
    this.queue = [];
    this.queueIndex = 0;
    this.timestamps = [];
    this.reciterId = null;
    this.surahId = null;
    this.finishHandled = false;
    this.emit();
  }
}

export const audioPlayer = new AudioPlayerService();
