import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { TYPE_COLORS } from './typeColors';
import { Colors, Fonts, Radius } from '../theme/theme';

interface TypeBadgeProps {
  type: string;
  compact?: boolean;
}

export function TypeBadge({ type, compact = false }: TypeBadgeProps) {
  const color = TYPE_COLORS[type] ?? '#71717a';
  return (
    <View style={[styles.badge, compact && styles.badgeCompact, { backgroundColor: color }]}>
      <Text style={[styles.text, compact && styles.textCompact]}>{type.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.md, marginRight: 6, marginBottom: 6 },
  badgeCompact: { paddingHorizontal: 6, paddingVertical: 2, marginRight: 3, marginBottom: 0 },
  text: { color: Colors.white, fontFamily: Fonts.bodySemiBold, fontSize: 12 },
  textCompact: { fontSize: 9 },
});
