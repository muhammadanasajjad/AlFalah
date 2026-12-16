import React from 'react';
import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReaderScreen } from '../screens/ReaderScreen';
import { RecitersScreen } from '../screens/RecitersScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { theme } from '../theme';

const Tab = createBottomTabNavigator();

const navTheme = {
  ...DarkTheme,
  colors: {
    ...DarkTheme.colors,
    background: theme.colours.background,
    card: theme.colours.surface,
    text: theme.colours.text,
    border: theme.colours.border,
    primary: theme.colours.primary,
    notification: theme.colours.accent,
  },
};

function TabIcon({ label, focused }: { label: string; focused: boolean }) {
  return (
    <Text style={{ color: focused ? theme.colours.primary : theme.colours.textMuted, fontSize: 12, fontWeight: focused ? '700' : '400' }}>
      {label}
    </Text>
  );
}

export function RootNavigator() {
  const insets = useSafeAreaInsets();
  const bottom = Math.max(insets.bottom, 8) + 6;

  return (
    <NavigationContainer theme={navTheme}>
      <Tab.Navigator
        screenOptions={{
          headerShown: false,
          tabBarStyle: {
            backgroundColor: theme.colours.surface,
            borderTopColor: theme.colours.border,
            height: 52 + bottom,
            paddingBottom: bottom,
            paddingTop: 8,
          },
          tabBarActiveTintColor: theme.colours.primary,
          tabBarInactiveTintColor: theme.colours.textMuted,
        }}
      >
        <Tab.Screen
          name="Reader"
          component={ReaderScreen}
          options={{ tabBarLabel: ({ focused }) => <TabIcon label="Reader" focused={focused} /> }}
        />
        <Tab.Screen
          name="Reciters"
          component={RecitersScreen}
          options={{ tabBarLabel: ({ focused }) => <TabIcon label="Reciters" focused={focused} /> }}
        />
        <Tab.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ tabBarLabel: ({ focused }) => <TabIcon label="Settings" focused={focused} /> }}
        />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
