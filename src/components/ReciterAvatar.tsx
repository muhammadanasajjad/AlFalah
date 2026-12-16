import React from 'react';
import { Image, ImageSourcePropType, StyleSheet, Text, View } from 'react-native';
import { theme } from '../theme';
import { getReciterInitials } from '../utils/reciters';

interface Props {
  name: string;
  source?: ImageSourcePropType | null;
  size?: number;
}

export function ReciterAvatar({ name, source, size = 44 }: Props) {
  const dimensions = { width: size, height: size, borderRadius: size / 2 };

  if (source) {
    return (
      <Image
        source={source}
        style={[styles.avatar, dimensions]}
        accessibilityLabel={`${name} profile picture`}
      />
    );
  }

  return (
    <View style={[styles.fallback, dimensions]} accessibilityLabel={`${name} initials`}>
      <Text
        style={[
          styles.fallbackText,
          {
            fontSize: Math.max(10, size * 0.34),
            lineHeight: size,
          },
        ]}
      >
        {getReciterInitials(name)}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: {
    backgroundColor: theme.colours.surfaceAlt,
  },
  fallback: {
    backgroundColor: theme.colours.primaryMuted,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackText: {
    color: theme.colours.text,
    fontWeight: '700',
  },
});
