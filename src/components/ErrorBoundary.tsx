import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';

interface Props {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends React.Component<Props, ErrorBoundaryState> {
  static getDerivedStateFromError(error: Error): Partial<ErrorBoundaryState> {
    return { hasError: true, error };
  }

  state: ErrorBoundaryState = { hasError: false, error: null };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.root}>
          <View style={styles.card}>
            <Text style={styles.title}>Something went wrong</Text>
            <Text style={styles.message}>{this.state.error?.message ?? 'Unexpected error'}</Text>
          </View>
        </View>
      );
    }

    return <>{this.props.children}</>;
  }
}

const styles = StyleSheet.create({
  root: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.colours.background },
  card: {
    backgroundColor: theme.colours.surface,
    borderRadius: theme.radius.md,
    padding: 16,
    marginHorizontal: 24,
    borderWidth: 1,
    borderColor: theme.colours.border,
  },
  title: { color: theme.colours.text, fontSize: 16, fontWeight: '700', textAlign: 'center', marginBottom: 8 },
  message: { color: theme.colours.textMuted, fontSize: 14, textAlign: 'center' },
});
