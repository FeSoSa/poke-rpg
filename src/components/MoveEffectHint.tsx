import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Colors, Fonts, Radius } from '../theme/theme';
import { Strings } from '../i18n/strings';
import type { ApiMove } from '../api/types';

interface MoveEffectHintProps {
  move: ApiMove;
  compact?: boolean;
}

// Small pills summarizing what a move's meta/stat_changes do, in the same
// visual family as DamageClassBadge/TypeBadge — drawn from whatever the
// PokeAPI response actually carries, not a hardcoded per-move list.
export function MoveEffectHint({ move, compact = false }: MoveEffectHintProps) {
  const hints: string[] = [];
  const meta = move.meta;

  if (meta) {
    if (meta.ailment.name !== 'none') {
      const label = (Strings.moveEffect.ailment as Record<string, string>)[meta.ailment.name] ?? meta.ailment.name;
      hints.push(meta.ailment_chance > 0 ? `${label} ${meta.ailment_chance}%` : label);
    }
    if (meta.drain > 0) {
      hints.push(`${Strings.moveEffect.drain} ${meta.drain}%`);
    } else if (meta.drain < 0) {
      hints.push(`${Strings.moveEffect.recoil} ${Math.abs(meta.drain)}%`);
    }
    if (meta.healing > 0) {
      hints.push(`${Strings.moveEffect.healing} ${meta.healing}%`);
    }
    if (meta.flinch_chance > 0) {
      hints.push(`${Strings.moveEffect.flinch} ${meta.flinch_chance}%`);
    }
  }

  for (const sc of move.stat_changes) {
    const abbrev = (Strings.moveEffect.statAbbrev as Record<string, string>)[
      sc.stat.name.replace(/-([a-z])/g, (_, c: string) => c.toUpperCase())
    ] ?? sc.stat.name;
    hints.push(`${abbrev} ${sc.change > 0 ? '+' : ''}${sc.change}`);
  }

  if (hints.length === 0) return null;

  return (
    <View style={styles.row}>
      {hints.map((hint) => (
        <View key={hint} style={[styles.badge, compact && styles.badgeCompact]}>
          <Text style={[styles.text, compact && styles.textCompact]}>{hint}</Text>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', flexWrap: 'wrap' },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radius.md,
    marginRight: 4,
    marginBottom: 4,
    backgroundColor: Colors.card,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  badgeCompact: { paddingHorizontal: 5, paddingVertical: 1, marginRight: 3, marginBottom: 0 },
  text: { color: Colors.muted, fontFamily: Fonts.bodySemiBold, fontSize: 10 },
  textCompact: { fontSize: 8 },
});
