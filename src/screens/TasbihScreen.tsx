import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { theme } from '../theme';

export function TasbihScreen({}: any) {
  const [count, setCount] = useState(0);

  return (
    <View style={styles.container}>
      <Text style={styles.number}>{count}</Text>
      <TouchableOpacity
        style={styles.button}
        onPress={() => setCount((c) => c + 1)}
      >
        <Text style={styles.buttonText}>Count</Text>
      </TouchableOpacity>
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
  number: {
    fontSize: 48,
    fontWeight: '700',
    color: theme.colours.text,
    marginBottom: 20,
  },
  button: {
    backgroundColor: theme.colours.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
  },
  buttonText: {
    color: theme.colours.background,
    fontSize: 16,
    fontWeight: '600',
  },
});