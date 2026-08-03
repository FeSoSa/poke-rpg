import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Fonts, Radius } from '../theme/theme';
import { Strings } from '../i18n/strings';

type DamageClassName = 'physical' | 'special' | 'status';

const DAMAGE_CLASS_COLORS: Record<DamageClassName, string> = {
  physical: '#C0392B',
  special: '#2980B9',
  status: '#71717a',
};

interface DamageClassBadgeProps {
  damageClass: string;
  compact?: boolean;
}

export function DamageClassBadge({ damageClass, compact = false }: DamageClassBadgeProps) {
  const color = DAMAGE_CLASS_COLORS[damageClass as DamageClassName] ?? DAMAGE_CLASS_COLORS.status;
  const label = Strings.damageClass[damageClass as DamageClassName] ?? damageClass;
  return (
    <View style={[styles.badge, compact && styles.badgeCompact, { backgroundColor: color }]}>
      <Text style={[styles.text, compact && styles.textCompact]}>{label.toUpperCase()}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radius.md, marginRight: 6, marginBottom: 6 },
  badgeCompact: { paddingHorizontal: 6, paddingVertical: 2, marginRight: 3, marginBottom: 0 },
  text: { color: Colors.white, fontFamily: Fonts.bodySemiBold, fontSize: 12 },
  textCompact: { fontSize: 9 },
});
