import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';
import { Screen } from '../components/Screen';
import { TopBar } from '../components/TopBar';
import { theme } from '../theme';
import { useAppStore } from '../store/useAppStore';
import { fetchTranslations } from '../api/quranFoundation';
import { TranslationResource } from '../types';

function Stepper({
  label,
  value,
  onDec,
  onInc,
}: {
  label: string;
  value: number;
  onDec: () => void;
  onInc: () => void;
}) {
  return (
    <View style={styles.row}>
      <Text style={styles.label}>{label}</Text>
      <View style={styles.stepper}>
        <Pressable style={styles.stepBtn} onPress={onDec}><Text style={styles.stepText}>-</Text></Pressable>
        <Text style={styles.value}>{value}</Text>
        <Pressable style={styles.stepBtn} onPress={onInc}><Text style={styles.stepText}>+</Text></Pressable>
      </View>
    </View>
  );
}

export function SettingsScreen() {
  const store = useAppStore();
  const [translations, setTranslations] = useState<TranslationResource[]>([]);

  useEffect(() => {
    (async () => {
      try {
        const list = await fetchTranslations();
        // keep a manageable subset
        setTranslations(list.filter((t) => (t.language_name || '').toLowerCase() === 'english').slice(0, 30));
      } catch {
        // ignore; manual id still works
      }
    })();
  }, []);

  return (
    <Screen>
      <TopBar title="Settings" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Reading</Text>
          <Text style={styles.label}>Arabic script</Text>
          <View style={styles.segmentRow}>
            {(['madani', 'indopak'] as const).map((script) => (
              <Pressable
                key={script}
                style={[styles.segment, store.arabicScript === script && styles.segmentActive]}
                onPress={() => store.setArabicScript(script)}
              >
                <Text
                  style={[
                    styles.segmentText,
                    store.arabicScript === script && styles.segmentTextActive,
                  ]}
                >
                  {script === 'madani' ? 'Madani / Uthmani' : 'IndoPak / Nastaleeq'}
                </Text>
              </Pressable>
            ))}
          </View>
          <Stepper
            label="Arabic font size"
            value={store.fontSizeArabic}
            onDec={() => store.setFontSizeArabic(Math.max(18, store.fontSizeArabic - 2))}
            onInc={() => store.setFontSizeArabic(Math.min(48, store.fontSizeArabic + 2))}
          />
          <Stepper
            label="Translation font size"
            value={store.fontSizeTranslation}
            onDec={() => store.setFontSizeTranslation(Math.max(12, store.fontSizeTranslation - 1))}
            onInc={() => store.setFontSizeTranslation(Math.min(28, store.fontSizeTranslation + 1))}
          />
          <View style={styles.row}>
            <Text style={styles.label}>Auto-scroll during playback</Text>
            <Switch
              value={store.autoScroll}
              onValueChange={store.setAutoScroll}
              trackColor={{ false: theme.colours.border, true: theme.colours.primaryMuted }}
              thumbColor={store.autoScroll ? theme.colours.primary : theme.colours.textMuted}
            />
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Keep screen awake while reading</Text>
            <Switch
              value={store.keepAwake}
              onValueChange={store.setKeepAwake}
              trackColor={{ false: theme.colours.border, true: theme.colours.primaryMuted }}
              thumbColor={store.keepAwake ? theme.colours.primary : theme.colours.textMuted}
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Playback repeat</Text>
          <View style={styles.segmentRow}>
            {(['off', 'ayah', 'surah'] as const).map((m) => (
              <Pressable
                key={m}
                style={[styles.segment, store.repeat === m && styles.segmentActive]}
                onPress={() => store.setRepeat(m)}
              >
                <Text style={[styles.segmentText, store.repeat === m && styles.segmentTextActive]}>
                  {m.toUpperCase()}
                </Text>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Translation</Text>
          <Text style={styles.hint}>Selected ID: {store.selectedTranslationId}</Text>
          {translations.length === 0 ? (
            <Text style={styles.hint}>Translation list unavailable (check QF API). Default is used.</Text>
          ) : (
            translations.map((t) => (
              <Pressable
                key={t.id}
                style={[styles.translationItem, store.selectedTranslationId === t.id && styles.translationItemActive]}
                onPress={() => store.setSelectedTranslationId(t.id)}
              >
                <Text style={styles.translationName}>{t.name}</Text>
                <Text style={styles.translationMeta}>{t.language_name || ''} · #{t.id}</Text>
              </Pressable>
            ))
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Data integrity</Text>
          <Text style={styles.hint}>
            Quran text, translations, and timing data are sourced from Quran Foundation/QUL and are never modified by the app.
          </Text>
          <Text style={styles.hint}>
            Quran fonts provided by Quran Foundation. Page mode uses QCF V2 for Madani and compatible IndoPak Nastaleeq for IndoPak.
          </Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Reciters</Text>
          <Text style={styles.label}>Selected Reciter ID: {store.selectedReciterId}</Text>
          <Pressable style={styles.btn} onPress={() => alert('Reciters management coming soon!')}>
            <Text style={styles.btnText}>Manage reciters</Text>
          </Pressable>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  section: { backgroundColor: theme.colours.surface, borderRadius: theme.radius.md, padding: 14, marginBottom: 14, borderWidth: 1, borderColor: theme.colours.border },
  sectionTitle: { color: theme.colours.primary, fontSize: 14, fontWeight: '700', marginBottom: 12 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colours.border },
  label: { color: theme.colours.text, fontSize: 14, flex: 1, paddingRight: 10 },
  stepper: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  stepBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: theme.colours.surfaceAlt, alignItems: 'center', justifyContent: 'center' },
  stepText: { color: theme.colours.text, fontSize: 18 },
  value: { color: theme.colours.text, minWidth: 28, textAlign: 'center' },
  segmentRow: { flexDirection: 'row', gap: 8 },
  segment: { flex: 1, paddingVertical: 10, borderRadius: theme.radius.sm, backgroundColor: theme.colours.surfaceAlt, alignItems: 'center' },
  segmentActive: { backgroundColor: theme.colours.primaryMuted },
  segmentText: { color: theme.colours.textMuted, fontSize: 12, fontWeight: '600' },
  segmentTextActive: { color: theme.colours.text },
  hint: { color: theme.colours.textMuted, fontSize: 12, marginBottom: 8 },
  btn: {
    backgroundColor: theme.colours.primaryMuted,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: theme.radius.sm,
  },
  btnText: {
    color: theme.colours.text,
    fontSize: 12,
  },
  translationItem: { paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: theme.colours.border },
  translationItemActive: { backgroundColor: theme.colours.surfaceAlt, marginHorizontal: -8, paddingHorizontal: 8, borderRadius: theme.radius.sm },
  translationName: { color: theme.colours.text, fontSize: 14 },
  translationMeta: { color: theme.colours.textMuted, fontSize: 11, marginTop: 2 },
});
