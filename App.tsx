import React from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useFonts } from 'expo-font';
import { FirstLaunchSetup } from './src/components/FirstLaunchSetup';
import { RootNavigator } from './src/navigation/RootNavigator';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { theme } from './src/theme';

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    [theme.font.arabic.madani]: require('./assets/fonts/UthmanicHafs1Ver18.ttf'),
    [theme.font.arabic.indopak]: require('./assets/fonts/indopak-nastaleeq-waqf-lazim-v4.2.1.ttf'),
    [theme.font.qcfSurahNames]: require('./assets/fonts/sura_names.ttf'),
  });

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <RootNavigator />
        <FirstLaunchSetup />
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
