import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { theme } from '../theme';

interface Props {
  navigation: any;
}

export function HomeScreen({ navigation }: Props) {
  return (
    <View style={styles.container}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Quran</Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('Reader')}
        >
          <Text style={styles.buttonText}>Quran</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Prayer Times</Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => {
            // Placeholder - does nothing for now
            alert('Prayer Times feature coming soon!');
          }}
        >
          <Text style={styles.buttonText}>Prayer Times</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Tasbih</Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => navigation.navigate('Tasbih')}
        >
          <Text style={styles.buttonText}>Tasbih</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colours.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  section: {
    marginVertical: 20,
    alignItems: 'center',
  },
  sectionTitle: {
    fontSize: 18,
    color: theme.colours.textMuted,
    marginBottom: 10,
  },
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: theme.colours.surface,
    padding: 16,
    borderRadius: theme.radius.md,
    elevation: 4,
  },
  buttonText: {
    color: theme.colours.text,
    fontSize: 16,
  },}
);
