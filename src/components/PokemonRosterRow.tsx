import React from 'react';
import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import type { PokemonInstance, StatusCondition } from '../domain/types';
import { TYPE_COLORS } from './typeColors';
import { Colors, Fonts, Radius, Spacing } from '../theme/theme';
import { Strings } from '../i18n/strings';

const STATUS_COLORS: Record<StatusCondition, string> = {
  none: 'transparent',
  paralyzed: '#F8D030',
  burned: '#F08030',
  poisoned: '#A040A0',
  asleep: '#A1A1AA',
  frozen: '#98D8D8',
  confused: '#F85888',
};

interface PokemonRosterRowProps {
  instance: PokemonInstance;
  onPress: () => void;
  selected?: boolean;
}

export function PokemonRosterRow({ instance, onPress, selected = false }: PokemonRosterRowProps) {
  return (
    <Pressable
      style={({ pressed }) => [styles.container, selected && styles.selected, pressed && styles.pressed]}
      onPress={onPress}
    >
      <View style={styles.spriteBox}>
        {instance.spriteUrl && <Image source={{ uri: instance.spriteUrl }} style={styles.sprite} resizeMode="contain" />}
      </View>
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={1}>
          {instance.nickname ?? instance.species.name}
        </Text>
        <View style={styles.metaRow}>
          <Text style={styles.level} numberOfLines={1}>
            {Strings.listItem.level(instance.level)}
          </Text>
          <View style={styles.typesRow}>
            {instance.types.map((t) => (
              <View key={t} style={[styles.typeDot, { backgroundColor: TYPE_COLORS[t] ?? '#71717a' }]} />
            ))}
          </View>
        </View>
      </View>
      {instance.status !== 'none' && (
        <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[instance.status] }]}>
          <Text style={styles.statusDotText} numberOfLines={1}>
            {Strings.status[instance.status]}
          </Text>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 64,
    padding: Spacing.sm,
    margin: Spacing.xs,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  selected: { borderColor: Colors.white },
  pressed: { opacity: 0.7 },
  spriteBox: {
    width: 48,
    height: 48,
    marginRight: Spacing.sm,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  sprite: { width: '100%', height: '100%' },
  info: {
    flexShrink: 1,
    flexGrow: 1,
    flexBasis: 0,
  },
  name: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
    color: Colors.text,
    textTransform: 'capitalize',
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 1 },
  level: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: Colors.muted,
    marginRight: 6,
  },
  typesRow: { flexDirection: 'row' },
  typeDot: {
    width: 8,
    height: 8,
    borderRadius: Radius.full,
    marginRight: 4,
  },
  statusDot: {
    marginLeft: Spacing.xs,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  statusDotText: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 8,
    color: Colors.bg,
    textTransform: 'uppercase',
  },
});
