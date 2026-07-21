import React from 'react';
import { View, Text, Image, Pressable, StyleSheet } from 'react-native';
import { Plus } from 'lucide-react-native';
import type { PokemonInstance, StatusCondition } from '../domain/types';
import { TypeBadge } from './TypeBadge';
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

interface PokemonListItemProps {
  instance: PokemonInstance;
  onPress: () => void;
  size: number;
  selected?: boolean;
}

export function PokemonListItem({ instance, onPress, size, selected = false }: PokemonListItemProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        styles.container,
        { width: size },
        selected && styles.selected,
        pressed && styles.pressed,
      ]}
      onPress={onPress}
    >
      {instance.status !== 'none' && (
        <View style={[styles.statusDot, { backgroundColor: STATUS_COLORS[instance.status] }]}>
          <Text style={styles.statusDotText} numberOfLines={1}>
            {Strings.status[instance.status]}
          </Text>
        </View>
      )}
      {instance.spriteUrl ? (
        <Image source={{ uri: instance.spriteUrl }} style={styles.sprite} />
      ) : (
        <View style={styles.sprite} />
      )}
      <Text style={styles.name} numberOfLines={1}>
        {instance.nickname ?? instance.species.name}
      </Text>
      <Text style={styles.level}>{Strings.listItem.level(instance.level)}</Text>
      <View style={styles.typesRow}>
        {instance.types.map((t) => (
          <TypeBadge key={t} type={t} compact />
        ))}
      </View>
    </Pressable>
  );
}

export function EmptySlotItem({ onPress, size }: { onPress: () => void; size: number }) {
  return (
    <Pressable
      style={({ pressed }) => [styles.container, styles.emptySlot, { width: size, minHeight: size }, pressed && styles.pressed]}
      onPress={onPress}
    >
      <Plus size={22} color={Colors.faint} strokeWidth={2} />
      <Text style={styles.emptyText}>{Strings.listItem.addPokemon}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: Spacing.sm,
    margin: Spacing.xs,
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  statusDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    maxWidth: '70%',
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
  selected: {
    borderColor: Colors.white,
  },
  pressed: {
    opacity: 0.7,
  },
  sprite: { width: 56, height: 56, marginBottom: Spacing.xs },
  name: {
    fontFamily: Fonts.bodySemiBold,
    fontSize: 12,
    color: Colors.text,
    textTransform: 'capitalize',
  },
  level: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: Colors.muted,
    marginBottom: Spacing.xs,
  },
  typesRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center' },
  emptySlot: {
    justifyContent: 'center',
    borderStyle: 'dashed',
  },
  emptyText: {
    fontFamily: Fonts.body,
    fontSize: 10,
    color: Colors.faint,
    marginTop: Spacing.xs,
  },
});
